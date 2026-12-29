import React, { useMemo } from 'react';
import {
  ArrowLeft,
  Users,
  FileText,
  Wallet,
  Network,
} from 'lucide-react';
import { AvatarCircle } from './AvatarCircle';
import { Mascot } from './Mascot';
import type { AksaraDivision, AksaraSettings, MemberProfile } from '../types/aksara';

interface StrukturPageProps {
  members: MemberProfile[];
  divisions: AksaraDivision[];
  orgConfig?: AksaraSettings['orgConfig'];
  onBack: () => void;
}

interface SekbidGroup {
  key: string;
  title: string;
  isCoordinator: boolean;
  members: MemberProfile[];
  order: number;
}

function norm(s?: string): string {
  return (s || '').trim().toLowerCase();
}

function formatKelasNia(m: MemberProfile): string {
  const k = m.kelas && m.kelas !== '-' ? m.kelas : '';
  const nia = m.nia && m.nia !== '-' ? m.nia : '';
  if (k && nia) return `${k} (${nia})`;
  if (k) return k;
  if (nia) return nia;
  return m.role || 'Anggota OSIS';
}

export const StrukturPage: React.FC<StrukturPageProps> = ({
  members,
  divisions,
  orgConfig,
  onBack,
}) => {
  const tree = useMemo(() => {
    const usedIds = new Set<string>();

    // 1. Pembina OSIS
    const pembinaMembers = members.filter((m) => {
      const r = norm(m.role);
      const s = norm(m.sekbid);
      return r.includes('pembina') || s.includes('pembina');
    });
    pembinaMembers.forEach((m) => usedIds.add(m.uid));

    // 2. Ketua OSIS (check accessLevel role OR jabatan label, matching mobile app hierarchy)
    const ketuaMembers = members.filter((m) => {
      if (usedIds.has(m.uid)) return false;
      const lvl = norm(m.accessLevel);
      const jab = norm(m.role);
      const isWakil = lvl.includes('wakil') || jab.includes('wakil');
      if (isWakil) return false;
      return lvl === 'ketua osis' || lvl === 'ketua' || jab.includes('ketua');
    });
    ketuaMembers.forEach((m) => usedIds.add(m.uid));

    // 3. Wakil Ketua OSIS
    const wakilMembers = members.filter((m) => {
      if (usedIds.has(m.uid)) return false;
      const lvl = norm(m.accessLevel);
      const jab = norm(m.role);
      return lvl.includes('wakil') || jab.includes('wakil');
    });
    wakilMembers.forEach((m) => usedIds.add(m.uid));

    // 4. Sekretaris 1 & 2
    let sekretaris1: MemberProfile | null = null;
    let sekretaris2: MemberProfile | null = null;
    const sekPool = members.filter((m) => {
      if (usedIds.has(m.uid)) return false;
      return norm(m.role).includes('sekretaris');
    });
    for (const m of sekPool) {
      const jab = norm(m.role);
      if (jab.includes('2') && !sekretaris2) {
        sekretaris2 = m;
        usedIds.add(m.uid);
      } else if (jab.includes('1') && !sekretaris1) {
        sekretaris1 = m;
        usedIds.add(m.uid);
      } else if (!sekretaris1) {
        sekretaris1 = m;
        usedIds.add(m.uid);
      } else if (!sekretaris2) {
        sekretaris2 = m;
        usedIds.add(m.uid);
      }
    }

    // 5. Bendahara 1 & 2
    let bendahara1: MemberProfile | null = null;
    let bendahara2: MemberProfile | null = null;
    const benPool = members.filter((m) => {
      if (usedIds.has(m.uid)) return false;
      return norm(m.role).includes('bendahara');
    });
    for (const m of benPool) {
      const jab = norm(m.role);
      if (jab.includes('2') && !bendahara2) {
        bendahara2 = m;
        usedIds.add(m.uid);
      } else if (jab.includes('1') && !bendahara1) {
        bendahara1 = m;
        usedIds.add(m.uid);
      } else if (!bendahara1) {
        bendahara1 = m;
        usedIds.add(m.uid);
      } else if (!bendahara2) {
        bendahara2 = m;
        usedIds.add(m.uid);
      }
    }

    // 6. Seksi Bidang (Koordinator Utama / SDM + Divisions from RTDB + custom member sekbid)
    const remaining = members.filter((m) => !usedIds.has(m.uid));
    const groupMap = new Map<string, SekbidGroup>();

    // Seed official RTDB divisions so ordering stays synchronized with admin panel
    divisions.forEach((d, idx) => {
      const key = norm(d.name);
      if (!key) return;
      groupMap.set(key, {
        key,
        title: d.name,
        isCoordinator: key.includes('sdm') || key.includes('koordinator'),
        members: [],
        order: d.orderIndex ?? idx + 1,
      });
    });

    for (const m of remaining) {
      const rawSekbid = (m.sekbid || '').trim();
      const s = norm(rawSekbid);

      // Ignore empty/BPH-only leftover markers unless no group matches
      if (s.includes('sdm')) {
        const sdmKey = 'sekbid sdm';
        const existing = groupMap.get(sdmKey);
        if (existing) {
          existing.members.push(m);
        } else {
          groupMap.set(sdmKey, {
            key: sdmKey,
            title: 'Sekbid SDM',
            isCoordinator: true,
            members: [m],
            order: -1,
          });
        }
        continue;
      }

      // Try matching an existing RTDB division
      let matchedKey: string | null = null;
      for (const [key, grp] of groupMap.entries()) {
        if (
          s &&
          (s === key ||
            s.includes(key) ||
            key.includes(s) ||
            norm(grp.title).split('•')[0].trim() === s.split('•')[0].trim())
        ) {
          matchedKey = key;
          break;
        }
      }

      if (matchedKey) {
        groupMap.get(matchedKey)!.members.push(m);
      } else {
        const fallbackTitle =
          rawSekbid && rawSekbid !== '-' && !s.includes('pengurus inti') && !s.includes('pembina')
            ? rawSekbid
            : 'Anggota OSIS';
        const fallbackKey = norm(fallbackTitle);
        const existing = groupMap.get(fallbackKey);
        if (existing) {
          existing.members.push(m);
        } else {
          groupMap.set(fallbackKey, {
            key: fallbackKey,
            title: fallbackTitle,
            isCoordinator: false,
            members: [m],
            order: 100 + groupMap.size,
          });
        }
      }
    }

    const allGroups = Array.from(groupMap.values())
      .filter((g) => g.members.length > 0)
      .sort((a, b) => {
        if (a.isCoordinator !== b.isCoordinator) return a.isCoordinator ? -1 : 1;
        return a.order - b.order;
      });

    const coordinatorGroup = allGroups.find((g) => g.isCoordinator) || null;
    const regularGroups = allGroups.filter((g) => g !== coordinatorGroup);

    return {
      pembina: pembinaMembers[0] || null,
      pembinaFallbackName: orgConfig?.pembinaName || '',
      pembinaFallbackTitle: orgConfig?.pembinaTitle || 'Pembina OSIS',
      ketuaPrimary: ketuaMembers[0] || null,
      ketuaMembers,
      wakilPrimary: wakilMembers[0] || null,
      wakilMembers,
      sekretaris1,
      sekretaris2,
      bendahara1,
      bendahara2,
      coordinatorGroup,
      regularGroups,
      totalSekbidCount: allGroups.length,
    };
  }, [members, divisions, orgConfig]);

  return (
    <div className="flex flex-col animate-aksara-in min-h-full">
      {/* Purple-to-Blue Hero Header matching uploaded screenshot */}
      <header className="bg-gradient-to-r from-[#7c3aed] via-[#4f46e5] to-[#1d4ed8] text-white px-3.5 py-3.5 sm:px-6 sm:py-4 lg:px-8 flex items-center gap-3 shadow-sm">
        <button
          onClick={onBack}
          aria-label="Kembali ke Beranda"
          className="w-8 h-8 sm:w-10 sm:h-10 rounded-full hover:bg-white/15 flex items-center justify-center transition-colors shrink-0"
        >
          <ArrowLeft className="w-5 h-5 sm:w-6 sm:h-6" />
        </button>
        <div className="min-w-0">
          <h1 className="text-base sm:text-xl font-bold leading-tight truncate">
            Struktur Organisasi
          </h1>
          <p className="text-[10.5px] sm:text-xs text-white/85 truncate mt-0.5">
            Garis Komando Pembina, Pengurus Inti OSIS &amp; Sekbid AKSARA
          </p>
        </div>
      </header>

      <div className="px-3 py-4 sm:px-6 sm:py-6 lg:px-8 max-w-3xl w-full mx-auto flex flex-col items-center">
        {/* Kabinet AKSARA Info Banner */}
        <section className="w-full rounded-[20px] sm:rounded-[24px] p-3 sm:p-4 bg-gradient-to-r from-[#f8f5ff] via-white to-[#f6f4ff] border border-[#ddd6fe] shadow-sm flex items-center gap-3 sm:gap-4 mb-3.5 sm:mb-4">
          <div className="relative w-14 h-14 sm:w-18 sm:h-18 shrink-0 flex items-center justify-center">
            <Mascot
              variant="kta"
              alt="Kabinet AKSARA"
              className="w-full h-full drop-shadow-sm"
            />
            <span className="absolute -top-0.5 -right-0.5 w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-[#ede9fe] border-2 border-white flex items-center justify-center shadow-xs">
              <Network className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-[#6d28d9]" />
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#ede9fe] text-[#6d28d9] text-[10px] sm:text-xs font-bold">
              Kabinet AKSARA
            </span>
            <p className="mt-1 sm:mt-1.5 text-[11px] sm:text-[13px] text-slate-700 leading-snug">
              Struktur jabatan mengikuti isian anggota; hak kelola aplikasi ditetapkan oleh Admin.
            </p>
          </div>
        </section>

        {/* Empty Database Fallback */}
        {members.length === 0 && !tree.pembinaFallbackName ? (
          <section className="aksara-card w-full p-6 sm:p-8 flex flex-col items-center text-center">
            <Mascot variant="confused" alt="Data struktur kosong" className="w-24 h-24 sm:w-28 sm:h-28" />
            <h2 className="mt-2 text-sm sm:text-base font-bold text-slate-900">
              Data struktur belum dimuat
            </h2>
            <p className="mt-1 text-[11px] sm:text-xs text-slate-500 max-w-xs leading-relaxed">
              Daftar anggota dan seksi bidang akan tampil otomatis di sini.
            </p>
          </section>
        ) : (
          <div className="w-full flex flex-col items-center">
            {/* 1. PEMBINA OSIS */}
            <CommandCard
              gradient="from-[#00695c] via-[#00796b] to-[#009688]"
              shadow="shadow-[0_12px_26px_-10px_rgba(0,121,107,0.48)]"
              badge="PEMBINA OSIS"
              badgeClass="bg-[#ccf5e8] text-[#045d56]"
              avatarUrl={tree.pembina?.photoURL}
              avatarName={tree.pembina?.name || tree.pembinaFallbackName || 'Pembina OSIS'}
              title={tree.pembina?.name || tree.pembinaFallbackName || 'Belum diisi'}
              subtitle={
                tree.pembina
                  ? `${tree.pembina.role}${tree.pembina.nia && tree.pembina.nia !== '-' ? ` (${tree.pembina.nia})` : ''}`
                  : tree.pembinaFallbackTitle
              }
              isEmpty={!tree.pembina && !tree.pembinaFallbackName}
            />

            {/* Vertical Connector with Blue Dot */}
            <VerticalConnector />

            {/* 2. KETUA OSIS */}
            <CommandCard
              gradient="from-[#1e3a8a] via-[#1d4ed8] to-[#2563eb]"
              shadow="shadow-[0_12px_26px_-10px_rgba(29,78,216,0.48)]"
              badge="KETUA OSIS"
              badgeClass="bg-[#fef3c7] text-[#92400e]"
              avatarUrl={tree.ketuaPrimary?.photoURL}
              avatarName={tree.ketuaPrimary?.name || 'Ketua OSIS'}
              title={tree.ketuaPrimary?.name || 'Belum diisi anggota'}
              subtitle={
                tree.ketuaMembers.length > 0
                  ? tree.ketuaMembers.map(formatKelasNia).join(' • ')
                  : 'Menunggu pendaftar jabatan Ketua OSIS'
              }
              extraNames={
                tree.ketuaMembers.length > 1
                  ? tree.ketuaMembers.slice(1).map((m) => m.name).join(', ')
                  : undefined
              }
              isEmpty={tree.ketuaMembers.length === 0}
            />

            {/* Vertical Connector with Blue Dot */}
            <VerticalConnector />

            {/* 3. WAKIL KETUA OSIS */}
            <CommandCard
              gradient="from-[#2563eb] via-[#1e88e5] to-[#0284c7]"
              shadow="shadow-[0_12px_26px_-10px_rgba(30,136,229,0.45)]"
              badge="WAKIL KETUA OSIS"
              badgeClass="bg-[#dbeafe] text-[#1e40af]"
              avatarUrl={tree.wakilPrimary?.photoURL}
              avatarName={tree.wakilPrimary?.name || 'Wakil Ketua OSIS'}
              title={tree.wakilPrimary?.name || 'Belum diisi anggota'}
              subtitle={
                tree.wakilMembers.length > 0
                  ? tree.wakilMembers.map(formatKelasNia).join(' • ')
                  : 'Menunggu pendaftar jabatan Wakil Ketua OSIS'
              }
              isEmpty={tree.wakilMembers.length === 0}
            />

            {/* T-Branch Connector to Sekretaris 1 & 2 */}
            <BranchTop />

            {/* 4. SEKRETARIS 1 & SEKRETARIS 2 */}
            <div className="w-full grid grid-cols-2 gap-2.5 sm:gap-4">
              <BphCard
                title="Sekretaris 1"
                member={tree.sekretaris1}
                variant="sekretaris"
              />
              <BphCard
                title="Sekretaris 2"
                member={tree.sekretaris2}
                variant="sekretaris"
              />
            </div>

            {/* Cross-Bridge Connector from Sekretaris to Bendahara */}
            <BranchMiddle />

            {/* 5. BENDAHARA 1 & BENDAHARA 2 */}
            <div className="w-full grid grid-cols-2 gap-2.5 sm:gap-4">
              <BphCard
                title="Bendahara 1"
                member={tree.bendahara1}
                variant="bendahara"
              />
              <BphCard
                title="Bendahara 2"
                member={tree.bendahara2}
                variant="bendahara"
              />
            </div>

            {/* Bottom Merge Connector + Coordination Pill */}
            {tree.totalSekbidCount > 0 && (
              <>
                <BranchBottom />

                <div className="inline-flex items-center gap-1.5 px-3.5 sm:px-5 py-1.5 sm:py-2 rounded-full border border-[#60a5fa] bg-[#eef5ff] text-[#1e40af] text-[10px] sm:text-xs font-extrabold tracking-wide shadow-xs">
                  <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                  <span className="whitespace-nowrap">
                    GARIS KOORDINASI SEKSI BIDANG ({tree.totalSekbidCount})
                  </span>
                </div>

                <VerticalConnector compact />

                {/* 6. Featured Coordinator Group (Sekbid SDM) */}
                {tree.coordinatorGroup && (
                  <div className="w-full rounded-[20px] sm:rounded-[24px] p-3 sm:p-4 bg-white border-2 border-[#059669] shadow-[0_10px_24px_-12px_rgba(5,150,105,0.35)]">
                    <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#ccf5e8] text-[#045d56] text-[9.5px] sm:text-[10.5px] font-extrabold tracking-wide mb-2">
                      SEKBID KOORDINATOR UTAMA
                    </span>
                    <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
                      <h2 className="text-[13px] sm:text-[16px] font-bold text-[#057a55] truncate">
                        {tree.coordinatorGroup.title}
                      </h2>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#ede9fe] text-[#6d28d9] text-[10px] sm:text-[11px] font-bold shrink-0 whitespace-nowrap tabular-nums">
                        {tree.coordinatorGroup.members.length} Anggota
                      </span>
                    </div>
                    <div className="divide-y divide-slate-100 mt-1">
                      {tree.coordinatorGroup.members.map((m) => (
                        <MemberRow key={m.uid} member={m} />
                      ))}
                    </div>
                  </div>
                )}

                {/* 7. Left Vertical Spine Tree for Remaining Sekbids */}
                {tree.regularGroups.length > 0 && (
                  <div className="w-full flex flex-col">
                    {/* Elbow line from center bottom of Coordinator Card to left spine */}
                    <div className="relative w-full h-5 sm:h-6">
                      <div
                        className="absolute top-0 left-1/2 w-[2.5px] h-2.5 sm:h-3 bg-[#4f86f7] -translate-x-1/2"
                        aria-hidden="true"
                      />
                      <div
                        className="absolute top-2.5 sm:top-3 left-2.5 sm:left-3.5 right-1/2 h-[2.5px] bg-[#4f86f7] rounded-l-full"
                        aria-hidden="true"
                      />
                      <div
                        className="absolute top-2.5 sm:top-3 bottom-0 left-2.5 sm:left-3.5 w-[2.5px] bg-[#4f86f7]"
                        aria-hidden="true"
                      />
                    </div>

                    <div className="relative w-full pl-7 sm:pl-10 flex flex-col gap-3 sm:gap-3.5 pb-2">
                      {/* Continuous vertical blue spine */}
                      <div
                        className="absolute top-0 bottom-5 left-2.5 sm:left-3.5 w-[2.5px] bg-[#4f86f7] rounded-b-full"
                        aria-hidden="true"
                      />

                      {tree.regularGroups.map((grp) => (
                        <div key={grp.key} className="relative">
                          {/* Teal dot + horizontal branch line */}
                          <span
                            className="absolute -left-[22px] sm:-left-[30px] top-1/2 -translate-y-1/2 flex items-center"
                            aria-hidden="true"
                          >
                            <span className="w-2.5 h-2.5 rounded-full bg-[#0d9488] border-2 border-[#f4f8fc] shrink-0" />
                            <span className="w-3 sm:w-5 h-[2px] bg-[#7aa6f9]" />
                          </span>

                          <article className="aksara-card-sm p-3 sm:p-4">
                            <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
                              <h3 className="text-[12px] sm:text-[15px] font-bold text-[#1d4ed8] truncate">
                                {grp.title}
                              </h3>
                              <span className="px-2 sm:px-2.5 py-0.5 rounded-full bg-[#ede9fe] text-[#6d28d9] text-[9.5px] sm:text-[11px] font-bold shrink-0 whitespace-nowrap tabular-nums">
                                {grp.members.length} Anggota
                              </span>
                            </div>
                            <div className="divide-y divide-slate-100 mt-1">
                              {grp.members.map((m) => (
                                <MemberRow key={m.uid} member={m} />
                              ))}
                            </div>
                          </article>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

/* ---------- Subcomponents ---------- */

const CommandCard: React.FC<{
  gradient: string;
  shadow: string;
  badge: string;
  badgeClass: string;
  avatarUrl?: string;
  avatarName: string;
  title: string;
  subtitle: string;
  extraNames?: string;
  isEmpty?: boolean;
}> = ({
  gradient,
  shadow,
  badge,
  badgeClass,
  avatarUrl,
  avatarName,
  title,
  subtitle,
  extraNames,
  isEmpty,
}) => (
  <section
    className={`w-full rounded-[20px] sm:rounded-[24px] p-3 sm:p-5 bg-gradient-to-r ${gradient} text-white ${shadow} flex items-center gap-3 sm:gap-4`}
  >
    <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-full shrink-0 overflow-hidden border-2 border-white/85 bg-white/20 flex items-center justify-center shadow-sm">
      {isEmpty ? (
        <Users className="w-6 h-6 sm:w-7 sm:h-7 text-white/95" />
      ) : (
        <AvatarCircle
          src={avatarUrl}
          name={avatarName}
          className="w-full h-full"
          textClassName="text-sm sm:text-lg"
        />
      )}
    </div>

    <div className="min-w-0 flex-1">
      <span
        className={`inline-block px-2.5 py-0.5 rounded-full text-[9px] sm:text-[10.5px] font-extrabold tracking-wide ${badgeClass}`}
      >
        {badge}
      </span>
      <h2 className="mt-1 text-[14px] sm:text-[19px] font-bold leading-tight truncate">
        {title}
      </h2>
      {extraNames && (
        <p className="text-[10px] sm:text-xs text-white/90 leading-snug truncate mt-0.5">
          &amp; {extraNames}
        </p>
      )}
      <p className="text-[10.5px] sm:text-xs text-white/85 leading-snug truncate mt-0.5 tabular-nums">
        {subtitle}
      </p>
    </div>
  </section>
);

const BphCard: React.FC<{
  title: string;
  member: MemberProfile | null;
  variant: 'sekretaris' | 'bendahara';
}> = ({ title, member, variant }) => {
  const isSek = variant === 'sekretaris';
  const borderClass = isSek ? 'border-[#99e0d3]' : 'border-[#e5c9a8]';
  const iconBg = isSek ? 'bg-[#d7f7ee] text-[#047857]' : 'bg-[#fef3c7] text-[#b45309]';
  const titleColor = isSek ? 'text-[#047857]' : 'text-[#b45309]';

  return (
    <div
      className={`rounded-[18px] sm:rounded-[22px] p-2.5 sm:p-4 bg-white border ${borderClass} shadow-xs flex flex-col gap-2 sm:gap-2.5 min-w-0`}
    >
      <div className="flex items-center gap-2 min-w-0">
        <span
          className={`w-7 h-7 sm:w-9 sm:h-9 rounded-full flex items-center justify-center shrink-0 ${iconBg}`}
        >
          {isSek ? (
            <FileText className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          ) : (
            <Wallet className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          )}
        </span>
        <span className={`text-[11px] sm:text-sm font-bold truncate ${titleColor}`}>
          {title}
        </span>
      </div>

      {member ? (
        <div className="flex items-center gap-2 min-w-0">
          <AvatarCircle
            src={member.photoURL}
            name={member.name}
            className="w-8 h-8 sm:w-10 sm:h-10 border border-slate-200 shrink-0"
            textClassName="text-[10px] sm:text-xs"
          />
          <div className="min-w-0 flex-1">
            <p className="text-[10.5px] sm:text-xs font-bold text-slate-900 truncate leading-tight">
              {member.name}
            </p>
            <p className="text-[9.5px] sm:text-[11px] text-slate-500 truncate leading-tight mt-0.5 tabular-nums">
              {member.kelas && member.kelas !== '-' ? member.kelas : member.nia}
            </p>
          </div>
        </div>
      ) : (
        <p className="text-[10px] sm:text-xs text-slate-500 font-medium py-1">
          Belum diisi
        </p>
      )}
    </div>
  );
};

const MemberRow: React.FC<{ member: MemberProfile }> = ({ member }) => (
  <div className="py-2 sm:py-2.5 flex items-center gap-2.5 sm:gap-3 min-w-0">
    <AvatarCircle
      src={member.photoURL}
      name={member.name}
      className="w-8 h-8 sm:w-10 sm:h-10 border border-slate-200 shrink-0"
      textClassName="text-[10px] sm:text-xs"
    />
    <div className="min-w-0 flex-1">
      <p className="text-[11.5px] sm:text-sm font-bold text-slate-900 truncate leading-tight">
        {member.name}
      </p>
      <p className="text-[9.5px] sm:text-xs text-slate-500 truncate leading-tight mt-0.5">
        {member.role}
        {member.kelas && member.kelas !== '-' ? ` • ${member.kelas}` : ''}
      </p>
    </div>
    <span className="px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-full bg-slate-100 text-slate-600 text-[9px] sm:text-[11px] font-semibold tabular-nums shrink-0 whitespace-nowrap">
      {member.nia}
    </span>
  </div>
);

const VerticalConnector: React.FC<{ compact?: boolean }> = ({ compact }) => (
  <div
    className={`relative w-full flex justify-center ${compact ? 'h-5 sm:h-6' : 'h-6 sm:h-7'}`}
    aria-hidden="true"
  >
    <div className="w-[2.5px] h-full bg-[#4f86f7]" />
    <span className="absolute top-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-[#1d4ed8]" />
  </div>
);

const BranchTop: React.FC = () => (
  <div className="relative w-full h-7 sm:h-8" aria-hidden="true">
    <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[2.5px] h-3.5 sm:h-4 bg-[#4f86f7]" />
    <span className="absolute top-3.5 sm:top-4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-[#2563eb] z-10" />
    <div className="absolute top-3.5 sm:top-4 left-1/4 right-1/4 h-[2.5px] bg-[#60a5fa]" />
    <div className="absolute top-3.5 sm:top-4 bottom-0 left-1/4 w-[2.5px] bg-[#60a5fa]" />
    <div className="absolute top-3.5 sm:top-4 bottom-0 right-1/4 w-[2.5px] bg-[#60a5fa]" />
  </div>
);

const BranchMiddle: React.FC = () => (
  <div className="relative w-full h-8 sm:h-10" aria-hidden="true">
    <div className="absolute top-0 h-3 sm:h-4 left-1/4 w-[2.5px] bg-[#60a5fa]" />
    <div className="absolute top-0 h-3 sm:h-4 right-1/4 w-[2.5px] bg-[#60a5fa]" />
    <div className="absolute top-3 sm:top-4 left-1/4 right-1/4 h-[2.5px] bg-[#60a5fa]" />
    <div className="absolute top-3 sm:top-4 h-2 left-1/2 -translate-x-1/2 w-[2.5px] bg-[#4f86f7]" />
    <div className="absolute top-5 sm:top-6 left-1/4 right-1/4 h-[2.5px] bg-[#60a5fa]" />
    <div className="absolute top-5 sm:top-6 bottom-0 left-1/4 w-[2.5px] bg-[#60a5fa]" />
    <div className="absolute top-5 sm:top-6 bottom-0 right-1/4 w-[2.5px] bg-[#60a5fa]" />
  </div>
);

const BranchBottom: React.FC = () => (
  <div className="relative w-full h-7 sm:h-8" aria-hidden="true">
    <div className="absolute top-0 h-3 sm:h-3.5 left-1/4 w-[2.5px] bg-[#60a5fa]" />
    <div className="absolute top-0 h-3 sm:h-3.5 right-1/4 w-[2.5px] bg-[#60a5fa]" />
    <div className="absolute top-3 sm:top-3.5 left-1/4 right-1/4 h-[2.5px] bg-[#60a5fa]" />
    <div className="absolute top-3 sm:top-3.5 bottom-0 left-1/2 -translate-x-1/2 w-[2.5px] bg-[#4f86f7]" />
    <span className="absolute top-3 sm:top-3.5 left-1/2 -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-[#2563eb]" />
  </div>
);
