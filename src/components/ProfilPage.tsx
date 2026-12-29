import React from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  Pencil,
  LogOut,
  LogIn,
  DownloadCloud,
  QrCode,
} from 'lucide-react';
import { useState } from 'react';
import { Mascot } from './Mascot';
import { AvatarCircle } from './AvatarCircle';
import { ConfirmDialog } from './ConfirmDialog';
import type { AksaraSettings, MemberProfile, QuickModalType } from '../types/aksara';

interface ProfilPageProps {
  profile: MemberProfile | null;
  appVersion?: string;
  appUpdate?: AksaraSettings['appUpdate'];
  orgConfig?: AksaraSettings['orgConfig'];
  isSignedIn: boolean;
  onBack: () => void;
  onOpenModal: (modal: QuickModalType) => void;
  onLogout: () => void;
}

export const ProfilPage: React.FC<ProfilPageProps> = ({
  profile,
  appVersion = 'v1.0 (Build 1)',
  appUpdate,
  orgConfig,
  isSignedIn,
  onBack,
  onOpenModal,
  onLogout,
}) => {
  const [confirmLogout, setConfirmLogout] = useState(false);
  return (
    <div className="flex flex-col animate-aksara-in">
      <header className="bg-gradient-to-r from-[#1d4ed8] via-[#1356c4] to-[#00866a] text-white px-4 py-4 md:px-6 lg:px-8 flex items-center gap-3.5 shadow-sm">
        <button
          onClick={onBack}
          aria-label="Kembali ke Beranda"
          className="w-10 h-10 rounded-full hover:bg-white/15 flex items-center justify-center transition-colors shrink-0"
        >
          <ArrowLeft className="w-6 h-6" />
        </button>
        <div className="min-w-0">
          <h1 className="text-base sm:text-[22px] font-bold leading-tight truncate">
            Profil Anggota OSIS
          </h1>
          <p className="text-xs sm:text-[13px] text-white/85 truncate">
            Biodata resmi &amp; pengaturan akun Anda
          </p>
        </div>
      </header>

      <div className="px-4 py-5 md:px-6 lg:px-8 max-w-4xl w-full mx-auto flex flex-col gap-4">
        {!profile || !isSignedIn ? (
          <section className="aksara-card p-8 flex flex-col items-center text-center max-w-lg mx-auto w-full mt-4">
            <Mascot
              variant="welcome"
              alt="Selamat Datang AKSARA"
              className="w-36 h-36 drop-shadow-sm"
            />
            <h2 className="mt-4 text-xl font-bold text-slate-900">Belum Masuk Akun</h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed max-w-sm">
              Masuk menggunakan akun <b>AKSARA</b> Anda untuk melihat biodata, foto profil, dan mengatur akun OSIS.
            </p>
            <button
              onClick={() => onOpenModal('auth')}
              className="mt-5 inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#1847c6] hover:bg-[#1e40af] text-white text-sm font-semibold shadow-sm transition-colors"
            >
              <LogIn className="w-4 h-4" />
              <span>Masuk Akun AKSARA</span>
            </button>
          </section>
        ) : (
          <>
            <section className="aksara-card p-6 sm:p-8 flex flex-col items-center text-center">
              <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-full overflow-hidden border-[3px] border-slate-100 shadow-md">
                <AvatarCircle
                  src={profile.photoURL}
                  name={profile.name}
                  className="w-full h-full"
                  textClassName="text-3xl"
                />
              </div>
              <h2 className="mt-4 text-lg sm:text-[24px] font-bold text-slate-900">
                {profile.name}
              </h2>
              <p className="text-xs sm:text-[14px] text-slate-500 mt-0.5">{profile.username}</p>

              <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                <span className="px-4 py-1.5 rounded-full bg-[#e8f0fe] text-[#1d4ed8] text-xs font-semibold">
                  {profile.role}
                </span>
                <span className="px-4 py-1.5 rounded-full bg-[#d7f7ee] text-[#057a55] text-xs font-semibold">
                  Akses: {profile.accessLevel}
                </span>
              </div>
            </section>

            <section className="rounded-[24px] p-4 sm:p-5 bg-gradient-to-r from-[#eaf8fc] via-[#f4fbfe] to-[#ecf9f8] border border-cyan-200/70 flex items-center gap-4">
              <div className="w-16 h-16 sm:w-20 sm:h-20 shrink-0 flex items-center justify-center">
                <Mascot
                  variant="kta"
                  alt="Identitas Resmi Anggota OSIS"
                  className="w-full h-full drop-shadow-sm"
                />
              </div>
              <div className="min-w-0 flex-1">
                <span className="inline-block px-3 py-0.5 rounded-full bg-[#ccf1f5] text-[#00748a] text-xs font-bold">
                  Identitas Resmi Anggota
                </span>
                <p className="mt-1.5 text-[13px] text-slate-700 leading-snug">
                  Data profil dan E-KTA Anda terhubung langsung dengan sistem resmi <b>AKSARA</b>.
                </p>
              </div>
            </section>

            <section className="aksara-card p-5 sm:p-6">
              <div className="flex items-center gap-2.5 mb-4">
                <BadgeCheck className="w-6 h-6 text-[#1d4ed8] fill-[#1d4ed8]/10" />
                <h3 className="text-sm sm:text-[18px] font-semibold text-[#1d4ed8]">
                  Informasi Keanggotaan
                </h3>
              </div>

              <div className="divide-y divide-slate-100 text-[14px]">
                <ProfileRow label="Email" value={profile.email || '-'} />
                <ProfileRow label="Nomor Anggota (NIA)" value={profile.nia} tabular />
                <ProfileRow label="NIP" value={profile.nip || '-'} tabular />
                <ProfileRow label="Status" value={profile.role} />
                <ProfileRow label="Periode Kabinet" value={profile.period} tabular />
                <div className="py-3.5 flex flex-col sm:flex-row sm:items-start gap-1 sm:gap-6">
                  <span className="text-slate-500 font-medium sm:w-44 shrink-0">Motto</span>
                  <span className="text-slate-900 font-medium leading-relaxed">
                    {profile.motto ? `“${profile.motto}”` : '-'}
                  </span>
                </div>
              </div>
            </section>

            <button
              type="button"
              onClick={() => onOpenModal('qr-modal')}
              className="h-13 rounded-2xl bg-gradient-to-r from-[#057a55] to-[#1d4ed8] hover:opacity-95 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-sm transition-opacity"
            >
              <QrCode className="w-5 h-5" />
              <span>Tampilkan QR Absen (Piket &amp; Event)</span>
            </button>

            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => onOpenModal('edit-profil')}
                className="h-13 rounded-2xl bg-white border border-slate-200 hover:bg-slate-50 text-[#1d4ed8] text-sm font-semibold flex items-center justify-center gap-2 shadow-sm transition-colors"
              >
                <Pencil className="w-4 h-4" />
                <span>Edit Profil</span>
              </button>

              <button
                type="button"
                onClick={() => setConfirmLogout(true)}
                className="h-13 rounded-2xl bg-[#dc2626] hover:bg-[#b91c1c] text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-sm transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span>Keluar Akun</span>
              </button>
            </div>
          </>
        )}

        <section className="aksara-card p-5 sm:p-6">
          <div className="flex items-center gap-2.5 mb-3">
            <DownloadCloud className="w-5 h-5 text-[#1d4ed8]" />
            <h3 className="text-sm sm:text-[17px] font-semibold text-[#1d4ed8]">Pembaruan Aplikasi</h3>
          </div>
          <div className="divide-y divide-slate-100 text-[14px]">
            <ProfileRow label="Versi Aplikasi" value={appVersion} tabular />
            <ProfileRow label="Status Sinkronisasi" value="Terhubung Otomatis" />
            {orgConfig?.pembinaName && (
              <ProfileRow
                label={orgConfig.pembinaTitle || 'Pembina OSIS'}
                value={orgConfig.pembinaName}
              />
            )}
            {appUpdate?.publishedBy && (
              <ProfileRow label="Dipublikasikan Oleh" value={appUpdate.publishedBy} />
            )}
          </div>
          {appUpdate?.message && (
            <div className="mt-4 p-4 rounded-2xl bg-blue-50/70 border border-blue-100 text-xs sm:text-sm text-slate-700 leading-relaxed">
              {appUpdate.title && (
                <p className="font-bold text-[#1d4ed8] mb-1">{appUpdate.title}</p>
              )}
              <p className="whitespace-pre-line">{appUpdate.message}</p>
              {appUpdate.apkUrl && /^https?:\/\//i.test(appUpdate.apkUrl) && (
                <a
                  href={appUpdate.apkUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#1847c6] hover:bg-[#1e40af] text-white text-xs font-semibold transition-colors"
                >
                  <DownloadCloud className="w-4 h-4" />
                  <span>Unduh Aplikasi Terbaru</span>
                </a>
              )}
            </div>
          )}
        </section>
      </div>

      <ConfirmDialog
        open={confirmLogout}
        variant="logout"
        title="Keluar dari Akun?"
        description="Apakah Anda yakin ingin keluar dari akun AKSARA Anda?"
        onCancel={() => setConfirmLogout(false)}
        onConfirm={() => {
          setConfirmLogout(false);
          onLogout();
        }}
      />
    </div>
  );
};

const ProfileRow: React.FC<{ label: string; value: string; tabular?: boolean }> = ({
  label,
  value,
  tabular,
}) => (
  <div className="py-3.5 flex items-center justify-between gap-4">
    <span className="text-slate-500 font-medium">{label}</span>
    <span
      className={`text-slate-900 font-medium text-right truncate ${
        tabular ? 'tabular-nums' : ''
      }`}
    >
      {value}
    </span>
  </div>
);
