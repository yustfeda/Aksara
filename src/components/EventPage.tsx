import React, { useMemo, useState } from 'react';
import { Calendar, MapPin, Search, Users, Plus, Clock, Pencil, Trash2, QrCode } from 'lucide-react';
import { Mascot } from './Mascot';
import { ConfirmDialog } from './ConfirmDialog';
import { formatCountdown, formatDateID, toImageSrc } from '../utils/format';
import type { AksaraAttendance, AksaraEvent, MemberProfile, QuickModalType } from '../types/aksara';

interface EventPageProps {
  events: AksaraEvent[];
  attendance?: AksaraAttendance[];
  profile: MemberProfile | null;
  canCreateEvent: boolean;
  onOpenModal: (modal: QuickModalType) => void;
  onEditEvent: (ev: AksaraEvent) => void;
  onDeleteEvent: (id: string) => void;
  onJoinCommittee: (eventId: string) => void;
  onLeaveCommittee?: (eventId: string) => void;
  onOpenQrScanner?: (ev: AksaraEvent) => void;
}

type EventFilter = 'semua' | 'akan_datang' | 'berlangsung' | 'selesai';

const FILTERS: { id: EventFilter; label: string }[] = [
  { id: 'semua', label: 'Semua' },
  { id: 'akan_datang', label: 'Akan Datang' },
  { id: 'berlangsung', label: 'Berlangsung' },
  { id: 'selesai', label: 'Selesai' },
];

export const EventPage: React.FC<EventPageProps> = ({
  events,
  attendance = [],
  profile,
  canCreateEvent,
  onOpenModal,
  onEditEvent,
  onDeleteEvent,
  onJoinCommittee,
  onLeaveCommittee,
  onOpenQrScanner,
}) => {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<EventFilter>('semua');
  const [brokenBannerIds, setBrokenBannerIds] = useState<Record<string, boolean>>({});
  const [confirmDeleteEv, setConfirmDeleteEv] = useState<AksaraEvent | null>(null);

  const activeCount = useMemo(
    () => events.filter((e) => e.status !== 'selesai').length,
    [events]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return events.filter((e) => {
      if (filter !== 'semua' && e.status !== filter) return false;
      if (!q) return true;
      return (
        e.title.toLowerCase().includes(q) ||
        e.location.toLowerCase().includes(q) ||
        e.sekbid.toLowerCase().includes(q) ||
        e.description.toLowerCase().includes(q)
      );
    });
  }, [events, filter, search]);

  const countHadir = (ev: AksaraEvent) =>
    attendance.filter((a) => {
      if (a.status !== 'hadir') return false;
      if (a.eventId && a.eventId === ev.id) return true;
      return a.eventTitle.trim().toLowerCase() === ev.title.trim().toLowerCase();
    }).length;

  return (
    <div className="px-4 py-4 md:px-6 md:py-6 lg:px-8 lg:py-7 flex flex-col gap-4 animate-aksara-in">
      {/* Blue Hero Banner */}
      <section className="relative overflow-hidden rounded-[26px] bg-gradient-to-r from-[#1d4ed8] via-[#1356c4] to-[#0284c7] text-white p-5 sm:p-6 shadow-[0_12px_28px_-10px_rgba(29,78,216,0.42)]">
        <div className="pointer-events-none absolute -right-10 -top-12 w-44 h-44 rounded-full bg-white/10" />
        <div className="pointer-events-none absolute right-24 -bottom-16 w-40 h-40 rounded-full bg-cyan-300/15" />

        <div className="relative z-10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center shrink-0">
              <Calendar className="w-7 h-7 text-white" />
            </div>
            <div className="min-w-0">
              <span className="inline-block px-3 py-0.5 rounded-full bg-white/20 text-[11px] font-semibold mb-1.5 tabular-nums">
                {activeCount} Agenda Aktif
              </span>
              <h1 className="text-lg sm:text-[24px] font-bold leading-tight tracking-tight">
                Event &amp; Proker OSIS
              </h1>
              <p className="text-xs sm:text-[13px] text-white/85 mt-1 leading-snug">
                Hitung mundur otomatis, jadwal multi-hari &amp; daftar panitia
              </p>
            </div>
          </div>

          {canCreateEvent && (
            <button
              onClick={() => onOpenModal('buat-event')}
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/20 hover:bg-white/30 backdrop-blur-sm text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Buat Event</span>
            </button>
          )}
        </div>
      </section>

      {/* Search Bar */}
      <div className="relative">
        <Search className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari event, lokasi, atau sekbid..."
          className="w-full h-12 sm:h-13 pl-12 pr-4 rounded-2xl bg-white border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400 shadow-sm"
        />
      </div>

      {/* Filter Chips */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {FILTERS.map((f) => {
            const active = filter === f.id;
            return (
              <button
                key={f.id}
                onClick={() => setFilter(f.id)}
                className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-all ${
                  active
                    ? 'bg-[#dcfce7] text-[#047857] border border-[#bbf7d0]'
                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>

        {canCreateEvent && (
          <button
            onClick={() => onOpenModal('buat-event')}
            className="sm:hidden w-10 h-10 rounded-full bg-[#1d4ed8] text-white flex items-center justify-center shrink-0 shadow-sm"
            aria-label="Buat Event"
          >
            <Plus className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Orange Highlight Card with exact transparent mascot */}
      <section className="rounded-[22px] p-4 sm:p-5 bg-gradient-to-r from-[#fff8ec] via-[#fffdf8] to-[#fff5e6] border border-[#f59e0b]/80 flex items-center gap-4">
        <div className="w-16 h-16 sm:w-20 sm:h-20 shrink-0 flex items-center justify-center">
          <Mascot
            variant="wave"
            alt="Ayo Ikut Berkontribusi"
            className="w-full h-full drop-shadow-sm"
          />
        </div>
        <div className="min-w-0 flex-1">
          <span className="inline-block px-3.5 py-1 rounded-full bg-[#d9530f] text-white text-xs font-bold">
            Ayo Ikut Berkontribusi!
          </span>
          <p className="mt-2 text-[13px] sm:text-[14px] text-slate-800 leading-snug">
            Gabung kepanitiaan event OSIS dan kumpulkan pengalaman organisasi terbaik.
          </p>
        </div>
      </section>

      {/* Events List or Exact Empty State */}
      {filtered.length === 0 ? (
        <section className="flex flex-col items-center justify-center text-center py-12 sm:py-16 px-6">
          <Mascot
            variant="confused"
            alt="Belum ada event OSIS"
            className="w-28 h-28 sm:w-32 sm:h-32 mb-3 drop-shadow-sm"
          />
          <h2 className="text-base sm:text-[19px] font-bold text-slate-900">Belum ada event OSIS</h2>
          <p className="mt-1.5 text-xs sm:text-[14px] text-slate-500 max-w-sm leading-relaxed">
            Event yang dibuat oleh Admin atau Sekretaris OSIS akan tampil di sini.
          </p>
        </section>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((ev) => {
            const countdown = formatCountdown(ev.startDate);
            const pName = (profile?.name || '').trim().toLowerCase();
            const pNia = (profile?.nia || '').trim().toLowerCase();
            const hasName = Boolean(
              pName && (ev.committeeMembers || []).some((m) => m.trim().toLowerCase() === pName)
            );
            const evNias = (ev as AksaraEvent & { committeeNias?: string[] }).committeeNias || [];
            const hasNia = Boolean(
              pNia && pNia !== '-' && evNias.some((n) => n.trim().toLowerCase() === pNia)
            );
            const joined = Boolean(profile && (hasName || hasNia));
            const bannerSrc = ev.bannerUrl ? toImageSrc(ev.bannerUrl) : '';
            const showBanner = Boolean(bannerSrc && !brokenBannerIds[ev.id]);
            const hadirCount = countHadir(ev);
            const panitiaTotal = ev.committeeCount || (ev.committeeMembers || []).length || 0;

            return (
              <article key={ev.id} className="aksara-card-sm overflow-hidden flex flex-col">
                {showBanner && (
                  <div className="relative w-full h-40 sm:h-44 bg-gradient-to-br from-blue-600 to-cyan-500 overflow-hidden">
                    <img
                      src={bannerSrc}
                      alt={ev.title}
                      loading="lazy"
                      decoding="async"
                      onError={() =>
                        setBrokenBannerIds((prev) => ({ ...prev, [ev.id]: true }))
                      }
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/55 via-transparent to-transparent" />
                    <span
                      className={`absolute top-3 right-3 px-2.5 py-1 rounded-full text-[11px] font-semibold backdrop-blur-sm ${
                        ev.status === 'berlangsung'
                          ? 'bg-emerald-500/90 text-white'
                          : ev.status === 'selesai'
                            ? 'bg-slate-800/80 text-white'
                            : 'bg-blue-600/90 text-white'
                      }`}
                    >
                      {ev.status === 'berlangsung'
                        ? 'Berlangsung'
                        : ev.status === 'selesai'
                          ? 'Selesai'
                          : 'Akan Datang'}
                    </span>
                  </div>
                )}

                <div className="p-5 flex flex-col gap-3 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-blue-700">{ev.sekbid}</p>
                      <h3 className="text-base sm:text-lg font-bold text-slate-900 mt-0.5 leading-snug">
                        {ev.title}
                      </h3>
                    </div>
                    {!showBanner && (
                      <span
                        className={`px-2.5 py-1 rounded-full text-[11px] font-semibold shrink-0 ${
                          ev.status === 'berlangsung'
                            ? 'bg-emerald-50 text-emerald-700'
                            : ev.status === 'selesai'
                              ? 'bg-slate-100 text-slate-600'
                              : 'bg-blue-50 text-blue-700'
                        }`}
                      >
                        {ev.status === 'berlangsung'
                          ? 'Berlangsung'
                          : ev.status === 'selesai'
                            ? 'Selesai'
                            : 'Akan Datang'}
                      </span>
                    )}
                  </div>

                  {ev.description && (
                    <p className="text-sm text-slate-600 leading-relaxed line-clamp-2">
                      {ev.description}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-blue-600" />
                      {formatDateID(ev.startDate)}
                      {ev.endDate && ev.endDate !== ev.startDate ? ` – ${formatDateID(ev.endDate)}` : ''}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-orange-500" />
                      {ev.location}
                    </span>
                    <span className="inline-flex items-center gap-1.5 tabular-nums">
                      <Users className="w-3.5 h-3.5 text-teal-600" />
                      {panitiaTotal} Panitia
                    </span>
                  </div>

                  {canCreateEvent && onOpenQrScanner && (
                    <button
                      type="button"
                      onClick={() => onOpenQrScanner(ev)}
                      className="w-full py-2.5 px-3.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors tabular-nums"
                    >
                      <QrCode className="w-4 h-4 text-emerald-700" />
                      <span>
                        Absensi Panitia ({hadirCount}/{panitiaTotal} Hadir)
                      </span>
                    </button>
                  )}

                  <div className="pt-2 mt-auto border-t border-slate-100 flex items-center justify-between gap-2">
                    {countdown ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 tabular-nums">
                        <Clock className="w-3.5 h-3.5" />
                        {countdown}
                      </span>
                    ) : (
                      <span />
                    )}

                    <div className="flex items-center gap-2 shrink-0">
                      {canCreateEvent && (
                        <>
                          <button
                            onClick={() => onEditEvent(ev)}
                            aria-label="Edit event"
                            className="p-1.5 rounded-full bg-slate-100 hover:bg-blue-50 text-slate-600 hover:text-blue-700 transition-colors"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setConfirmDeleteEv(ev)}
                            aria-label="Hapus event"
                            className="p-1.5 rounded-full bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-600 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                      {joined ? (
                        <div className="flex items-center gap-1.5 flex-wrap justify-end">
                          <span className="px-3 py-1.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            Terdaftar Panitia
                          </span>
                          {ev.status !== 'selesai' && onLeaveCommittee && (
                            <button
                              type="button"
                              onClick={() => onLeaveCommittee(ev.id)}
                              className="px-3 py-1.5 rounded-full text-[11px] font-semibold bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 transition-colors"
                            >
                              Batalkan Panitia
                            </button>
                          )}
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onJoinCommittee(ev.id)}
                          disabled={ev.status === 'selesai'}
                          className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                            ev.status === 'selesai'
                              ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                              : 'bg-[#d9530f] hover:bg-[#c2410c] text-white'
                          }`}
                        >
                          {ev.status === 'selesai' ? 'Event Selesai' : 'Gabung Panitia'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmDeleteEv)}
        title="Hapus Event OSIS?"
        description={
          confirmDeleteEv ? (
            <>
              Yakin menghapus event <b>{confirmDeleteEv.title}</b>?
            </>
          ) : null
        }
        onCancel={() => setConfirmDeleteEv(null)}
        onConfirm={() => {
          if (confirmDeleteEv) onDeleteEvent(confirmDeleteEv.id);
          setConfirmDeleteEv(null);
        }}
      />
    </div>
  );
};

