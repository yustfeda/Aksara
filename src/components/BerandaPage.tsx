import React, { useEffect, useState } from 'react';
import {
  Briefcase,
  Calendar,
  Network,
  Megaphone,
  MessageSquare,
  Wallet,
  ClipboardCheck,
  HelpCircle,
  Sun,
  Quote,
  Plus,
  LogIn,
  ShieldAlert,
  Check,
  Trash2,
  ExternalLink,
  AlertTriangle,
  CalendarClock,
  CalendarOff,
} from 'lucide-react';
import { Mascot } from './Mascot';
import { DAILY_AYAT_LIST } from '../data/surahs';
import { formatDateID, formatRupiah } from '../utils/format';
import { AksaraLogo } from './AksaraLogo';
import { AvatarCircle } from './AvatarCircle';
import { ConfirmDialog } from './ConfirmDialog';
import { AspirationCard } from './AspirationCard';
import { FloatingLinkIconGlyph, LINK_COLOR_MAP } from './FloatingQuickLinks';
import type { AksaraAppConfig } from '../hooks/useAksaraStore';
import type {
  AksaraAnnouncement,
  AksaraAspiration,
  AksaraAttendance,
  AksaraBanner,
  AksaraEvent,
  AksaraFloatingLink,
  AksaraPiketHoliday,
  AksaraQuote,
  AksaraSettings,
  InfoSubTab,
  MemberProfile,
  NavTab,
  QuickModalType,
} from '../types/aksara';

interface BerandaPageProps {
  profile: MemberProfile | null;
  isAdmin: boolean;
  isSignedIn: boolean;
  appConfig: AksaraAppConfig;
  settings?: AksaraSettings;
  divisionsCount?: number;
  unseenProkerCount?: number;
  piketSchedulesCount?: number;
  myPiketTodayCount?: number;
  todayPiketHoliday?: AksaraPiketHoliday | null;
  unseenEventCount?: number;
  unseenInfoCount?: number;
  unseenAspirationCount?: number;
  latestAnnouncement?: AksaraAnnouncement | null;
  latestEvent?: AksaraEvent | null;
  permissionDeniedCols: string[];
  activeEventsCount: number;
  announcementsCount: number;
  aspirations: AksaraAspiration[];
  kasBalance: number;
  attendanceStats: { hadir: number; tidakHadir: number };
  myAbsenceNotifications?: AksaraAttendance[];
  floatingLinks?: AksaraFloatingLink[];
  quotes: AksaraQuote[];
  pendingQuotes: AksaraQuote[];
  banners: AksaraBanner[];
  onNavigate: (tab: NavTab, subTab?: InfoSubTab) => void;
  onOpenModal: (modal: QuickModalType) => void;
  onOpenSurah: (surahNumber: number) => void;
  onApproveQuote: (id: string) => void;
  onDeleteQuote: (id: string) => void;
  currentAccountKey?: string;
  onLikeAspiration: (id: string) => void | Promise<void>;
  onAddAspirationComment: (aspirationId: string, message: string) => void | Promise<void>;
  onDeleteAspirationComment?: (aspirationId: string, commentId: string) => void | Promise<void>;
}

export const BerandaPage: React.FC<BerandaPageProps> = ({
  profile,
  isAdmin,
  isSignedIn,
  appConfig,
  settings,
  divisionsCount = 0,
  unseenProkerCount = 0,
  piketSchedulesCount = 0,
  myPiketTodayCount = 0,
  todayPiketHoliday = null,
  unseenEventCount = 0,
  unseenInfoCount = 0,
  unseenAspirationCount = 0,
  latestAnnouncement = null,
  latestEvent = null,
  permissionDeniedCols,
  activeEventsCount,
  announcementsCount,
  aspirations,
  kasBalance,
  attendanceStats,
  myAbsenceNotifications = [],
  floatingLinks = [],
  quotes,
  pendingQuotes,
  banners,
  onNavigate,
  onOpenModal,
  onOpenSurah,
  onApproveQuote,
  onDeleteQuote,
  currentAccountKey = '',
  onLikeAspiration,
  onAddAspirationComment,
  onDeleteAspirationComment,
}) => {
  const [slideIdx, setSlideIdx] = useState(0);
  const [bannerImgError, setBannerImgError] = useState(false);
  const [confirmDeleteQuote, setConfirmDeleteQuote] = useState<AksaraQuote | null>(null);
  const dailyAyat = DAILY_AYAT_LIST[new Date().getDate() % DAILY_AYAT_LIST.length];

  useEffect(() => {
    if (banners.length <= 1) return;
    const timer = window.setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % banners.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [banners.length]);

  const activeBanner = banners.length > 0 ? banners[slideIdx % banners.length] : null;
  const latestAspirations = aspirations.slice(0, 4);

  useEffect(() => {
    setBannerImgError(false);
  }, [activeBanner?.imageUrl]);

  const bannerGradients = [
    'from-[#0d3b91] via-[#1356c4] to-[#0a2c70]',
    'from-[#0f766e] via-[#057a55] to-[#064e3b]',
    'from-[#6d28d9] via-[#4f46e5] to-[#1e3a8a]',
    'from-[#b45309] via-[#d97706] to-[#9a3412]',
  ];
  const bannerGrad =
    bannerGradients[(activeBanner?.colorIndex ?? 0) % bannerGradients.length] ||
    bannerGradients[0];

  return (
    <div className="px-4 py-4 md:px-6 md:py-6 lg:px-8 lg:py-7 flex flex-col gap-5">
      {/* Permission notice ONLY when Firebase rules require sign-in */}
      {permissionDeniedCols.length > 0 && !isSignedIn && (
        <div className="rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3 flex items-center justify-between gap-3 text-xs sm:text-sm text-amber-900">
          <div className="flex items-center gap-2.5 min-w-0">
            <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0" />
            <p className="leading-snug">
              Silakan masuk ke akun <b>AKSARA</b> untuk menampilkan seluruh informasi OSIS.
            </p>
          </div>
          <button
            onClick={() => onOpenModal('auth')}
            className="px-3.5 py-1.5 rounded-full bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold whitespace-nowrap shrink-0"
          >
            Masuk Akun
          </button>
        </div>
      )}

      {/* User Absence Notification — ONLY shown while the referenced Event still exists! */}
      {myAbsenceNotifications.length > 0 && (
        <div className="rounded-2xl bg-rose-50 border border-rose-200 px-4 py-3 flex items-start justify-between gap-3 text-xs sm:text-sm text-rose-900">
          <div className="flex items-start gap-2.5 min-w-0">
            <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div className="min-w-0">
              <p className="font-bold">Catatan Ketidakhadiran ({myAbsenceNotifications.length})</p>
              <p className="text-[11px] sm:text-xs text-rose-800 mt-0.5 leading-snug">
                Anda tercatat tidak hadir pada:{' '}
                <b>
                  {myAbsenceNotifications
                    .slice(0, 3)
                    .map((a) => `${a.eventTitle} (${formatDateID(a.date)})`)
                    .join(', ')}
                </b>
              </p>
            </div>
          </div>
          <button
            onClick={() => onOpenModal('absen')}
            className="px-3 py-1 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-[10.5px] font-semibold whitespace-nowrap shrink-0"
          >
            Lihat Rekap
          </button>
        </div>
      )}

      {/* New Program Kerja notification for members */}
      {unseenProkerCount > 0 && (
        <button
          type="button"
          onClick={() => onOpenModal('proker')}
          className="w-full text-left rounded-2xl bg-emerald-50 border border-emerald-200 hover:bg-emerald-100/70 px-4 py-3 flex items-center justify-between gap-3 text-xs sm:text-sm text-emerald-900 transition-colors"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-xl bg-emerald-600 text-white font-extrabold text-xs flex items-center justify-center shrink-0 tabular-nums">
              +{unseenProkerCount}
            </span>
            <div className="min-w-0">
              <p className="font-bold">Program Kerja Baru Tersedia</p>
              <p className="text-[11px] sm:text-xs text-emerald-800 truncate">
                Ada {unseenProkerCount} program kerja baru yang belum Anda lihat.
              </p>
            </div>
          </div>
          <span className="px-3 py-1 rounded-full bg-emerald-600 text-white text-[10.5px] font-semibold whitespace-nowrap shrink-0">
            Lihat
          </span>
        </button>
      )}

      {/* Desktop Top Row: Greeting + Banner Carousel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Greeting Card */}
        <section className="aksara-card p-5 md:p-6 lg:col-span-7 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1 min-w-0">
              <span className="inline-block px-3 py-1 rounded-full bg-[#e8f0fe] text-[#1d4ed8] text-[11px] font-bold tracking-wide">
                SELAMAT DATANG DI APLIKASI AKSARA
              </span>
              <h1 className="mt-2.5 text-lg sm:text-[26px] font-extrabold text-slate-900 leading-tight tracking-tight break-words">
                {profile ? `Halo, ${profile.name}!` : 'Halo, Anggota AKSARA!'}
              </h1>
              <p className="mt-1 text-xs sm:text-[13px] font-medium text-slate-500">
                {profile
                  ? `${profile.role} • ${profile.nia}`
                  : 'Masuk akun untuk menampilkan profil & E-KTA Anda'}
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-2">
                <button
                  onClick={() => onOpenModal('panduan')}
                  className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#e0f5ec] border border-[#b6e4d2] text-[#057a55] text-[13px] font-semibold hover:bg-[#d1efe2] transition-colors"
                >
                  <HelpCircle className="w-4 h-4" />
                  <span>Panduan Menu</span>
                </button>
                {!isSignedIn && (
                  <button
                    onClick={() => onOpenModal('auth')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#1847c6] hover:bg-[#1e40af] text-white text-[13px] font-semibold transition-colors"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>Masuk Akun</span>
                  </button>
                )}
              </div>
            </div>

            <div className="w-24 h-24 sm:w-28 sm:h-28 shrink-0 flex items-center justify-center overflow-hidden">
              <Mascot
                variant="welcome"
                alt="Maskot Selamat Datang AKSARA"
                className="w-full h-full"
              />
            </div>
          </div>

          {/* 3 Live Stat Mini-Cards */}
          <div className="mt-5 grid grid-cols-3 gap-2.5 sm:gap-3">
            <button
              onClick={() => onNavigate('event')}
              className="text-left p-3 sm:p-3.5 rounded-2xl bg-[#edf2ff] hover:bg-[#e1e9ff] transition-colors"
            >
              <p className="text-base sm:text-[22px] font-bold text-[#1d4ed8] tabular-nums leading-tight">
                {activeEventsCount}
              </p>
              <p className="text-[10.5px] sm:text-xs font-medium text-[#3b5bdb] mt-0.5 truncate">
                Event Aktif
              </p>
            </button>

            <button
              onClick={() => onNavigate('info', 'informasi')}
              className="text-left p-2.5 sm:p-3.5 rounded-2xl bg-[#e3f8f0] hover:bg-[#d4f2e6] transition-colors"
            >
              <p className="text-base sm:text-[22px] font-bold text-[#057a55] tabular-nums leading-tight">
                {announcementsCount}
              </p>
              <p className="text-[10.5px] sm:text-xs font-medium text-[#0c8566] mt-0.5 truncate">
                Pengumuman
              </p>
            </button>

            <button
              onClick={() => onNavigate('info', 'kas')}
              className="text-left p-2.5 sm:p-3.5 rounded-2xl bg-[#fef6d8] hover:bg-[#fdefbe] transition-colors"
            >
              <p className="text-[13px] sm:text-[20px] font-bold text-[#9a6300] tabular-nums leading-tight truncate">
                {formatRupiah(kasBalance)}
              </p>
              <p className="text-[10.5px] sm:text-xs font-medium text-[#b57a0d] mt-0.5 truncate">
                Kas OSIS
              </p>
            </button>
          </div>
        </section>

        {/* Live Cabinet Banner Carousel (fixed height prevents layout/scroll jump on slide change) */}
        <section className="lg:col-span-5 flex flex-col justify-between gap-2.5 [overflow-anchor:none]">
          {activeBanner?.imageUrl && !bannerImgError ? (
            <div
              className={`relative overflow-hidden rounded-[26px] h-[228px] sm:h-[248px] lg:h-[260px] shadow-[0_14px_30px_-10px_rgba(16,66,184,0.38)] bg-gradient-to-br ${bannerGrad}`}
            >
              <img
                src={activeBanner.imageUrl}
                alt={activeBanner.title || 'Banner Kabinet AKSARA'}
                decoding="async"
                referrerPolicy="no-referrer"
                onError={() => setBannerImgError(true)}
                className="absolute inset-0 w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-900/15 to-slate-900/25" />
              <div className="relative z-10 h-full p-5 flex flex-col justify-between text-white">
                {activeBanner.badge && (
                  <span className="self-start px-3 py-1 rounded-full bg-slate-900/50 backdrop-blur-sm text-[10px] font-bold tracking-wider">
                    {activeBanner.badge}
                  </span>
                )}
                <div>
                  {activeBanner.title && (
                    <h2 className="text-xl font-extrabold leading-tight drop-shadow-sm line-clamp-2">{activeBanner.title}</h2>
                  )}
                  {activeBanner.subtitle && (
                    <p className="text-xs text-white/95 mt-1 drop-shadow-sm line-clamp-1">{activeBanner.subtitle}</p>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div
              className={`relative overflow-hidden rounded-[26px] bg-gradient-to-br ${bannerGrad} text-white p-5 sm:p-6 h-[228px] sm:h-[248px] lg:h-[260px] flex flex-col justify-between shadow-[0_14px_30px_-10px_rgba(16,66,184,0.45)]`}
            >
              <div className="pointer-events-none absolute -right-10 -bottom-10 w-52 h-52 rounded-full bg-white/10" />
              <div className="pointer-events-none absolute right-14 top-6 w-28 h-28 rounded-full bg-sky-300/15" />

              <div className="relative z-10 flex items-center justify-between gap-2 text-[11px] font-semibold">
                <div className="flex flex-col min-w-0">
                  <span className="text-white/95 leading-tight truncate">
                    {activeBanner?.school || appConfig.schoolName}
                  </span>
                  <span className="text-white/75 text-[10px] leading-tight truncate">
                    {settings?.orgConfig?.pembinaName || appConfig.generation}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 bg-white/15 backdrop-blur-sm px-2.5 py-1 rounded-full shrink-0">
                  <AksaraLogo size={18} className="border-0 bg-white" />
                  <span className="text-[11px] font-bold tracking-tight">AKSARA</span>
                </div>
              </div>

              <div className="relative z-10 my-1 flex items-center gap-4 min-h-0">
                <div className="w-20 h-20 sm:w-24 sm:h-24 shrink-0 flex items-center justify-center">
                  <Mascot
                    variant="wave"
                    alt="Kabinet AKSARA"
                    className="w-full h-full drop-shadow-lg"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <span className="inline-block px-3 py-1 rounded-full bg-slate-900/35 backdrop-blur-sm text-[10px] font-bold tracking-wider mb-1">
                    {activeBanner?.badge || appConfig.cabinetName}
                  </span>
                  <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-none truncate">
                    {activeBanner?.title || 'AKSARA'}
                  </h2>
                  <p className="text-xs text-white/85 mt-1 leading-snug line-clamp-2">
                    {activeBanner?.subtitle || 'Aspirasi, Karya, dan Suara Siswa'}
                  </p>
                </div>
              </div>

              <div className="relative z-10 flex items-center justify-between text-[10px] text-white/85 pt-2 border-t border-white/15">
                <span className="font-semibold text-white truncate">
                  {settings?.orgConfig?.pembinaTitle || activeBanner?.tag || 'aksara badge'}
                </span>
                <span className="truncate max-w-[65%]">{appConfig.contactEmail}</span>
              </div>
            </div>
          )}

          {/* Dots only when multiple live banners exist (fixed height slot) */}
          {banners.length > 1 && (
            <div className="h-4 flex items-center justify-center gap-2">
              {banners.map((b, idx) => (
                <button
                  key={b.id}
                  onClick={() => setSlideIdx(idx)}
                  aria-label={`Banner ${idx + 1}`}
                  className={`h-2 rounded-full transition-all duration-200 ${
                    idx === slideIdx % banners.length
                      ? 'w-7 bg-[#1d4ed8]'
                      : 'w-2 bg-slate-300 hover:bg-slate-400'
                  }`}
                />
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Ayat Pilihan Hari Ini */}
      <section
        onClick={() => onOpenSurah(dailyAyat.surahNumber)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === 'Enter' && onOpenSurah(dailyAyat.surahNumber)}
        className="relative overflow-hidden rounded-[24px] p-5 md:p-6 bg-gradient-to-br from-[#ffffff] via-[#f4fbf8] to-[#e4f6ef] border border-emerald-100/90 shadow-[0_8px_24px_-8px_rgba(5,122,85,0.12)] cursor-pointer hover:shadow-[0_12px_28px_-8px_rgba(5,122,85,0.18)] transition-all"
      >
        <div className="pointer-events-none absolute -right-14 -top-14 w-56 h-56 rounded-full bg-emerald-200/30" />
        <div className="relative z-10 flex items-center justify-between gap-2 mb-4">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/90 border border-amber-200/80 text-slate-700 text-xs font-semibold">
            <Sun className="w-3.5 h-3.5 text-amber-500" />
            <span>Ayat Pilihan Hari Ini</span>
          </div>
          <span className="text-xs sm:text-sm font-bold text-[#057a55]">{dailyAyat.ref}</span>
        </div>

        <p
          dir="rtl"
          className="relative z-10 font-arabic text-center text-xl sm:text-[28px] md:text-[31px] text-slate-900 leading-[2.1] my-2"
        >
          {dailyAyat.arabic}
        </p>

        <p className="relative z-10 mt-3 text-center text-[13px] sm:text-[14px] italic text-slate-600 max-w-2xl mx-auto leading-relaxed">
          {dailyAyat.translation}
        </p>
      </section>

      {/* Sorotan Terbaru (Pengumuman & Event — Aspirasi dipisah di bagian bawah) */}
      {(latestAnnouncement || latestEvent) && (
        <section className="flex flex-col gap-3">
          <div>
            <h2 className="text-base sm:text-[19px] font-bold text-slate-900 tracking-tight">
              Sorotan Terbaru
            </h2>
            <p className="text-[12px] sm:text-[13px] text-slate-500 mt-0.5">
              Pengumuman dan event terkini yang wajib Anda cek
            </p>
          </div>
          <div
            className={`grid grid-cols-1 gap-3 ${
              latestAnnouncement && latestEvent ? 'md:grid-cols-2' : ''
            }`}
          >
            {latestAnnouncement && (
              <button
                type="button"
                onClick={() => onNavigate('info', 'informasi')}
                className="aksara-shine text-left rounded-[22px] p-4 sm:p-5 bg-gradient-to-br from-[#4f46e5] via-[#6d28d9] to-[#0284c7] text-white shadow-[0_12px_26px_-10px_rgba(79,70,229,0.55)] hover:-translate-y-0.5 transition-transform flex flex-col gap-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/20 text-[10px] font-extrabold uppercase tracking-wider">
                    <Megaphone className="w-3 h-3" />
                    Pengumuman Terbaru
                  </span>
                  {unseenInfoCount > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-extrabold tabular-nums">
                      +{unseenInfoCount}
                    </span>
                  )}
                </div>
                <p className="text-sm sm:text-base font-extrabold leading-snug line-clamp-2">
                  {latestAnnouncement.title}
                </p>
                <p className="text-xs text-white/85 line-clamp-2 leading-relaxed">
                  {latestAnnouncement.content}
                </p>
                <span className="mt-auto text-[10.5px] font-semibold text-white/80">
                  {formatDateID(latestAnnouncement.createdAt)} • Ketuk untuk baca
                </span>
              </button>
            )}

            {latestEvent && (
              <button
                type="button"
                onClick={() => onNavigate('event')}
                className="aksara-shine text-left rounded-[22px] p-4 sm:p-5 bg-gradient-to-br from-[#d9480f] via-[#ea580c] to-[#f59e0b] text-white shadow-[0_12px_26px_-10px_rgba(217,72,15,0.5)] hover:-translate-y-0.5 transition-transform flex flex-col gap-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/20 text-[10px] font-extrabold uppercase tracking-wider">
                    <Calendar className="w-3 h-3" />
                    Event Terbaru
                  </span>
                  {unseenEventCount > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-slate-900/75 text-white text-[10px] font-extrabold tabular-nums">
                      +{unseenEventCount}
                    </span>
                  )}
                </div>
                <p className="text-sm sm:text-base font-extrabold leading-snug line-clamp-2">
                  {latestEvent.title}
                </p>
                <p className="text-xs text-white/90 line-clamp-2 leading-relaxed">
                  {latestEvent.location} • {latestEvent.sekbid}
                </p>
                <span className="mt-auto text-[10.5px] font-semibold text-white/85">
                  {formatDateID(latestEvent.startDate)} • Ketuk lihat detail
                </span>
              </button>
            )}
          </div>
        </section>
      )}

      {/* Menu Cepat AKSARA */}
      <section className="flex flex-col gap-3">
        <div>
          <h2 className="text-base sm:text-[21px] font-bold text-slate-900 tracking-tight">
            Menu Cepat AKSARA
          </h2>
          <p className="text-[13px] text-slate-500 mt-0.5">
            Kendali organisasi, layanan anggota &amp; rekapan absen
          </p>
        </div>

        <div className="grid grid-cols-3 md:grid-cols-6 gap-3 sm:gap-4">
          <QuickMenuCard
            title="Program Kerja"
            subtitle={divisionsCount > 0 ? `${divisionsCount} Divisi` : 'Progres Divisi'}
            iconBg="bg-[#d7f7ee]"
            badgeCount={unseenProkerCount}
            icon={<Briefcase className="w-5 h-5 text-[#057a55]" />}
            onClick={() => onOpenModal('proker')}
          />
          <QuickMenuCard
            title="Kalender OSIS"
            subtitle="Jadwal Agenda"
            iconBg="bg-[#e3ecff]"
            icon={<Calendar className="w-5 h-5 text-[#1d4ed8]" />}
            onClick={() => onOpenModal('kalender')}
          />
          <QuickMenuCard
            title="Struktur OSIS"
            subtitle="Kabinet Aktif"
            iconBg="bg-[#f0e9ff]"
            icon={<Network className="w-5 h-5 text-[#7c3aed]" />}
            onClick={() => onNavigate('struktur')}
          />
          <QuickMenuCard
            title="Informasi"
            subtitle="Info & Memo"
            iconBg="bg-[#d6f5fd]"
            badgeCount={unseenInfoCount}
            icon={<Megaphone className="w-5 h-5 text-[#0284c7]" />}
            onClick={() => onNavigate('info', 'informasi')}
          />
          <QuickMenuCard
            title="Aspirasi"
            subtitle={`${aspirations.length} Suara`}
            iconBg="bg-[#ede9fe]"
            badgeCount={unseenAspirationCount}
            icon={<MessageSquare className="w-5 h-5 text-[#6d28d9]" />}
            onClick={() => onNavigate('info', 'aspirasi')}
          />
          <QuickMenuCard
            title="Rapat & Kas"
            subtitle="Transparansi"
            iconBg="bg-[#e0f2fe]"
            icon={<Wallet className="w-5 h-5 text-[#0369a1]" />}
            onClick={() => onNavigate('info', 'kas')}
          />
        </div>

        {/* Custom Link Buttons added via Admin Panel (placement: beranda / both) */}
        {floatingLinks.filter((l) => l.active && (l.placement === 'beranda' || l.placement === 'both')).length > 0 && (
          <div className="flex flex-wrap gap-2 pt-1">
            {floatingLinks
              .filter((l) => l.active && (l.placement === 'beranda' || l.placement === 'both'))
              .map((link) => {
                const st = LINK_COLOR_MAP[link.color] || LINK_COLOR_MAP.blue;
                return (
                  <a
                    key={link.id}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold text-white ${st.bg} ${st.hover} shadow-xs transition-colors`}
                  >
                    <FloatingLinkIconGlyph icon={link.icon} className="w-3.5 h-3.5" />
                    <span>{link.title}</span>
                    <ExternalLink className="w-3 h-3 opacity-80" />
                  </a>
                );
              })}
          </div>
        )}
      </section>

      {/* Piket Program Kerja (Standout Highlight) & Rekap Absen */}
      <div className="flex flex-col gap-3.5">
        <section
          className={`relative overflow-hidden rounded-[24px] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-white transition-transform hover:-translate-y-0.5 ${
            todayPiketHoliday
              ? 'bg-gradient-to-r from-[#dc2626] via-[#ef4444] to-[#b91c1c] shadow-[0_14px_30px_-10px_rgba(220,38,38,0.5)] border border-rose-300/60'
              : myPiketTodayCount > 0
                ? 'aksara-shine bg-gradient-to-r from-[#057a55] via-[#0d9488] to-[#1d4ed8] shadow-[0_14px_30px_-10px_rgba(5,122,85,0.5)]'
                : 'aksara-shine bg-gradient-to-r from-[#047857] via-[#057a55] to-[#0f766e] shadow-[0_14px_30px_-10px_rgba(5,122,85,0.45)]'
          }`}
        >
          {todayPiketHoliday && (
            <div
              aria-hidden="true"
              className="pointer-events-none select-none absolute inset-0 z-0 flex items-center justify-center overflow-hidden"
            >
              <span className="-rotate-12 text-white/15 font-black tracking-[0.35em] text-5xl sm:text-7xl uppercase whitespace-nowrap">
                LIBUR
              </span>
            </div>
          )}

          <div className="relative z-10 flex items-start sm:items-center gap-4 min-w-0">
            <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur-xs border border-white/25 flex items-center justify-center shrink-0 shadow-xs">
              {todayPiketHoliday ? (
                <CalendarOff className="w-7 h-7 text-white" />
              ) : (
                <CalendarClock className="w-7 h-7 text-white" />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                {todayPiketHoliday ? (
                  <span className="px-2.5 py-0.5 rounded-full bg-white text-rose-700 text-[10px] font-black tracking-wide uppercase shadow-xs">
                    TIDAK ADA PIKET HARI INI!
                  </span>
                ) : myPiketTodayCount > 0 ? (
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-300 text-slate-950 text-[10px] font-black tracking-wide uppercase shadow-xs">
                    {myPiketTodayCount} TUGAS PIKET ANDA HARI INI!
                  </span>
                ) : (
                  <span className="px-2.5 py-0.5 rounded-full bg-white/20 text-white text-[10px] font-extrabold tracking-wider uppercase border border-white/25">
                    JADWAL PIKET OSIS
                  </span>
                )}
              </div>
              <h3 className="text-lg sm:text-xl font-black tracking-tight text-white mt-1.5 leading-tight">
                Piket Program Kerja
              </h3>
              <p className="text-xs sm:text-[13.5px] text-white/90 font-medium mt-0.5 leading-snug">
                {todayPiketHoliday
                  ? `Libur: ${todayPiketHoliday.label} • Tidak perlu absen hari ini`
                  : piketSchedulesCount > 0
                    ? `${piketSchedulesCount} jadwal aktif • Absensi wajib scan QR`
                    : 'Jadwal harian, mingguan, bulanan & tahunan'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('piket')}
            className={`relative z-10 px-5 py-2.5 rounded-full bg-white text-xs sm:text-sm font-extrabold shadow-md hover:scale-[1.02] active:scale-[0.98] transition-all whitespace-nowrap shrink-0 self-start sm:self-center ${
              todayPiketHoliday
                ? 'text-rose-700 hover:bg-rose-50'
                : 'text-[#057a55] hover:bg-emerald-50'
            }`}
          >
            {myPiketTodayCount > 0 && !todayPiketHoliday
              ? 'Buka Piket Sekarang'
              : 'Lihat Jadwal Piket'}
          </button>
        </section>

        <section className="aksara-card-sm p-4 sm:p-5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-[#e3ecff] flex items-center justify-center shrink-0">
              <ClipboardCheck className="w-6 h-6 text-[#1d4ed8]" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-[16px] font-bold text-slate-900 truncate">
                Rekap Absen Acara OSIS (Tabel)
              </h3>
              <p className="text-[12px] sm:text-[13px] text-slate-500 mt-0.5 tabular-nums">
                {attendanceStats.hadir} Hadir • {attendanceStats.tidakHadir} Tidak Hadir
              </p>
            </div>
          </div>
          <button
            onClick={() => onOpenModal('absen')}
            className="px-4 py-2 rounded-full bg-[#e8f0fe] text-[#1d4ed8] text-xs sm:text-sm font-semibold hover:bg-[#d8e6fd] transition-colors whitespace-nowrap shrink-0"
          >
            Buka Tabel
          </button>
        </section>
      </div>

      {/* Ayo Ikut Berkontribusi Banner (Exact transparent owl mascot!) */}
      <section className="rounded-[24px] p-5 sm:p-6 bg-gradient-to-br from-[#fff5e4] via-[#fffdf7] to-[#fff4e6] border border-[#f59e0b]/70 shadow-[0_8px_22px_-8px_rgba(217,119,6,0.16)] flex flex-col sm:flex-row items-center gap-4 sm:gap-6">
        <div className="w-24 h-24 sm:w-28 sm:h-28 shrink-0 flex items-center justify-center">
          <Mascot
            variant="wave"
            alt="Ayo Ikut Berkontribusi"
            className="w-full h-full drop-shadow-sm"
          />
        </div>
        <div className="flex-1 text-center sm:text-left">
          <span className="inline-block px-4 py-1.5 rounded-full bg-[#d9530f] text-white text-xs font-bold shadow-sm">
            Ayo Ikut Berkontribusi!
          </span>
          <p className="mt-2.5 text-[14px] sm:text-[15px] text-slate-800 leading-relaxed max-w-xl">
            Gabung kepanitiaan event OSIS dan kumpulkan pengalaman organisasi terbaik.
          </p>
          <button
            onClick={() => onNavigate('event')}
            className="mt-4 inline-flex items-center justify-center px-5 py-2.5 rounded-full bg-[#d9530f] hover:bg-[#c2410c] text-white text-sm font-semibold shadow-sm transition-colors"
          >
            Lihat Event &amp; Gabung Panitia
          </button>
        </div>
      </section>

      {/* Dedicated Section: Suara & Aspirasi Siswa (Separated from Sorotan, with Likes & Live Comments) */}
      <section className="rounded-[26px] p-4 sm:p-6 bg-gradient-to-br from-[#f5f3ff] via-[#faf8ff] to-[#eef2ff] border border-violet-200/80 flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-[#6d28d9] text-white flex items-center justify-center shrink-0 shadow-sm">
              <MessageSquare className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-[20px] font-extrabold text-slate-900 tracking-tight">
                  Suara &amp; Aspirasi Siswa
                </h2>
                {unseenAspirationCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-extrabold tabular-nums">
                    +{unseenAspirationCount} Baru
                  </span>
                )}
              </div>
              <p className="text-xs sm:text-[13px] text-slate-600 mt-0.5">
                Baca aspirasi, beri dukungan, dan ikut berdiskusi bersama pengguna &amp; Admin
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <button
              type="button"
              onClick={() => onOpenModal('tulis-aspirasi')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#6d28d9] hover:bg-[#5b21b6] text-white text-xs font-bold shadow-xs transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tulis Aspirasi</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('info', 'aspirasi')}
              className="px-4 py-2 rounded-full bg-white hover:bg-violet-50 border border-violet-200 text-[#6d28d9] text-xs font-bold transition-colors"
            >
              Lihat Semua ({aspirations.length})
            </button>
          </div>
        </div>

        {latestAspirations.length === 0 ? (
          <div className="rounded-2xl bg-white/90 border border-violet-100 p-6 text-center flex flex-col items-center gap-2">
            <Mascot variant="confused" alt="Belum ada aspirasi" className="w-20 h-20" />
            <p className="text-sm font-bold text-slate-800">Belum ada aspirasi siswa</p>
            <p className="text-xs text-slate-500 max-w-sm">
              Sampaikan ide, kritik membangun, atau masukan secara terbuka maupun anonim.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {latestAspirations.map((asp) => (
              <AspirationCard
                key={asp.id}
                aspiration={asp}
                currentAccountKey={currentAccountKey}
                isAdminView={isAdmin}
                canComment={isSignedIn}
                onToggleLike={onLikeAspiration}
                onAddComment={onAddAspirationComment}
                onDeleteComment={onDeleteAspirationComment}
                onRequireAuth={() => onOpenModal('auth')}
              />
            ))}
          </div>
        )}
      </section>

      {/* Kata-Kata Semangat Anggota */}
      <section className="flex flex-col gap-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-base sm:text-[19px] font-bold text-slate-900 tracking-tight">
              Kata-Kata Semangat Anggota
            </h2>
              <p className="text-[13px] text-slate-500">
                Kutipan inspiratif pilihan yang disetujui Admin
              </p>
            </div>
            {isAdmin && (
              <button
                onClick={() => onOpenModal('tulis-kata')}
                className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-[#e8f0fe] text-[#1d4ed8] text-xs font-semibold hover:bg-[#d8e6fd] transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tulis Kata</span>
              </button>
            )}
          </div>

          {quotes.length === 0 ? (
            <div className="rounded-[22px] p-5 bg-gradient-to-r from-[#f8fbfd] to-[#eefaf5] border border-emerald-100 flex items-center gap-4">
              <Mascot
                variant="confused"
                alt="Belum ada kutipan"
                className="w-16 h-16 shrink-0"
              />
              <div>
                <p className="text-sm font-bold text-slate-900">Belum ada kutipan anggota</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Kutipan yang telah disetujui Admin akan tampil di sini.
                </p>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {quotes.slice(0, 5).map((q) => (
                <div
                  key={q.id}
                  className="rounded-[22px] p-4 sm:p-5 bg-gradient-to-r from-[#f8fbfd] to-[#eefaf5] border border-emerald-100 flex items-center gap-3.5 shadow-sm"
                >
                  <AvatarCircle
                    src={q.authorPhoto}
                    name={q.authorName}
                    className="w-12 h-12 border-2 border-white shadow-sm"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#1d4ed8]">
                      <Quote className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      <span className="truncate">
                        {q.authorName} • {q.authorRole || '-'}
                      </span>
                    </div>
                    <p className="mt-1 text-[14px] italic text-slate-800 leading-snug">
                      &ldquo;{q.text}&rdquo;
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {isAdmin && pendingQuotes.length > 0 && (
            <div className="mt-2 rounded-2xl border border-amber-200 bg-amber-50/70 p-3.5 flex flex-col gap-2.5">
              <p className="text-xs font-bold text-amber-800">
                Menunggu ACC Admin ({pendingQuotes.length})
              </p>
              {pendingQuotes.map((pq) => (
                <div
                  key={pq.id}
                  className="bg-white rounded-xl p-3 flex items-center justify-between gap-2 border border-amber-100"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-slate-900 truncate">{pq.authorName}</p>
                    <p className="text-xs italic text-slate-600 line-clamp-2">&ldquo;{pq.text}&rdquo;</p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => onApproveQuote(pq.id)}
                      aria-label="ACC kutipan"
                      className="p-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setConfirmDeleteQuote(pq)}
                      aria-label="Hapus kutipan"
                      className="p-2 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

      <ConfirmDialog
        open={Boolean(confirmDeleteQuote)}
        title="Hapus Kutipan?"
        description={
          confirmDeleteQuote ? (
            <>
              Yakin menghapus kutipan dari <b>{confirmDeleteQuote.authorName}</b>?
            </>
          ) : null
        }
        onCancel={() => setConfirmDeleteQuote(null)}
        onConfirm={() => {
          if (confirmDeleteQuote) onDeleteQuote(confirmDeleteQuote.id);
          setConfirmDeleteQuote(null);
        }}
      />
    </div>
  );
};

const QuickMenuCard: React.FC<{
  title: string;
  subtitle: string;
  iconBg: string;
  icon: React.ReactNode;
  badgeCount?: number;
  onClick: () => void;
}> = ({ title, subtitle, iconBg, icon, badgeCount = 0, onClick }) => (
  <button
    onClick={onClick}
    className="relative aksara-card-sm p-2.5 sm:p-4 text-left flex flex-col gap-2 sm:gap-3 hover:-translate-y-0.5 hover:shadow-md transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 min-w-0 overflow-visible"
  >
    {badgeCount > 0 && (
      <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1.5 rounded-full bg-rose-600 text-white text-[10px] font-extrabold flex items-center justify-center shadow-md ring-2 ring-white tabular-nums z-10">
        {badgeCount > 99 ? '99+' : badgeCount}
      </span>
    )}
    <div className={`w-9 h-9 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl ${iconBg} flex items-center justify-center shrink-0`}>
      {icon}
    </div>
    <div className="min-w-0 w-full">
      <p className="text-[11px] sm:text-[14px] font-bold text-slate-900 truncate leading-tight">
        {title}
      </p>
      <p className="text-[9.5px] sm:text-xs text-slate-500 truncate mt-0.5">{subtitle}</p>
    </div>
  </button>
);
