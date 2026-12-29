import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  LayoutGrid,
  Calendar,
  Megaphone,
  Wallet,
  Users,
  ArrowLeft,
  Plus,
  Pencil,
  Trash2,
  QrCode,
  MapPin,
  Briefcase,
  Image as ImageIcon,
  GitBranch,
  Sun,
  KeyRound,
  BellRing,
  ArrowRight,
  DownloadCloud,
  Link2,
  CalendarDays,
  ClipboardCheck,
  ShieldCheck,
  Lock,
  Check,
  Eye,
  EyeOff,
  ExternalLink,
  Upload,
  LogOut,
  FileDown,
  Search,
  X,
  RefreshCw,
  GraduationCap,
  CalendarClock,
} from 'lucide-react';
import { AksaraLogo, AksaraWordmark } from './AksaraLogo';
import { AuthGatePage } from './AuthGatePage';
import { AvatarCircle } from './AvatarCircle';
import { Mascot } from './Mascot';
import { ConfirmDialog } from './ConfirmDialog';
import { AspirationCard } from './AspirationCard';
import { ProkerView } from './ProkerView';
import { PiketProkerView } from './PiketProkerView';
import { KalenderView } from './KalenderView';
import { EventQrScannerModalV1 } from './EventQrScannerModalV1';
import {
  FloatingLinkIconGlyph,
  LINK_COLOR_MAP,
} from './FloatingQuickLinks';
import { formatDateID, formatRupiah, normalizeSafeUrl, toImageSrc } from '../utils/format';
import type { UserPermissions } from '../hooks/useAksaraStore';
import type {
  AksaraAnnouncement,
  AksaraAspiration,
  AksaraAttendance,
  AksaraBanner,
  AksaraCalendarSchedule,
  AksaraDivision,
  AksaraEvent,
  AksaraFloatingLink,
  AksaraKasTransaction,
  AksaraLoginPopup,
  AksaraPiketAttendance,
  AksaraPiketHoliday,
  AksaraPiketSchedule,
  AksaraProgram,
  AksaraQuote,
  AksaraSettings,
  FloatingLinkColor,
  FloatingLinkIcon,
  FloatingLinkPlacement,
  MemberProfile,
  PiketFrequency,
} from '../types/aksara';

type AdminMainTab = 'beranda' | 'event' | 'info' | 'kas' | 'anggota' | 'profil';
type AdminSubPage =
  | null
  | 'banners'
  | 'proker'
  | 'struktur'
  | 'ayat'
  | 'akses'
  | 'update'
  | 'links'
  | 'kalender'
  | 'absen'
  | 'piket';

interface AdminConsoleV1Props {
  isAuthenticated: boolean;
  isFirebaseAuthVerified: boolean;
  permissions: UserPermissions;
  profile: MemberProfile | null;
  adminRegistrationCode: string;
  settings: AksaraSettings;
  members: MemberProfile[];
  divisions: AksaraDivision[];
  banners: AksaraBanner[];
  events: AksaraEvent[];
  calendarSchedules: AksaraCalendarSchedule[];
  announcements: AksaraAnnouncement[];
  aspirations: AksaraAspiration[];
  kasTransactions: AksaraKasTransaction[];
  kasStats: { masuk: number; keluar: number; saldo: number };
  programs: AksaraProgram[];
  floatingLinks: AksaraFloatingLink[];
  quotes: AksaraQuote[];
  pendingQuotes: AksaraQuote[];
  attendance: AksaraAttendance[];
  loginPopup: AksaraLoginPopup | null;
  onLogin: (identifier: string, password: string) => Promise<void>;
  onResetPassword: (identifier: string) => Promise<void>;
  onLogout: () => Promise<void>;
  onGoHome: () => void;
  onOpenOrgChart: () => void;
  onCreateEvent: (payload: {
    title: string;
    description: string;
    startDate: string;
    endDate?: string;
    location: string;
    sekbid: string;
    status?: AksaraEvent['status'];
    bannerId?: string;
    bannerBase64?: string;
  }) => Promise<void>;
  onUpdateEvent: (
    id: string,
    payload: {
      title: string;
      description: string;
      startDate: string;
      endDate?: string;
      location: string;
      sekbid: string;
      status?: AksaraEvent['status'];
      bannerId?: string;
      bannerBase64?: string;
    }
  ) => Promise<void>;
  onDeleteEvent: (id: string) => Promise<void>;
  onRecordAttendanceByQr: (params: {
    eventId: string;
    eventTitle: string;
    qrRaw: string;
  }) => Promise<{ ok: boolean; message: string; memberName?: string }>;
  onCreateSchedule: (payload: {
    title: string;
    description: string;
    date: string;
    endDate?: string;
    category?: string;
    color?: AksaraCalendarSchedule['color'];
  }) => Promise<void>;
  onUpdateSchedule: (
    id: string,
    payload: {
      title: string;
      description: string;
      date: string;
      endDate?: string;
      category?: string;
      color?: AksaraCalendarSchedule['color'];
    }
  ) => Promise<void>;
  onDeleteSchedule: (id: string) => Promise<void>;
  onCreateProgram: (payload: {
    title: string;
    sekbid: string;
    pic?: string;
    description?: string;
    isKasRecurring: boolean;
    recurringDays: number[];
    targetDate?: string;
    syncToCalendar?: boolean;
    activities?: Array<{ title: string; date?: string }>;
  }) => Promise<void>;
  onUpdateProgram: (
    id: string,
    payload: {
      title: string;
      sekbid: string;
      pic?: string;
      description?: string;
      isKasRecurring: boolean;
      recurringDays: number[];
      targetDate?: string;
      syncToCalendar?: boolean;
    }
  ) => Promise<void>;
  onDeleteProgram: (id: string) => Promise<void>;
  onToggleActivity: (programId: string, activityId: string) => Promise<void>;
  onAddActivity: (programId: string, title: string, date?: string) => Promise<void>;
  onRemoveActivity: (programId: string, activityId: string) => Promise<void>;
  onCreateFloatingLink: (payload: {
    title: string;
    url: string;
    color: FloatingLinkColor;
    icon: FloatingLinkIcon;
    placement: FloatingLinkPlacement;
    active?: boolean;
  }) => Promise<void>;
  onUpdateFloatingLink: (
    id: string,
    payload: Partial<{
      title: string;
      url: string;
      color: FloatingLinkColor;
      icon: FloatingLinkIcon;
      placement: FloatingLinkPlacement;
      active: boolean;
    }>
  ) => Promise<void>;
  onDeleteFloatingLink: (id: string) => Promise<void>;
  onCreateBanner: (payload: {
    title: string;
    subtitle?: string;
    tagLabel?: string;
    imageFile?: File | null;
    colorIndex?: number;
  }) => Promise<void>;
  onUpdateBanner: (
    id: string,
    payload: { title: string; subtitle?: string; tagLabel?: string; imageFile?: File | null }
  ) => Promise<void>;
  onDeleteBanner: (id: string) => Promise<void>;
  onSaveOrgConfig: (payload: {
    pembinaName: string;
    pembinaTitle: string;
    period?: string;
  }) => Promise<void>;
  onCreateDivision: (payload: { name: string; description?: string }) => Promise<void>;
  onUpdateDivision: (id: string, payload: { name: string; description?: string }) => Promise<void>;
  onDeleteDivision: (id: string) => Promise<void>;
  onUpdateMemberRoleAndPosition: (
    uid: string,
    payload: { jabatan: string; role: string; sekbid: string; statusAktif: string }
  ) => Promise<void>;
  onRegenerateRegCode: () => Promise<void>;
  onSaveLoginPopup: (payload: {
    enabled: boolean;
    type: AksaraLoginPopup['type'];
    badgeLabel: string;
    title: string;
    highlightDate?: string;
    description: string;
    bannerId?: string;
    bannerFile?: File | null;
    existingBannerBase64?: string;
    actionTarget: AksaraLoginPopup['actionTarget'];
    actionLabel: string;
  }) => Promise<void>;
  onPublishAppUpdate: (payload: {
    title: string;
    message: string;
    targetVersionName: string;
    apkUrl?: string;
  }) => Promise<void>;
  onCreateAnnouncement: (payload: {
    title: string;
    content: string;
    category: string;
    isPinned?: boolean;
  }) => Promise<void>;
  onDeleteAnnouncement: (id: string) => Promise<void>;
  onAddKas: (payload: {
    title: string;
    type: 'masuk' | 'keluar';
    amount: number;
    category: string;
    notes?: string;
  }) => Promise<void>;
  onDeleteKas: (id: string) => Promise<void>;
  onApproveQuote: (id: string) => Promise<void>;
  onDeleteQuote: (id: string) => Promise<void>;
  onDeleteAttendance: (id: string) => Promise<void>;
  onClearAllAttendance: () => Promise<void>;
  piketSchedules: AksaraPiketSchedule[];
  piketAttendance: AksaraPiketAttendance[];
  piketHolidays: AksaraPiketHoliday[];
  onCreatePiketSchedule: (payload: {
    programId: string;
    programTitle: string;
    sekbid: string;
    frequency: PiketFrequency;
    slotKey: string;
    slotLabel: string;
    memberUids: string[];
    notes?: string;
  }) => Promise<void>;
  onUpdatePiketSchedule: (
    id: string,
    payload: {
      programId: string;
      programTitle: string;
      sekbid: string;
      frequency: PiketFrequency;
      slotKey: string;
      slotLabel: string;
      memberUids: string[];
      notes?: string;
    }
  ) => Promise<void>;
  onDeletePiketSchedule: (id: string) => Promise<void>;
  onScanPiketQr: (params: {
    scheduleId: string;
    qrRaw: string;
  }) => Promise<{ ok: boolean; message: string; memberName?: string }>;
  onDeletePiketAttendance: (id: string) => Promise<void>;
  onAddPiketHoliday: (payload: { date: string; label: string }) => Promise<void>;
  onDeletePiketHoliday: (id: string) => Promise<void>;
  currentAccountKey?: string;
  onLikeAspiration: (id: string) => Promise<void>;
  onAddAspirationComment: (aspirationId: string, message: string) => Promise<void>;
  onDeleteAspirationComment: (aspirationId: string, commentId: string) => Promise<void>;
}

const COLOR_OPTIONS: FloatingLinkColor[] = ['blue', 'emerald', 'violet', 'amber', 'rose', 'teal'];
const ICON_OPTIONS: Array<{ id: FloatingLinkIcon; label: string }> = [
  { id: 'link', label: 'Tautan' },
  { id: 'globe', label: 'Web' },
  { id: 'sparkles', label: 'Sorotan' },
  { id: 'megaphone', label: 'Info' },
  { id: 'calendar', label: 'Kalender' },
  { id: 'wallet', label: 'Kas' },
];

const WELCOME_SHOWN_KEY = 'aksara_admin_welcome_seen_v1';

/**
 * Unified Admin Console (v1) for /adminlog
 * - Strictly requires Firebase Authentication (`isFirebaseAuthVerified`) + Admin/authorized role.
 * - Single-page shell with floating 5-tab bar (Beranda, Event, Info, Kas, Anggota) & Profil (with ONLY Logout button).
 */
export const AdminConsoleV1: React.FC<AdminConsoleV1Props> = (props) => {
  const {
    isAuthenticated,
    isFirebaseAuthVerified,
    permissions,
    profile,
    adminRegistrationCode,
    settings,
    members,
    divisions,
    banners,
    events,
    calendarSchedules,
    announcements,
    aspirations,
    kasTransactions,
    kasStats,
    programs,
    floatingLinks,
    quotes,
    pendingQuotes,
    attendance,
    loginPopup,
    onLogin,
    onResetPassword,
    onLogout,
    onGoHome,
    onOpenOrgChart,
  } = props;

  const [mainTab, setMainTab] = useState<AdminMainTab>('beranda');
  const [subPage, setSubPage] = useState<AdminSubPage>(null);
  const [showWelcomePopup, setShowWelcomePopup] = useState(false);
  const [confirmDeleteAbsen, setConfirmDeleteAbsen] = useState<
    | { mode: 'one'; item: AksaraAttendance }
    | { mode: 'all' }
    | null
  >(null);
  const [deletingAbsen, setDeletingAbsen] = useState(false);
  const [confirmPopup, setConfirmPopup] = useState<{
    title: string;
    description: React.ReactNode;
    variant?: 'danger' | 'logout';
    onConfirm: () => Promise<void> | void;
  } | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  // Event modals & QR Scanner
  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<AksaraEvent | null>(null);
  const [evTitle, setEvTitle] = useState('');
  const [evSekbid, setEvSekbid] = useState('OSIS');
  const [evLocation, setEvLocation] = useState('');
  const [evStart, setEvStart] = useState('');
  const [evEnd, setEvEnd] = useState('');
  const [evStatus, setEvStatus] = useState<AksaraEvent['status']>('akan_datang');
  const [evDesc, setEvDesc] = useState('');
  const [evBannerId, setEvBannerId] = useState('');
  const [evBannerPreview, setEvBannerPreview] = useState('');
  const [evBannerBase64, setEvBannerBase64] = useState('');
  const [qrEvent, setQrEvent] = useState<AksaraEvent | null>(null);

  // Info modal
  const [infoModalOpen, setInfoModalOpen] = useState(false);
  const [infoTitle, setInfoTitle] = useState('');
  const [infoContent, setInfoContent] = useState('');
  const [infoCat, setInfoCat] = useState('Pengumuman');
  const [infoPinned, setInfoPinned] = useState(false);

  // Kas modal
  const [kasModalOpen, setKasModalOpen] = useState(false);
  const [kasTitle, setKasTitle] = useState('');
  const [kasType, setKasType] = useState<'masuk' | 'keluar'>('masuk');
  const [kasAmount, setKasAmount] = useState('');
  const [kasCat, setKasCat] = useState('Operasional');
  const [kasNotes, setKasNotes] = useState('');

  // Popup Masuk User modal
  const [popupModalOpen, setPopupModalOpen] = useState(false);
  const [popupEnabled, setPopupEnabled] = useState(false);
  const [popupType, setPopupType] = useState<AksaraLoginPopup['type']>('event');
  const [popupBadge, setPopupBadge] = useState('EVENT SPESIAL');
  const [popupTitle, setPopupTitle] = useState('');
  const [popupHighlight, setPopupHighlight] = useState('');
  const [popupDesc, setPopupDesc] = useState('');
  const [popupBannerId, setPopupBannerId] = useState('');
  const [popupBannerFile, setPopupBannerFile] = useState<File | null>(null);
  const [popupTarget, setPopupTarget] = useState<AksaraLoginPopup['actionTarget']>('event');
  const [popupActionLabel, setPopupActionLabel] = useState('Lihat Event');
  const popupFileRef = useRef<HTMLInputElement>(null);

  // Banner Slide state
  const [bannerModalOpen, setBannerModalOpen] = useState(false);
  const [editingBanner, setEditingBanner] = useState<AksaraBanner | null>(null);
  const [bnrTitle, setBnrTitle] = useState('');
  const [bnrSubtitle, setBnrSubtitle] = useState('');
  const [bnrTag, setBnrTag] = useState('KABINET AKSARA');
  const [bnrFile, setBnrFile] = useState<File | null>(null);
  const bnrFileRef = useRef<HTMLInputElement>(null);

  // Struktur & Pembina state
  const [pembinaName, setPembinaName] = useState(settings.orgConfig?.pembinaName || '');
  const [pembinaTitle, setPembinaTitle] = useState(settings.orgConfig?.pembinaTitle || 'Pembina OSIS');
  const [cabinetPeriod, setCabinetPeriod] = useState('2026 / 2027');
  const [divFormOpen, setDivFormOpen] = useState(false);
  const [editingDiv, setEditingDiv] = useState<AksaraDivision | null>(null);
  const [divName, setDivName] = useState('');
  const [divDesc, setDivDesc] = useState('');

  // Member position modal
  const [memberSearch, setMemberSearch] = useState('');
  const [editingMember, setEditingMember] = useState<MemberProfile | null>(null);
  const [mbrJabatan, setMbrJabatan] = useState('');
  const [mbrRole, setMbrRole] = useState('ANGGOTA');
  const [mbrSekbid, setMbrSekbid] = useState('');
  const [mbrStatus, setMbrStatus] = useState('AKTIF');

  // Floating Links state
  const [editingLink, setEditingLink] = useState<AksaraFloatingLink | null>(null);
  const [linkTitle, setLinkTitle] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [linkColor, setLinkColor] = useState<FloatingLinkColor>('blue');
  const [linkIcon, setLinkIcon] = useState<FloatingLinkIcon>('link');
  const [linkPlacement, setLinkPlacement] = useState<FloatingLinkPlacement>('floating');
  const [linkActive, setLinkActive] = useState(true);
  const [linkErr, setLinkErr] = useState<string | null>(null);

  // Update Aplikasi state
  const [updTitle, setUpdTitle] = useState(settings.appUpdate?.title || '');
  const [updVersion, setUpdVersion] = useState(
    settings.appUpdate?.targetVersionName || settings.appUpdate?.version || '1.0'
  );
  const [updMessage, setUpdMessage] = useState(settings.appUpdate?.message || '');
  const [updUrl, setUpdUrl] = useState(settings.appUpdate?.apkUrl || '');

  useEffect(() => {
    setPembinaName(settings.orgConfig?.pembinaName || '');
    setPembinaTitle(settings.orgConfig?.pembinaTitle || 'Pembina OSIS');
  }, [settings.orgConfig?.pembinaName, settings.orgConfig?.pembinaTitle]);

  useEffect(() => {
    if (loginPopup) {
      setPopupEnabled(loginPopup.enabled);
      setPopupType(loginPopup.type);
      setPopupBadge(loginPopup.badgeLabel || 'EVENT SPESIAL');
      setPopupTitle(loginPopup.title || '');
      setPopupHighlight(loginPopup.highlightDate || '');
      setPopupDesc(loginPopup.description || '');
      setPopupBannerId(loginPopup.bannerId || '');
      setPopupTarget(loginPopup.actionTarget || 'event');
      setPopupActionLabel(loginPopup.actionLabel || 'Lihat Event');
    }
  }, [loginPopup]);

  const hasStrictAdminAccess =
    isAuthenticated &&
    isFirebaseAuthVerified &&
    (permissions.isAdmin || permissions.canManageEvents || permissions.canModerateQuotes);

  useEffect(() => {
    if (!hasStrictAdminAccess) return;
    try {
      if (!sessionStorage.getItem(WELCOME_SHOWN_KEY)) {
        setShowWelcomePopup(true);
        sessionStorage.setItem(WELCOME_SHOWN_KEY, '1');
      }
    } catch {
      setShowWelcomePopup(true);
    }
  }, [hasStrictAdminAccess]);

  // Derived charts & stats
  const eventStats = useMemo(() => {
    const upcoming = events.filter((e) => e.status === 'akan_datang').length;
    const ongoing = events.filter((e) => e.status === 'berlangsung').length;
    const done = events.filter((e) => e.status === 'selesai').length;
    const total = events.length;
    return { upcoming, ongoing, done, total };
  }, [events]);

  const prokerChart = useMemo(() => {
    const groups = new Map<string, number[]>();
    for (const p of programs) {
      const label = p.sekbid.split('•')[0].trim() || 'OSIS';
      const arr = groups.get(label) || [];
      arr.push(p.progress);
      groups.set(label, arr);
    }
    const items = Array.from(groups.entries()).map(([label, list]) => ({
      label,
      avg: Math.round(list.reduce((a, b) => a + b, 0) / list.length),
    }));
    const overall = programs.length
      ? Math.round(programs.reduce((s, p) => s + p.progress, 0) / programs.length)
      : 0;
    return { items, overall };
  }, [programs]);

  const roleHolders = useMemo(() => {
    const ketua = members.filter((m) => m.accessLevel.includes('KETUA'));
    const sekretaris = members.filter((m) => m.accessLevel.includes('SEKRETARIS'));
    const bendahara = members.filter((m) => m.accessLevel.includes('BENDAHARA'));
    return {
      ketua: ketua.map((m) => m.name).join(', ') || 'Belum dipilih',
      sekretaris: sekretaris.map((m) => m.name).join(', ') || 'Belum dipilih',
      bendahara: bendahara.map((m) => m.name).join(', ') || 'Belum dipilih',
    };
  }, [members]);

  const existingEventIds = useMemo(() => new Set(events.map((e) => e.id)), [events]);
  const existingEventTitles = useMemo(
    () => new Set(events.map((e) => e.title.trim().toLowerCase())),
    [events]
  );

  // Strict Auth Gate: ONLY authenticated Firebase Auth Admin / authorized accounts may enter /adminlog
  if (!isAuthenticated || !isFirebaseAuthVerified) {
    return (
      <AuthGatePage
        adminMode={true}
        onLogin={onLogin}
        onResetPassword={onResetPassword}
        onBackHome={onGoHome}
      />
    );
  }

  if (!hasStrictAdminAccess) {
    return (
      <div className="min-h-screen bg-[#f4f8fc] flex items-center justify-center p-4">
        <div className="max-w-md w-full aksara-card p-6 sm:p-8 flex flex-col items-center text-center">
          <Mascot variant="confused" alt="Akses Ditolak" className="w-28 h-28" />
          <div className="mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-50 text-rose-700 text-xs font-bold">
            <Lock className="w-3.5 h-3.5" />
            <span>Akses Ditolak</span>
          </div>
          <h1 className="mt-3 text-lg font-extrabold text-slate-900">
            Halaman Khusus Admin OSIS
          </h1>
          <p className="mt-1.5 text-xs sm:text-sm text-slate-600 leading-relaxed">
            Akun <b>{profile?.name}</b> tidak memiliki hak akses Admin Panel. Silakan masuk menggunakan akun Admin yang sah.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={onGoHome}
              className="px-4 py-2 rounded-full bg-[#1d4ed8] text-white text-xs font-semibold"
            >
              Ke Beranda Utama
            </button>
            <button
              type="button"
              onClick={() =>
                setConfirmPopup({
                  title: 'Keluar & Ganti Akun?',
                  description: 'Apakah Anda yakin ingin keluar dari akun saat ini?',
                  variant: 'logout',
                  onConfirm: () => onLogout(),
                })
              }
              className="px-4 py-2 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold"
            >
              Ganti Akun
            </button>
          </div>
        </div>
        <ConfirmDialog
          open={Boolean(confirmPopup)}
          title={confirmPopup?.title || ''}
          description={confirmPopup?.description || null}
          variant={confirmPopup?.variant || 'logout'}
          loading={confirmBusy}
          onCancel={() => {
            if (!confirmBusy) setConfirmPopup(null);
          }}
          onConfirm={async () => {
            if (!confirmPopup) return;
            setConfirmBusy(true);
            try {
              await confirmPopup.onConfirm();
              setConfirmPopup(null);
            } finally {
              setConfirmBusy(false);
            }
          }}
        />
      </div>
    );
  }

  const goMain = (tab: AdminMainTab) => {
    setSubPage(null);
    setMainTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openEventForm = (ev?: AksaraEvent) => {
    if (ev) {
      setEditingEvent(ev);
      setEvTitle(ev.title);
      setEvSekbid(ev.sekbid || 'OSIS');
      setEvLocation(ev.location || '');
      setEvStart(ev.startDate ? ev.startDate.slice(0, 10) : '');
      setEvEnd(ev.endDate ? ev.endDate.slice(0, 10) : '');
      setEvStatus(ev.status);
      setEvDesc(ev.description || '');
      setEvBannerId(ev.bannerId || '');
      setEvBannerPreview(ev.bannerUrl || '');
      setEvBannerBase64('');
    } else {
      setEditingEvent(null);
      setEvTitle('');
      setEvSekbid('OSIS');
      setEvLocation('');
      const todayIso = new Date().toISOString().slice(0, 10);
      setEvStart(todayIso);
      setEvEnd(todayIso);
      setEvStatus('akan_datang');
      setEvDesc('');
      setEvBannerId('');
      setEvBannerPreview('');
      setEvBannerBase64('');
    }
    setEventModalOpen(true);
  };

  const handleEventBannerFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, 900 / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const url = canvas.toDataURL('image/jpeg', 0.78);
        setEvBannerPreview(url);
        setEvBannerBase64(url.split(',')[1] || '');
        setEvBannerId('');
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  };

  const handleSaveEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!evTitle.trim() || !evStart) return;
    const chosenBanner = evBannerId ? banners.find((b) => b.id === evBannerId) : null;
    const base64FromChosen = chosenBanner?.imageUrl?.includes(',')
      ? chosenBanner.imageUrl.split(',')[1]
      : '';
    const payload = {
      title: evTitle,
      description: evDesc,
      startDate: evStart,
      endDate: evEnd || evStart,
      location: evLocation || 'Sekolah',
      sekbid: evSekbid || 'OSIS',
      status: evStatus,
      bannerId: evBannerId || undefined,
      bannerBase64: evBannerBase64 || base64FromChosen || undefined,
    };
    if (editingEvent) {
      await props.onUpdateEvent(editingEvent.id, payload);
    } else {
      await props.onCreateEvent(payload);
    }
    setEventModalOpen(false);
  };

  const handlePrintKasPdf = () => {
    window.print();
  };

  const handleSaveLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setLinkErr(null);
    if (!linkTitle.trim()) {
      setLinkErr('Judul tombol wajib diisi.');
      return;
    }
    const safe = normalizeSafeUrl(linkUrl);
    if (!safe) {
      setLinkErr('URL harus diawali http:// atau https://');
      return;
    }
    if (editingLink) {
      await props.onUpdateFloatingLink(editingLink.id, {
        title: linkTitle,
        url: safe,
        color: linkColor,
        icon: linkIcon,
        placement: linkPlacement,
        active: linkActive,
      });
    } else {
      await props.onCreateFloatingLink({
        title: linkTitle,
        url: safe,
        color: linkColor,
        icon: linkIcon,
        placement: linkPlacement,
        active: linkActive,
      });
    }
    setEditingLink(null);
    setLinkTitle('');
    setLinkUrl('');
  };

  const donutStyle = (() => {
    if (eventStats.total === 0) return { background: '#e2e8f0' };
    const pUp = (eventStats.upcoming / eventStats.total) * 100;
    const pOn = (eventStats.ongoing / eventStats.total) * 100;
    return {
      background: `conic-gradient(#1d4ed8 0% ${pUp}%, #ea580c ${pUp}% ${pUp + pOn}%, #057a55 ${pUp + pOn}% 100%)`,
    };
  })();

  const subHeader = (title: string, subtitle: string, gradient: string) => (
    <div className={`-mx-4 -mt-4 sm:-mx-6 sm:-mt-6 mb-4 px-4 py-4 sm:px-6 bg-gradient-to-r ${gradient} text-white flex items-center gap-3 shadow-sm`}>
      <button
        type="button"
        onClick={() => setSubPage(null)}
        aria-label="Kembali"
        className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center shrink-0"
      >
        <ArrowLeft className="w-5 h-5" />
      </button>
      <div className="min-w-0">
        <h2 className="text-base sm:text-lg font-extrabold truncate">{title}</h2>
        <p className="text-[11px] sm:text-xs text-white/85 truncate">{subtitle}</p>
      </div>
    </div>
  );

  const navItems: Array<{
    id: Exclude<AdminMainTab, 'profil'>;
    label: string;
    icon: React.FC<{ className?: string }>;
    pillBg: string;
    iconColor: string;
    activeBg: string;
  }> = [
    { id: 'beranda', label: 'Beranda', icon: LayoutGrid, pillBg: 'bg-blue-50', iconColor: 'text-[#1d4ed8]', activeBg: 'bg-[#1d4ed8]' },
    { id: 'event', label: 'Event', icon: Calendar, pillBg: 'bg-orange-50', iconColor: 'text-[#d9530f]', activeBg: 'bg-[#d9530f]' },
    { id: 'info', label: 'Info', icon: Megaphone, pillBg: 'bg-violet-50', iconColor: 'text-[#7c3aed]', activeBg: 'bg-[#7c3aed]' },
    { id: 'kas', label: 'Kas', icon: Wallet, pillBg: 'bg-emerald-50', iconColor: 'text-[#057a55]', activeBg: 'bg-[#057a55]' },
    { id: 'anggota', label: 'Anggota', icon: Users, pillBg: 'bg-cyan-50', iconColor: 'text-[#0284c7]', activeBg: 'bg-[#0284c7]' },
  ];

  return (
    <div className="min-h-screen bg-[#f4f8fc] flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-white border-r border-slate-200/80 p-5 sticky top-0 h-screen">
        <div className="flex items-center gap-2.5 mb-6">
          <AksaraLogo size={40} />
          <div>
            <AksaraWordmark size="sm" />
            <span className="inline-block px-2 py-0.5 rounded-full bg-blue-50 text-[#1d4ed8] text-[9.5px] font-extrabold uppercase tracking-wide mt-0.5">
              ADMIN
            </span>
          </div>
        </div>
        <nav className="flex flex-col gap-1.5 flex-1">
          {navItems.map((it) => {
            const Icon = it.icon;
            const active = mainTab === it.id && !subPage;
            return (
              <button
                key={it.id}
                type="button"
                onClick={() => goMain(it.id)}
                className={`w-full px-3.5 py-2.5 rounded-2xl flex items-center gap-3 text-sm font-bold transition-all ${
                  active ? `${it.activeBg} text-white shadow-sm` : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Icon className="w-4.5 h-4.5" />
                <span>{it.label}</span>
              </button>
            );
          })}
        </nav>
        <button
          type="button"
          onClick={() => goMain('profil')}
          className="mt-4 p-2.5 rounded-2xl bg-slate-50 hover:bg-slate-100 flex items-center gap-2.5 text-left"
        >
          <AvatarCircle src={profile?.photoURL || ''} name={profile?.name || 'Admin'} className="w-9 h-9" />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-slate-900 truncate">{profile?.name}</p>
            <p className="text-[10.5px] text-slate-500 truncate">Profil &amp; Keluar</p>
          </div>
        </button>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 pb-28 lg:pb-10">
        {/* Top Header (matches screenshots: Logo + AKSARA + ADMIN pill + subtitle + Avatar) */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-100 px-4 py-3 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="lg:hidden">
              <AksaraLogo size={38} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="lg:hidden">
                  <AksaraWordmark size="sm" />
                </span>
                <span className="hidden lg:inline text-base font-extrabold text-slate-900">
                  Panel Kontrol Admin
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-[#e8f0fe] text-[#1d4ed8] text-[10px] font-extrabold uppercase shrink-0">
                  {permissions.isAdmin ? 'ADMIN' : profile?.accessLevel}
                </span>
              </div>
              <p className="text-[11px] text-[#057a55] font-medium truncate">
                {profile?.name} • {profile?.email || profile?.username}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => goMain('profil')}
            aria-label="Profil Admin"
            className="w-10 h-10 rounded-full overflow-hidden border-2 border-blue-100 shadow-xs shrink-0"
          >
            <AvatarCircle
              src={profile?.photoURL || ''}
              name={profile?.name || 'Admin'}
              className="w-full h-full"
            />
          </button>
        </header>

        <main className="w-full max-w-4xl mx-auto p-4 sm:p-6 flex-1">
          {/* ====== SUB-PAGES INSIDE /adminlog BERANDA ====== */}
          {subPage === 'banners' && (
            <div className="flex flex-col gap-4 animate-aksara-in">
              {subHeader(
                'Kelola Banner Slide',
                'Banner otomatis tampil bergantian di Beranda anggota',
                'from-[#1d4ed8] via-[#1356c4] to-[#0284c7]'
              )}

              <button
                type="button"
                onClick={() => {
                  setEditingBanner(null);
                  setBnrTitle('');
                  setBnrSubtitle('');
                  setBnrTag('KABINET AKSARA');
                  setBnrFile(null);
                  setBannerModalOpen(true);
                }}
                className="w-full h-12 rounded-full bg-[#1649c6] hover:bg-[#1e40af] text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-sm"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah Slide Banner Baru</span>
              </button>

              {banners.length === 0 ? (
                <div className="aksara-card p-8 text-center text-sm text-slate-500">
                  Belum ada slide banner. Tambahkan banner baru di atas.
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  {banners.map((b) => (
                    <div key={b.id} className="aksara-card-sm p-3.5 flex items-center gap-3.5">
                      <div className="w-16 h-16 rounded-2xl overflow-hidden bg-slate-100 shrink-0 border border-slate-200">
                        {b.imageUrl ? (
                          <img src={b.imageUrl} alt={b.title || 'Banner'} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-slate-400">
                            <ImageIcon className="w-6 h-6" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#e8f0fe] text-[#1d4ed8] text-[10px] font-extrabold uppercase">
                          {b.tag || b.badge || 'KABINET AKSARA'}
                        </span>
                        <p className="text-sm font-bold text-slate-900 truncate mt-1">
                          {b.title || 'Banner Tanpa Judul'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingBanner(b);
                          setBnrTitle(b.title || '');
                          setBnrSubtitle(b.subtitle || '');
                          setBnrTag(b.tag || 'KABINET AKSARA');
                          setBnrFile(null);
                          setBannerModalOpen(true);
                        }}
                        className="p-2 rounded-full hover:bg-blue-50 text-[#1d4ed8]"
                        aria-label="Edit banner"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmPopup({
                            title: 'Hapus Slide Banner?',
                            description: (
                              <>
                                Yakin menghapus banner <b>{b.title || 'Banner Tanpa Judul'}</b>?
                              </>
                            ),
                            variant: 'danger',
                            onConfirm: () => props.onDeleteBanner(b.id),
                          })
                        }
                        className="p-2 rounded-full hover:bg-rose-50 text-rose-600"
                        aria-label="Hapus banner"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {subPage === 'proker' && (
            <div className="flex flex-col gap-4 animate-aksara-in">
              {subHeader(
                'Kelola Program Kerja',
                'Ketuk program kerja untuk menambah & mencentang kegiatan',
                'from-[#058c73] via-[#0d6f9e] to-[#1d4ed8]'
              )}
              <ProkerView
                divisions={divisions}
                programs={programs}
                canManage={permissions.canManageEvents}
                onCreateProgram={props.onCreateProgram}
                onUpdateProgram={props.onUpdateProgram}
                onDeleteProgram={props.onDeleteProgram}
                onToggleActivity={props.onToggleActivity}
                onAddActivity={props.onAddActivity}
                onRemoveActivity={props.onRemoveActivity}
              />
            </div>
          )}

          {subPage === 'struktur' && (
            <div className="flex flex-col gap-4 animate-aksara-in">
              {subHeader(
                'Struktur, Pembina & Periode',
                'Pembina, periode kabinet, Sekbid & jabatan anggota',
                'from-[#5b4ce2] via-[#4f46e5] to-[#1d4ed8]'
              )}

              <button
                type="button"
                onClick={onOpenOrgChart}
                className="w-full h-12 rounded-full bg-[#7c3aed] hover:bg-[#6d28d9] text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-sm"
              >
                <GitBranch className="w-4 h-4" />
                <span>Lihat Bagan Garis Komando OSIS</span>
              </button>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void props.onSaveOrgConfig({
                    pembinaName,
                    pembinaTitle,
                    period: cabinetPeriod,
                  });
                }}
                className="aksara-card p-5 flex flex-col gap-3"
              >
                <div className="flex items-center gap-2 text-[#057a55] font-extrabold text-sm">
                  <GraduationCap className="w-5 h-5" />
                  <span>Pembina OSIS &amp; Periode Kabinet</span>
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-slate-500">Nama Pembina OSIS</label>
                  <input
                    type="text"
                    value={pembinaName}
                    onChange={(e) => setPembinaName(e.target.value)}
                    className="mt-1 w-full h-11 px-3.5 rounded-2xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-slate-500">Jabatan / Keterangan</label>
                  <input
                    type="text"
                    value={pembinaTitle}
                    onChange={(e) => setPembinaTitle(e.target.value)}
                    className="mt-1 w-full h-11 px-3.5 rounded-2xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-slate-500">Periode Kepengurusan OSIS</label>
                  <input
                    type="text"
                    value={cabinetPeriod}
                    onChange={(e) => setCabinetPeriod(e.target.value)}
                    className="mt-1 w-full h-11 px-3.5 rounded-2xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                  />
                </div>
                <button
                  type="submit"
                  className="h-11 rounded-full bg-[#058c73] hover:bg-[#04745f] text-white text-sm font-bold"
                >
                  Simpan Pembina &amp; Periode
                </button>
              </form>

              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900">
                    Daftar Seksi Bidang ({divisions.length})
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Sekbid SDM selalu berada di baris pertama bawah Pengurus Inti OSIS
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEditingDiv(null);
                    setDivName('');
                    setDivDesc('');
                    setDivFormOpen(true);
                  }}
                  className="px-4 py-2 rounded-full bg-[#1d4ed8] text-white text-xs font-bold inline-flex items-center gap-1 shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Sekbid</span>
                </button>
              </div>

              {divFormOpen && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!divName.trim()) return;
                    if (editingDiv) {
                      void props.onUpdateDivision(editingDiv.id, { name: divName, description: divDesc });
                    } else {
                      void props.onCreateDivision({ name: divName, description: divDesc });
                    }
                    setDivFormOpen(false);
                  }}
                  className="aksara-card-sm p-4 flex flex-col gap-2.5 border border-blue-200"
                >
                  <input
                    required
                    type="text"
                    value={divName}
                    onChange={(e) => setDivName(e.target.value)}
                    placeholder="Nama Seksi Bidang"
                    className="h-10 px-3 rounded-xl border border-slate-200 text-xs sm:text-sm"
                  />
                  <input
                    type="text"
                    value={divDesc}
                    onChange={(e) => setDivDesc(e.target.value)}
                    placeholder="Deskripsi singkat (opsional)"
                    className="h-10 px-3 rounded-xl border border-slate-200 text-xs sm:text-sm"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setDivFormOpen(false)}
                      className="px-3.5 py-1.5 rounded-full bg-slate-100 text-xs font-semibold"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      className="px-3.5 py-1.5 rounded-full bg-[#1d4ed8] text-white text-xs font-bold"
                    >
                      Simpan
                    </button>
                  </div>
                </form>
              )}

              <div className="flex flex-col gap-2.5">
                {divisions.map((d) => (
                  <div key={d.id} className="aksara-card-sm p-4 flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-slate-900 truncate">{d.name}</p>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingDiv(d);
                          setDivName(d.name);
                          setDivDesc(d.description || '');
                          setDivFormOpen(true);
                        }}
                        className="p-1.5 rounded-full hover:bg-blue-50 text-[#1d4ed8]"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmPopup({
                            title: 'Hapus Seksi Bidang?',
                            description: (
                              <>
                                Yakin menghapus seksi bidang <b>{d.name}</b>?
                              </>
                            ),
                            variant: 'danger',
                            onConfirm: () => props.onDeleteDivision(d.id),
                          })
                        }
                        className="p-1.5 rounded-full hover:bg-rose-50 text-rose-600"
                        aria-label={`Hapus ${d.name}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-2">
                <h3 className="text-sm font-extrabold text-slate-900">
                  Posisi Anggota di Bagan ({members.length})
                </h3>
                <p className="text-[11px] text-slate-500 mb-2.5">
                  Ketuk &quot;Ubah Posisi&quot; untuk atur jabatan, sekbid &amp; hak akses anggota
                </p>
                <div className="flex flex-col gap-2.5">
                  {members.map((m, i) => (
                    <div key={m.uid} className="aksara-card-sm p-3.5 flex items-center justify-between gap-2.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-7 h-7 rounded-full bg-blue-50 text-[#1d4ed8] text-xs font-extrabold flex items-center justify-center shrink-0">
                          {i + 1}
                        </span>
                        <AvatarCircle src={m.photoURL} name={m.name} className="w-10 h-10 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900 truncate">{m.name}</p>
                          <p className="text-[11px] text-[#057a55] truncate">
                            {m.role} • {m.sekbid && m.sekbid !== '-' ? m.sekbid : 'Pengurus'}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingMember(m);
                          setMbrJabatan(m.role);
                          setMbrRole(m.accessLevel);
                          setMbrSekbid(m.sekbid && m.sekbid !== '-' ? m.sekbid : '');
                          setMbrStatus(m.status || 'AKTIF');
                        }}
                        className="px-3 py-1.5 rounded-full bg-blue-50 hover:bg-blue-100 text-[#1d4ed8] text-[11px] font-bold shrink-0"
                      >
                        Ubah Posisi
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {subPage === 'ayat' && (
            <div className="flex flex-col gap-4 animate-aksara-in">
              {subHeader(
                'Ayat Harian & Kutipan',
                'Moderasi kutipan semangat anggota di Beranda',
                'from-[#d97706] via-[#ea580c] to-[#b45309]'
              )}

              <div className="flex flex-col gap-2.5">
                <h3 className="text-sm font-extrabold text-slate-900">
                  Menunggu Persetujuan ({pendingQuotes.length})
                </h3>
                {pendingQuotes.length === 0 ? (
                  <div className="aksara-card-sm p-6 text-center text-xs text-slate-500">
                    Tidak ada kutipan menunggu persetujuan.
                  </div>
                ) : (
                  pendingQuotes.map((q) => (
                    <div key={q.id} className="aksara-card-sm p-4 flex flex-col gap-2">
                      <p className="text-sm text-slate-800 italic">&ldquo;{q.text}&rdquo;</p>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-500">{q.authorName}</span>
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => void props.onApproveQuote(q.id)}
                            className="px-3 py-1 rounded-full bg-[#057a55] text-white text-xs font-bold inline-flex items-center gap-1"
                          >
                            <Check className="w-3.5 h-3.5" /> Setujui
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmPopup({
                                title: 'Hapus Kutipan?',
                                description: (
                                  <>
                                    Yakin menghapus kutipan dari <b>{q.authorName}</b>?
                                  </>
                                ),
                                variant: 'danger',
                                onConfirm: () => props.onDeleteQuote(q.id),
                              })
                            }
                            className="p-1.5 rounded-full bg-rose-50 text-rose-600"
                            aria-label="Hapus kutipan"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                )}

                <h3 className="text-sm font-extrabold text-slate-900 mt-3">
                  Sudah Tayang ({quotes.length})
                </h3>
                {quotes.map((q) => (
                  <div key={q.id} className="aksara-card-sm p-4 flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm text-slate-800 italic">&ldquo;{q.text}&rdquo;</p>
                      <p className="text-[11px] text-slate-500 mt-1">{q.authorName}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmPopup({
                          title: 'Hapus Kutipan?',
                          description: (
                            <>
                              Yakin menghapus kutipan dari <b>{q.authorName}</b>?
                            </>
                          ),
                          variant: 'danger',
                          onConfirm: () => props.onDeleteQuote(q.id),
                        })
                      }
                      className="p-1.5 rounded-full hover:bg-rose-50 text-rose-600 shrink-0"
                      aria-label="Hapus kutipan"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {subPage === 'akses' && (
            <div className="flex flex-col gap-4 animate-aksara-in">
              {subHeader(
                'Kode Daftar & Hak Akses',
                'Kode registrasi anggota baru & pengelola aplikasi',
                'from-[#058c73] via-[#047857] to-[#065f46]'
              )}

              <div className="aksara-card p-5 flex flex-col gap-3">
                <div className="flex items-center gap-2 text-[#1d4ed8] font-bold text-sm">
                  <KeyRound className="w-5 h-5" />
                  <span>Kode Pendaftaran Anggota</span>
                </div>
                <p className="text-2xl sm:text-3xl font-extrabold text-[#1d4ed8] tracking-widest tabular-nums">
                  {adminRegistrationCode || 'BELUM ADA'}
                </p>
                <button
                  type="button"
                  onClick={() => void props.onRegenerateRegCode()}
                  className="h-11 rounded-full border border-slate-200 hover:bg-slate-50 text-sm font-semibold text-slate-800 inline-flex items-center justify-center gap-2"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>Perbarui Kode Pendaftaran</span>
                </button>
              </div>

              <div className="aksara-card p-5 flex flex-col gap-3">
                <div className="flex items-center gap-2 text-[#1d4ed8] font-bold text-sm">
                  <ShieldCheck className="w-5 h-5" />
                  <span>Pemegang Hak Akses Aplikasi</span>
                </div>
                <p className="text-xs text-slate-500">
                  Hak akses menentukan siapa yang berwenang mengubah info, event, proker &amp; kas.
                </p>
                <div className="divide-y divide-slate-100 text-xs sm:text-sm">
                  <div className="py-2.5 flex justify-between gap-2">
                    <span className="text-slate-600">Ketua OSIS (Akses Penuh)</span>
                    <span className="font-bold text-slate-900 text-right">{roleHolders.ketua}</span>
                  </div>
                  <div className="py-2.5 flex justify-between gap-2">
                    <span className="text-slate-600">Sekretaris (Info &amp; Event)</span>
                    <span className="font-bold text-slate-900 text-right">{roleHolders.sekretaris}</span>
                  </div>
                  <div className="py-2.5 flex justify-between gap-2">
                    <span className="text-slate-600">Bendahara (Kas OSIS)</span>
                    <span className="font-bold text-slate-900 text-right">{roleHolders.bendahara}</span>
                  </div>
                  <div className="py-2.5 flex justify-between gap-2">
                    <span className="text-slate-600">Saldo Kas OSIS</span>
                    <span className="font-bold text-slate-900 tabular-nums">{formatRupiah(kasStats.saldo)}</span>
                  </div>
                  <div className="py-2.5 flex justify-between gap-2">
                    <span className="text-slate-600">Aspirasi Siswa</span>
                    <span className="font-bold text-slate-900 tabular-nums">{aspirations.length} Pesan</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => goMain('anggota')}
                  className="h-11 rounded-full bg-[#1d4ed8] hover:bg-[#1e40af] text-white text-sm font-bold inline-flex items-center justify-center gap-2"
                >
                  <Users className="w-4 h-4" />
                  <span>Atur Hak Akses di Menu Anggota</span>
                </button>
              </div>
            </div>
          )}

          {subPage === 'update' && (
            <div className="flex flex-col gap-4 animate-aksara-in">
              {subHeader(
                'Kirim Update Aplikasi',
                'Sebarkan pembaruan terbaru ke seluruh pengguna aktif',
                'from-[#1e40af] via-[#1d4ed8] to-[#0284c7]'
              )}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void props.onPublishAppUpdate({
                    title: updTitle || 'Pembaruan AKSARA',
                    message: updMessage,
                    targetVersionName: updVersion,
                    apkUrl: updUrl,
                  });
                }}
                className="aksara-card p-5 flex flex-col gap-3"
              >
                <input
                  required
                  type="text"
                  value={updTitle}
                  onChange={(e) => setUpdTitle(e.target.value)}
                  placeholder="Judul pembaruan"
                  className="h-11 px-3.5 rounded-2xl border border-slate-200 text-sm"
                />
                <input
                  required
                  type="text"
                  value={updVersion}
                  onChange={(e) => setUpdVersion(e.target.value)}
                  placeholder="Versi (mis. v1.2)"
                  className="h-11 px-3.5 rounded-2xl border border-slate-200 text-sm"
                />
                <textarea
                  rows={3}
                  value={updMessage}
                  onChange={(e) => setUpdMessage(e.target.value)}
                  placeholder="Catatan perubahan..."
                  className="p-3.5 rounded-2xl border border-slate-200 text-sm resize-none"
                />
                <input
                  type="url"
                  value={updUrl}
                  onChange={(e) => setUpdUrl(e.target.value)}
                  placeholder="Tautan unduhan (opsional, https://...)"
                  className="h-11 px-3.5 rounded-2xl border border-slate-200 text-sm"
                />
                <button
                  type="submit"
                  className="h-11 rounded-full bg-[#1d4ed8] text-white text-sm font-bold"
                >
                  Publikasikan Update
                </button>
              </form>
            </div>
          )}

          {subPage === 'links' && (
            <div className="flex flex-col gap-4 animate-aksara-in">
              {subHeader(
                'Ikon & Link Mengambang',
                'Ikon muncul bergantian dengan jeda tiap 5 detik & tombol di Beranda',
                'from-[#1d4ed8] via-[#4f46e5] to-[#057a55]'
              )}

              <form onSubmit={handleSaveLink} className="aksara-card p-5 flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-extrabold text-slate-900">
                    {editingLink ? 'Edit Tombol Link' : 'Tambah Tombol Link Baru'}
                  </h3>
                  <span
                    className={`inline-flex items-center gap-1.5 pl-2 pr-2.5 py-1 rounded-full text-white text-[10.5px] font-semibold ${LINK_COLOR_MAP[linkColor].bg}`}
                  >
                    <FloatingLinkIconGlyph icon={linkIcon} className="w-3 h-3" />
                    <span>{linkTitle.trim() || 'Pratinjau'}</span>
                    <ExternalLink className="w-2.5 h-2.5 opacity-80" />
                  </span>
                </div>

                {linkErr && (
                  <p className="text-xs text-rose-700 bg-rose-50 px-3 py-2 rounded-xl">{linkErr}</p>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    required
                    type="text"
                    value={linkTitle}
                    onChange={(e) => setLinkTitle(e.target.value)}
                    placeholder="Judul tombol (mis. Form Aspirasi)"
                    className="h-10 px-3 rounded-xl border border-slate-200 text-xs sm:text-sm"
                  />
                  <input
                    required
                    type="url"
                    value={linkUrl}
                    onChange={(e) => setLinkUrl(e.target.value)}
                    placeholder="https://contoh.com"
                    className="h-10 px-3 rounded-xl border border-slate-200 text-xs sm:text-sm"
                  />
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {COLOR_OPTIONS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setLinkColor(c)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold flex items-center gap-1.5 border ${
                        linkColor === c ? 'border-slate-900 bg-slate-100' : 'border-slate-200'
                      }`}
                    >
                      <span className={`w-3 h-3 rounded-full ${LINK_COLOR_MAP[c].bg}`} />
                      {LINK_COLOR_MAP[c].label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {ICON_OPTIONS.map((ic) => (
                    <button
                      key={ic.id}
                      type="button"
                      onClick={() => setLinkIcon(ic.id)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold inline-flex items-center gap-1 border ${
                        linkIcon === ic.id
                          ? 'bg-blue-50 border-[#1d4ed8] text-[#1d4ed8]'
                          : 'border-slate-200 text-slate-600'
                      }`}
                    >
                      <FloatingLinkIconGlyph icon={ic.id} className="w-3 h-3" />
                      {ic.label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex gap-1.5">
                    {(
                      [
                        ['floating', 'Mengambang'],
                        ['beranda', 'Beranda'],
                        ['both', 'Keduanya'],
                      ] as const
                    ).map(([pid, lbl]) => (
                      <button
                        key={pid}
                        type="button"
                        onClick={() => setLinkPlacement(pid)}
                        className={`px-3 py-1 rounded-full text-[11px] font-bold border ${
                          linkPlacement === pid
                            ? 'bg-emerald-50 border-[#057a55] text-[#057a55]'
                            : 'border-slate-200 text-slate-600'
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                  <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={linkActive}
                      onChange={(e) => setLinkActive(e.target.checked)}
                      className="rounded accent-[#057a55]"
                    />
                    Aktif
                  </label>
                </div>

                <button
                  type="submit"
                  className="h-11 rounded-full bg-[#1d4ed8] text-white text-sm font-bold"
                >
                  {editingLink ? 'Simpan Perubahan Link' : 'Tambahkan Link'}
                </button>
              </form>

              <div className="flex flex-col gap-2.5">
                {floatingLinks.map((l) => {
                  const s = LINK_COLOR_MAP[l.color] || LINK_COLOR_MAP.blue;
                  return (
                    <div key={l.id} className="aksara-card-sm p-3.5 flex items-center justify-between gap-2.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className={`w-9 h-9 rounded-xl ${s.bg} text-white flex items-center justify-center shrink-0`}>
                          <FloatingLinkIconGlyph icon={l.icon} className="w-4 h-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900 truncate">{l.title}</p>
                          <p className="text-[11px] text-slate-500 truncate">{l.url}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => void props.onUpdateFloatingLink(l.id, { active: !l.active })}
                          className="p-1.5 rounded-full hover:bg-slate-100 text-slate-600"
                        >
                          {l.active ? <Eye className="w-4 h-4 text-emerald-600" /> : <EyeOff className="w-4 h-4 text-slate-400" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingLink(l);
                            setLinkTitle(l.title);
                            setLinkUrl(l.url);
                            setLinkColor(l.color);
                            setLinkIcon(l.icon);
                            setLinkPlacement(l.placement);
                            setLinkActive(l.active);
                          }}
                          className="p-1.5 rounded-full hover:bg-blue-50 text-[#1d4ed8]"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmPopup({
                              title: 'Hapus Tombol Link?',
                              description: (
                                <>
                                  Yakin menghapus tautan <b>{l.title}</b>?
                                </>
                              ),
                              variant: 'danger',
                              onConfirm: () => props.onDeleteFloatingLink(l.id),
                            })
                          }
                          className="p-1.5 rounded-full hover:bg-rose-50 text-rose-600"
                          aria-label={`Hapus ${l.title}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {subPage === 'kalender' && (
            <div className="flex flex-col gap-4 animate-aksara-in">
              {subHeader(
                'Kalender OSIS',
                'Jadwal kalender tersimpan terpisah (tidak masuk ke menu Event)',
                'from-[#7c3aed] via-[#6d28d9] to-[#4f46e5]'
              )}
              <KalenderView
                events={events}
                schedules={calendarSchedules}
                programs={programs}
                canManage={permissions.canManageEvents}
                onCreateSchedule={props.onCreateSchedule}
                onUpdateSchedule={props.onUpdateSchedule}
                onDeleteSchedule={props.onDeleteSchedule}
              />
            </div>
          )}

          {subPage === 'piket' && (
            <div className="flex flex-col gap-4 animate-aksara-in">
              {subHeader(
                'Piket Program Kerja',
                'Atur jadwal piket harian, mingguan, bulanan & tahunan beserta absensi wajib scan QR',
                'from-[#057a55] via-[#0f766e] to-[#1d4ed8]'
              )}
              <PiketProkerView
                programs={programs}
                members={members}
                piketSchedules={props.piketSchedules}
                piketAttendance={props.piketAttendance}
                piketHolidays={props.piketHolidays}
                profile={profile}
                canManage={permissions.canManageEvents}
                onCreateSchedule={props.onCreatePiketSchedule}
                onUpdateSchedule={props.onUpdatePiketSchedule}
                onDeleteSchedule={props.onDeletePiketSchedule}
                onScanAttendanceQr={props.onScanPiketQr}
                onDeletePiketAttendance={props.onDeletePiketAttendance}
                onAddHoliday={props.onAddPiketHoliday}
                onDeleteHoliday={props.onDeletePiketHoliday}
              />
            </div>
          )}

          {subPage === 'absen' && (
            <div className="flex flex-col gap-4 animate-aksara-in">
              {subHeader(
                'Rekap Absensi Keseluruhan',
                'Menampilkan seluruh absensi siswa. Hapus per siswa atau semuanya dengan konfirmasi.',
                'from-[#0f172a] via-[#1e3a8a] to-[#057a55]'
              )}

              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-600 tabular-nums">
                  Total Catatan: {attendance.length}
                </span>
                {attendance.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteAbsen({ mode: 'all' })}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-xs transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Hapus Semua Rekap</span>
                  </button>
                )}
              </div>

              <div className="aksara-card overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                    <tr>
                      <th className="px-4 py-3 whitespace-nowrap">Anggota</th>
                      <th className="px-4 py-3 whitespace-nowrap">NIA</th>
                      <th className="px-4 py-3 whitespace-nowrap">Event</th>
                      <th className="px-4 py-3 whitespace-nowrap">Tanggal</th>
                      <th className="px-4 py-3 whitespace-nowrap">Status</th>
                      <th className="px-4 py-3 whitespace-nowrap text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {attendance.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                          Belum ada data absensi.
                        </td>
                      </tr>
                    ) : (
                      attendance.map((a) => {
                        const exists = a.eventId
                          ? existingEventIds.has(a.eventId)
                          : existingEventTitles.has(a.eventTitle.trim().toLowerCase());
                        return (
                          <tr key={a.id} className="hover:bg-slate-50">
                            <td className="px-4 py-3 font-semibold text-slate-900 whitespace-nowrap">{a.memberName}</td>
                            <td className="px-4 py-3 text-slate-600 tabular-nums whitespace-nowrap">{a.nia}</td>
                            <td className="px-4 py-3 text-slate-700 whitespace-nowrap">
                              {a.eventTitle}
                              {!exists && (
                                <span className="ml-1.5 px-1.5 py-0.5 rounded bg-slate-200 text-slate-600 text-[9.5px] font-bold">
                                  Arsip
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{formatDateID(a.date)}</td>
                            <td className="px-4 py-3 whitespace-nowrap">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                                  a.status === 'hadir'
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : a.status === 'tidak_hadir'
                                      ? 'bg-rose-50 text-rose-700'
                                      : 'bg-amber-50 text-amber-700'
                                }`}
                              >
                                {a.status === 'hadir'
                                  ? 'Hadir'
                                  : a.status === 'tidak_hadir'
                                    ? 'Tidak Hadir'
                                    : a.status}
                              </span>
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap text-right">
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteAbsen({ mode: 'one', item: a })}
                                aria-label={`Hapus absensi ${a.memberName}`}
                                className="p-1.5 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-600 transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ====== MAIN TAB: BERANDA ADMIN (matches Screenshots 134153 & 134156) ====== */}
          {!subPage && mainTab === 'beranda' && (
            <div className="flex flex-col gap-4 animate-aksara-in">
              {/* Welcome Card */}
              <section className="aksara-card p-4 sm:p-5 bg-gradient-to-r from-[#eef4ff] via-white to-[#eefaf6] border border-blue-100 flex items-center gap-4">
                <Mascot variant="welcome" alt="Admin AKSARA" className="w-20 h-20 sm:w-24 sm:h-24 shrink-0" />
                <div className="min-w-0">
                  <span className="inline-block px-3 py-1 rounded-full bg-[#e0ecff] text-[#1d4ed8] text-[10.5px] font-extrabold uppercase tracking-wide">
                    SELAMAT DATANG DI APLIKASI AKSARA
                  </span>
                  <p className="text-xs sm:text-sm text-slate-700 mt-2 leading-snug">
                    Halo Admin OSIS! Pantau grafik progres event, program kerja, dan kehadiran panitia langsung di Beranda Admin.
                  </p>
                </div>
              </section>

              {/* 3 Pastel Stat Cards */}
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-3xl bg-[#edf3ff] p-4 border border-blue-100">
                  <p className="text-2xl font-extrabold text-[#1d4ed8] tabular-nums">{members.length}</p>
                  <p className="text-xs font-semibold text-slate-600 mt-0.5">Anggota</p>
                </div>
                <div className="rounded-3xl bg-[#e6fbf3] p-4 border border-emerald-100">
                  <p className="text-2xl font-extrabold text-[#057a55] tabular-nums">{events.length}</p>
                  <p className="text-xs font-semibold text-slate-600 mt-0.5">Event</p>
                </div>
                <div className="rounded-3xl bg-[#fff8dc] p-4 border border-amber-100">
                  <p className="text-2xl font-extrabold text-[#b45309] tabular-nums">{announcements.length}</p>
                  <p className="text-xs font-semibold text-slate-600 mt-0.5">Info</p>
                </div>
              </div>

              {/* Grafik Progress Event (Donut) */}
              <section className="aksara-card p-5 flex flex-col gap-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-orange-50 text-[#d9530f] flex items-center justify-center shrink-0">
                      <Calendar className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                        Grafik Progress Event
                      </h3>
                      <p className="text-[11px] text-slate-500 tabular-nums">
                        {eventStats.total} total agenda terdaftar
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => goMain('event')}
                    className="px-3 py-1.5 rounded-full bg-orange-50 hover:bg-orange-100 text-[#d9530f] text-xs font-bold shrink-0"
                  >
                    Kelola Event
                  </button>
                </div>

                <div className="flex items-center gap-5">
                  <div className="relative w-28 h-28 rounded-full shrink-0 flex items-center justify-center" style={donutStyle}>
                    <div className="w-20 h-20 rounded-full bg-white flex flex-col items-center justify-center">
                      <span className="text-xl font-extrabold text-slate-900 tabular-nums">{eventStats.total}</span>
                      <span className="text-[10.5px] text-slate-500">Event</span>
                    </div>
                  </div>

                  <div className="flex-1 flex flex-col gap-2.5 text-xs">
                    {[
                      ['Akan Datang', eventStats.upcoming, 'bg-[#1d4ed8]'],
                      ['Berlangsung', eventStats.ongoing, 'bg-[#ea580c]'],
                      ['Selesai', eventStats.done, 'bg-[#057a55]'],
                    ].map(([label, val, color]) => {
                      const num = val as number;
                      const pct = eventStats.total ? Math.round((num / eventStats.total) * 100) : 0;
                      return (
                        <div key={label as string}>
                          <div className="flex items-center justify-between mb-1">
                            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
                              <span className={`w-2.5 h-2.5 rounded-full ${color as string}`} />
                              {label as string}
                            </span>
                            <span className="font-bold text-[#1d4ed8] tabular-nums">
                              {num} ({pct}%)
                            </span>
                          </div>
                          <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                            <div className={`h-full rounded-full ${color as string}`} style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </section>

              {/* Grafik Progress Program Kerja */}
              <section className="aksara-card p-5 flex flex-col gap-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-emerald-50 text-[#057a55] flex items-center justify-center shrink-0">
                      <Briefcase className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                        Grafik Progress Program Kerja
                      </h3>
                      <p className="text-[11px] text-slate-500 tabular-nums">
                        {programs.length} proker aktif • Rata-rata {prokerChart.overall}%
                      </p>
                    </div>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-[#e6fbf3] text-[#057a55] text-xs font-extrabold tabular-nums">
                    {prokerChart.overall}%
                  </span>
                </div>

                {prokerChart.items.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4 text-center">Belum ada data program kerja.</p>
                ) : (
                  <div className="flex items-end justify-around gap-3 pt-2 min-h-[120px]">
                    {prokerChart.items.map((it) => (
                      <div key={it.label} className="flex flex-col items-center gap-1.5 flex-1 max-w-[90px]">
                        <div className="w-10 h-24 rounded-xl bg-slate-100 overflow-hidden flex items-end">
                          <div
                            className="w-full bg-[#058c73] rounded-xl transition-all duration-300"
                            style={{ height: `${Math.max(6, it.avg)}%` }}
                          />
                        </div>
                        <span className="text-xs font-extrabold text-[#057a55] tabular-nums">{it.avg}%</span>
                        <span className="text-[10.5px] text-slate-600 text-center truncate w-full">{it.label}</span>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Grafik Kehadiran Tiap Event */}
              <section className="aksara-card p-5 flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-blue-50 text-[#1d4ed8] flex items-center justify-center shrink-0">
                      <QrCode className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                        Grafik Kehadiran Tiap Event
                      </h3>
                      <p className="text-[11px] text-slate-500">Perbandingan panitia hadir vs terdaftar</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => goMain('event')}
                    className="px-3 py-1.5 rounded-full bg-blue-50 text-[#1d4ed8] text-xs font-bold shrink-0"
                  >
                    Absensi QR
                  </button>
                </div>
                {events.length === 0 ? (
                  <p className="text-xs text-slate-500">Belum ada event untuk menampilkan statistik kehadiran.</p>
                ) : (
                  <div className="flex flex-col gap-2">
                    {events.slice(0, 4).map((ev) => {
                      const attended = attendance.filter(
                        (a) =>
                          a.status === 'hadir' &&
                          (a.eventId === ev.id || a.eventTitle.trim().toLowerCase() === ev.title.trim().toLowerCase())
                      ).length;
                      const total = Math.max(ev.committeeCount || 0, attended, 1);
                      return (
                        <div key={ev.id} className="text-xs">
                          <div className="flex justify-between font-semibold mb-1">
                            <span className="truncate text-slate-800">{ev.title}</span>
                            <span className="text-[#1d4ed8] tabular-nums shrink-0">{attended}/{total} Hadir</span>
                          </div>
                          <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[#1d4ed8]"
                              style={{ width: `${Math.min(100, Math.round((attended / total) * 100))}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* Menu Cepat Admin (matches Screenshot 134156!) */}
              <div className="pt-1">
                <h2 className="text-base sm:text-lg font-extrabold text-slate-900">Menu Cepat Admin</h2>
                <p className="text-xs text-slate-500 mb-3">Ketuk menu untuk mengelola pengaturan &amp; konten</p>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setSubPage('banners')}
                    className="aksara-card-sm p-4 flex items-center gap-3 text-left hover:border-blue-200 transition-colors"
                  >
                    <div className="w-11 h-11 rounded-full bg-blue-50 text-[#1d4ed8] flex items-center justify-center shrink-0">
                      <ImageIcon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-bold text-slate-900 truncate">Banner Slide</p>
                      <p className="text-[10.5px] text-slate-500 tabular-nums">{banners.length} slide aktif</p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSubPage('proker')}
                    className="aksara-card-sm p-4 flex items-center gap-3 text-left hover:border-emerald-200 transition-colors"
                  >
                    <div className="w-11 h-11 rounded-full bg-emerald-50 text-[#057a55] flex items-center justify-center shrink-0">
                      <Briefcase className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-bold text-slate-900 truncate">Kelola Proker</p>
                      <p className="text-[10.5px] text-slate-500 tabular-nums">{programs.length} program kerja</p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSubPage('struktur')}
                    className="aksara-card-sm p-4 flex items-center gap-3 text-left hover:border-violet-200 transition-colors"
                  >
                    <div className="w-11 h-11 rounded-full bg-violet-50 text-[#7c3aed] flex items-center justify-center shrink-0">
                      <GitBranch className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-bold text-slate-900 truncate">Struktur &amp; Sekbid</p>
                      <p className="text-[10.5px] text-slate-500 tabular-nums">{divisions.length} seksi bidang</p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSubPage('ayat')}
                    className="aksara-card-sm p-4 flex items-center gap-3 text-left hover:border-amber-200 transition-colors"
                  >
                    <div className="w-11 h-11 rounded-full bg-amber-50 text-[#b45309] flex items-center justify-center shrink-0">
                      <Sun className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-bold text-slate-900 truncate">Ayat Harian</p>
                      <p className="text-[10.5px] text-slate-500">
                        {pendingQuotes.length > 0 ? `${pendingQuotes.length} perlu ACC` : 'Beranda anggota'}
                      </p>
                    </div>
                  </button>
                </div>

                {/* Full-width Admin Action Rows */}
                <div className="mt-3 flex flex-col gap-2.5">
                  <button
                    type="button"
                    onClick={() => setSubPage('akses')}
                    className="aksara-card-sm p-4 flex items-center gap-3.5 text-left hover:border-emerald-200"
                  >
                    <div className="w-11 h-11 rounded-full bg-emerald-50 text-[#057a55] flex items-center justify-center shrink-0">
                      <KeyRound className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900">Kode Pendaftaran &amp; Hak Akses Pengurus</p>
                      <p className="text-xs text-slate-500 truncate">
                        {adminRegistrationCode ? `Kode aktif: ${adminRegistrationCode} • ` : ''}Atur Ketua, Sekretaris &amp; Bendahara
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPopupModalOpen(true)}
                    className="aksara-card-sm p-4 flex items-center gap-3.5 text-left hover:border-violet-200"
                  >
                    <div className="w-11 h-11 rounded-full bg-violet-50 text-[#7c3aed] flex items-center justify-center shrink-0">
                      <BellRing className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900">Popup Masuk User</p>
                      <p className="text-xs text-slate-500">
                        Tampilkan popup event, banner &amp; ucapan saat anggota masuk
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSubPage('links')}
                    className="aksara-card-sm p-4 flex items-center gap-3.5 text-left hover:border-blue-200"
                  >
                    <div className="w-11 h-11 rounded-full bg-blue-50 text-[#1d4ed8] flex items-center justify-center shrink-0">
                      <Link2 className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900">Ikon &amp; Link Mengambang</p>
                      <p className="text-xs text-slate-500">
                        {floatingLinks.filter((l) => l.active).length} link aktif • Muncul jeda tiap 5 detik
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSubPage('kalender')}
                    className="aksara-card-sm p-4 flex items-center gap-3.5 text-left hover:border-violet-200"
                  >
                    <div className="w-11 h-11 rounded-full bg-indigo-50 text-[#4f46e5] flex items-center justify-center shrink-0">
                      <CalendarDays className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900">Kalender OSIS</p>
                      <p className="text-xs text-slate-500">
                        {calendarSchedules.length} jadwal kalender (terpisah dari Event)
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSubPage('piket')}
                    className="aksara-card-sm p-4 flex items-center gap-3.5 text-left hover:border-emerald-200"
                  >
                    <div className="w-11 h-11 rounded-full bg-emerald-50 text-[#057a55] flex items-center justify-center shrink-0">
                      <CalendarClock className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900">Piket Program Kerja</p>
                      <p className="text-xs text-slate-500">
                        {props.piketSchedules.length} jadwal • Absensi wajib scan QR
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSubPage('absen')}
                    className="aksara-card-sm p-4 flex items-center gap-3.5 text-left hover:border-teal-200"
                  >
                    <div className="w-11 h-11 rounded-full bg-teal-50 text-[#0d9488] flex items-center justify-center shrink-0">
                      <ClipboardCheck className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900">Rekap Absensi</p>
                      <p className="text-xs text-slate-500">
                        {attendance.length} catatan kehadiran tersimpan permanen
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSubPage('update')}
                    className="aksara-card-sm p-4 flex items-center gap-3.5 text-left hover:border-blue-200"
                  >
                    <div className="w-11 h-11 rounded-full bg-sky-50 text-[#0284c7] flex items-center justify-center shrink-0">
                      <DownloadCloud className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900">Kirim Update Aplikasi</p>
                      <p className="text-xs text-slate-500">
                        Sebarkan perubahan terbaru ke seluruh pengguna aktif
                      </p>
                    </div>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ====== MAIN TAB: EVENT (matches Screenshot 134749 + Banner + QR Scan!) ====== */}
          {!subPage && mainTab === 'event' && (
            <div className="flex flex-col gap-4 animate-aksara-in">
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div>
                  <h2 className="text-base font-extrabold text-slate-900">
                    Kelola Event OSIS ({events.length})
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Tambah, edit, atau scan QR absensi panitia event
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openEventForm()}
                  className="px-4 py-2 rounded-full bg-[#d9530f] hover:bg-[#c2410c] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  <span>Tambah Event</span>
                </button>
              </div>
              {events.length === 0 ? (
                <div className="aksara-card p-10 text-center flex flex-col items-center gap-2">
                  <Mascot variant="confused" alt="Belum ada event" className="w-24 h-24" />
                  <p className="text-sm font-bold text-slate-800">Belum ada event OSIS</p>
                  <p className="text-xs text-slate-500">Ketuk tombol Tambah Event di atas untuk menambahkan event.</p>
                </div>
              ) : (
                events.map((ev) => {
                  const attended = attendance.filter(
                    (a) =>
                      a.status === 'hadir' &&
                      (a.eventId === ev.id || a.eventTitle.trim().toLowerCase() === ev.title.trim().toLowerCase())
                  ).length;
                  const membersList = ev.committeeMembers || [];
                  const totalPanitia = Math.max(ev.committeeCount || 0, membersList.length);
                  return (
                    <article key={ev.id} className="aksara-card overflow-hidden flex flex-col">
                      {ev.bannerUrl && (
                        <div className="w-full aspect-[16/7] bg-slate-100 overflow-hidden">
                          <img src={ev.bannerUrl} alt={ev.title} className="w-full h-full object-cover" />
                        </div>
                      )}
                      <div className="p-4 sm:p-5 flex flex-col gap-3">
                        <div className="flex items-start justify-between gap-2">
                          <span className="px-3 py-1 rounded-full bg-[#e8f0fe] text-[#1d4ed8] text-xs font-bold">
                            {ev.status === 'berlangsung'
                              ? 'Berlangsung'
                              : ev.status === 'selesai'
                                ? 'Selesai'
                                : 'Akan Datang'}
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEventForm(ev)}
                              className="p-2 rounded-full hover:bg-blue-50 text-[#1d4ed8]"
                              aria-label="Edit event"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmPopup({
                                  title: 'Hapus Event OSIS?',
                                  description: (
                                    <>
                                      Yakin menghapus event <b>{ev.title}</b>?
                                    </>
                                  ),
                                  variant: 'danger',
                                  onConfirm: () => props.onDeleteEvent(ev.id),
                                })
                              }
                              className="p-2 rounded-full hover:bg-rose-50 text-rose-600"
                              aria-label="Hapus event"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        <div>
                          <h3 className="text-base sm:text-lg font-bold text-slate-900">{ev.title}</h3>
                          <p className="text-xs text-slate-500 mt-1 flex items-center gap-2 flex-wrap">
                            <span>{formatDateID(ev.startDate)}</span>
                            <span>•</span>
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="w-3.5 h-3.5 text-orange-500" />
                              {ev.location}
                            </span>
                          </p>
                          <p className="text-xs text-[#1d4ed8] font-semibold mt-0.5">
                            PIC: {ev.createdBy || '-'}
                          </p>
                        </div>

                        <div className="rounded-2xl bg-[#e6fbf3] p-3 text-xs">
                          <p className="font-bold text-[#057a55]">
                            Nama Panitia ({membersList.length}):
                          </p>
                          <p className="text-slate-700 mt-0.5">
                            {membersList.length > 0
                              ? membersList.join(', ')
                              : 'Belum ada anggota yang ikut panitia.'}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => setQrEvent(ev)}
                          className="h-12 rounded-full bg-[#1649c6] hover:bg-[#1e40af] text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-sm"
                        >
                          <QrCode className="w-4.5 h-4.5" />
                          <span>
                            Absensi Panitia ({attended}/{totalPanitia} Hadir)
                          </span>
                        </button>
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          )}

          {/* ====== MAIN TAB: INFO ====== */}
          {!subPage && mainTab === 'info' && (
            <div className="flex flex-col gap-4 animate-aksara-in">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-extrabold text-slate-900">Pengumuman &amp; Aspirasi</h2>
                <button
                  type="button"
                  onClick={() => {
                    setInfoTitle('');
                    setInfoContent('');
                    setInfoCat('Pengumuman');
                    setInfoPinned(false);
                    setInfoModalOpen(true);
                  }}
                  className="px-4 py-2 rounded-full bg-[#7c3aed] text-white text-xs font-bold inline-flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Buat Info
                </button>
              </div>

              {announcements.map((a) => (
                <div key={a.id} className="aksara-card-sm p-4 flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-[10.5px] font-bold text-[#7c3aed]">{a.category}</span>
                    <h4 className="text-sm font-bold text-slate-900 mt-0.5">{a.title}</h4>
                    <p className="text-xs text-slate-600 mt-1 whitespace-pre-line">{a.content}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setConfirmPopup({
                        title: 'Hapus Pengumuman?',
                        description: (
                          <>
                            Yakin menghapus pengumuman <b>{a.title}</b>?
                          </>
                        ),
                        variant: 'danger',
                        onConfirm: () => props.onDeleteAnnouncement(a.id),
                      })
                    }
                    className="p-2 rounded-full hover:bg-rose-50 text-rose-600 shrink-0"
                    aria-label={`Hapus ${a.title}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}

              <h3 className="text-sm font-extrabold text-slate-900 mt-2">
                Aspirasi Masuk ({aspirations.length})
              </h3>
              {aspirations.length === 0 ? (
                <div className="aksara-card-sm p-5 text-xs text-slate-500 text-center">
                  Belum ada pesan aspirasi siswa.
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  {aspirations.map((asp) => (
                    <AspirationCard
                      key={asp.id}
                      aspiration={asp}
                      currentAccountKey={props.currentAccountKey || ''}
                      isAdminView={true}
                      canComment={isAuthenticated}
                      defaultShowComments={true}
                      onToggleLike={props.onLikeAspiration}
                      onAddComment={props.onAddAspirationComment}
                      onDeleteComment={props.onDeleteAspirationComment}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ====== MAIN TAB: KAS (matches Screenshot 134350!) ====== */}
          {!subPage && mainTab === 'kas' && (
            <div className="flex flex-col gap-4 animate-aksara-in">
              <section className="aksara-card p-5 flex flex-col gap-4">
                <div>
                  <p className="text-xs font-semibold text-slate-600">Saldo Kas OSIS</p>
                  <p className="text-3xl font-extrabold text-[#1d4ed8] tabular-nums mt-0.5">
                    {formatRupiah(kasStats.saldo)}
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-2xl bg-[#dcfce7] p-3.5">
                    <p className="text-xs font-semibold text-[#057a55]">Masuk</p>
                    <p className="text-base font-extrabold text-[#057a55] tabular-nums mt-0.5">
                      {formatRupiah(kasStats.masuk)}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-[#fee2e2] p-3.5">
                    <p className="text-xs font-semibold text-[#b91c1c]">Keluar</p>
                    <p className="text-base font-extrabold text-[#b91c1c] tabular-nums mt-0.5">
                      {formatRupiah(kasStats.keluar)}
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 print:hidden">
                  <button
                    type="button"
                    onClick={() => {
                      setKasTitle('');
                      setKasType('masuk');
                      setKasAmount('');
                      setKasCat('Operasional');
                      setKasNotes('');
                      setKasModalOpen(true);
                    }}
                    className="h-12 rounded-full bg-[#1d4ed8] hover:bg-[#1e40af] text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-sm"
                  >
                    <Plus className="w-4.5 h-4.5" />
                    <span>Catat Transaksi Kas</span>
                  </button>
                  <button
                    type="button"
                    onClick={handlePrintKasPdf}
                    className="h-12 rounded-full bg-[#058c73] hover:bg-[#04745f] text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-sm"
                  >
                    <FileDown className="w-4.5 h-4.5" />
                    <span>Unduh Rekap Kas (PDF)</span>
                  </button>
                </div>
              </section>

              <div className="flex flex-col gap-2.5">
                {kasTransactions.map((t) => (
                  <div key={t.id} className="aksara-card-sm p-4 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 truncate">{t.title}</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {t.category} • {t.dateLabel || formatDateID(t.date)} • {t.recordedBy || 'Admin OSIS'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0">
                      <span
                        className={`text-sm font-extrabold tabular-nums ${
                          t.type === 'masuk' ? 'text-[#057a55]' : 'text-rose-600'
                        }`}
                      >
                        {t.type === 'masuk' ? '+' : '-'} {formatRupiah(t.amount)}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmPopup({
                            title: 'Hapus Transaksi Kas?',
                            description: (
                              <>
                                Yakin menghapus transaksi <b>{t.title}</b> ({formatRupiah(t.amount)})?
                              </>
                            ),
                            variant: 'danger',
                            onConfirm: () => props.onDeleteKas(t.id),
                          })
                        }
                        className="p-2 rounded-full hover:bg-rose-50 text-rose-600 print:hidden"
                        aria-label="Hapus transaksi kas"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ====== MAIN TAB: ANGGOTA (Role & Hak Akses Manager) ====== */}
          {!subPage && mainTab === 'anggota' && (
            <div className="flex flex-col gap-3 animate-aksara-in">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={memberSearch}
                  onChange={(e) => setMemberSearch(e.target.value)}
                  placeholder="Cari nama, NIA, atau jabatan anggota..."
                  className="w-full h-11 pl-10 pr-4 rounded-2xl border border-slate-200 bg-white text-sm"
                />
              </div>

              {members
                .filter((m) => {
                  const q = memberSearch.trim().toLowerCase();
                  if (!q) return true;
                  return (
                    m.name.toLowerCase().includes(q) ||
                    m.nia.toLowerCase().includes(q) ||
                    m.role.toLowerCase().includes(q)
                  );
                })
                .map((m) => (
                  <div key={m.uid} className="aksara-card-sm p-4 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <AvatarCircle src={m.photoURL} name={m.name} className="w-11 h-11 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900 truncate">{m.name}</p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {m.role} • {m.nia}
                        </p>
                        <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-blue-50 text-[#1d4ed8] text-[10px] font-bold">
                          Akses: {m.accessLevel}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingMember(m);
                        setMbrJabatan(m.role);
                        setMbrRole(m.accessLevel);
                        setMbrSekbid(m.sekbid && m.sekbid !== '-' ? m.sekbid : '');
                        setMbrStatus(m.status || 'AKTIF');
                      }}
                      className="px-3 py-1.5 rounded-full bg-[#1d4ed8] text-white text-[11px] font-bold shrink-0"
                    >
                      Atur Akses
                    </button>
                  </div>
                ))}
            </div>
          )}

          {/* ====== PROFIL ADMIN (ONLY location of Admin Logout button!) ====== */}
          {!subPage && mainTab === 'profil' && (
            <div className="flex flex-col gap-4 animate-aksara-in max-w-lg mx-auto">
              <section className="aksara-card p-6 flex flex-col items-center text-center">
                <AvatarCircle
                  src={profile?.photoURL || ''}
                  name={profile?.name || 'Admin'}
                  className="w-24 h-24 border-4 border-blue-50 shadow-sm"
                  textClassName="text-2xl"
                />
                <h2 className="mt-3 text-lg font-extrabold text-slate-900">{profile?.name}</h2>
                <p className="text-xs text-slate-500">{profile?.email || profile?.username}</p>
                <span className="mt-2 px-3.5 py-1 rounded-full bg-[#e8f0fe] text-[#1d4ed8] text-xs font-extrabold uppercase">
                  {permissions.isAdmin ? 'Admin OSIS' : profile?.accessLevel}
                </span>

                <div className="mt-6 w-full flex flex-col gap-2.5">
                  <button
                    type="button"
                    onClick={onGoHome}
                    className="h-11 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-bold"
                  >
                    Buka Tampilan Anggota
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setConfirmPopup({
                        title: 'Keluar dari Akun Admin?',
                        description: 'Apakah Anda yakin ingin keluar dari panel kontrol Admin?',
                        variant: 'logout',
                        onConfirm: () => onLogout(),
                      })
                    }
                    className="h-11 rounded-full bg-[#dc2626] hover:bg-[#b91c1c] text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-sm"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Keluar dari Akun Admin</span>
                  </button>
                </div>
              </section>
            </div>
          )}
        </main>
      </div>

      {/* Floating 5-Tab Bottom Bar (mobile & tablet, matches reference screenshots!) */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-100 px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_-12px_rgba(15,23,42,0.12)]">
        <div className="grid grid-cols-5 gap-1">
          {navItems.map((it) => {
            const Icon = it.icon;
            const active = mainTab === it.id && !subPage;
            return (
              <button
                key={it.id}
                type="button"
                onClick={() => goMain(it.id)}
                className="flex flex-col items-center justify-center gap-1"
              >
                <div
                  className={`w-12 h-8 rounded-full flex items-center justify-center transition-all ${
                    active ? `${it.activeBg} text-white shadow-md -translate-y-0.5` : `${it.pillBg} ${it.iconColor}`
                  }`}
                >
                  <Icon className="w-4.5 h-4.5" />
                </div>
                <span className={`text-[10px] font-bold ${active ? it.iconColor : 'text-slate-500'}`}>
                  {it.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* ====== MODALS ====== */}
      {/* 1. Admin Welcome Popup (matches Screenshot 134149) */}
      {showWelcomePopup && (
        <div className="fixed inset-0 z-[80] bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-[32px] overflow-hidden bg-white shadow-2xl animate-aksara-in">
            <div className="bg-gradient-to-br from-[#4f46e5] via-[#2563eb] to-[#0d9488] pt-7 pb-5 px-6 flex flex-col items-center text-white relative overflow-hidden">
              <div className="w-28 h-28 rounded-full bg-white p-1.5 border-4 border-amber-300 shadow-xl flex items-center justify-center overflow-hidden">
                <Mascot variant="welcome" alt="Selamat Datang Admin" className="w-full h-full" />
              </div>
              <span className="mt-4 px-3.5 py-1 rounded-full bg-white/20 backdrop-blur-xs text-[11px] font-extrabold uppercase tracking-wider">
                ADMIN OSIS
              </span>
            </div>
            <div className="p-6 text-center">
              <div className="flex justify-center">
                <AksaraWordmark size="md" />
              </div>
              <h2 className="text-xl font-extrabold text-slate-900 mt-2">
                Selamat Datang, Admin OSIS!
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed">
                Anda berhasil masuk ke Panel Kontrol Admin AKSARA.
              </p>
              <button
                type="button"
                onClick={() => setShowWelcomePopup(false)}
                className="mt-5 w-full h-12 rounded-2xl bg-[#1649c6] hover:bg-[#1e40af] text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-md"
              >
                <ArrowRight className="w-4 h-4" />
                <span>Masuk Sekarang</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. Event QR Scanner Modal (v1) */}
      {qrEvent && (
        <EventQrScannerModalV1
          event={qrEvent}
          members={members}
          attendance={attendance}
          onClose={() => setQrEvent(null)}
          onScanSubmit={props.onRecordAttendanceByQr}
        />
      )}

      {/* 3. Create / Edit Event Modal (with Banner picker & Base64 upload!) */}
      {eventModalOpen && (
        <div
          className="fixed inset-0 z-[70] bg-slate-900/55 flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setEventModalOpen(false)}
        >
          <form
            onSubmit={handleSaveEvent}
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-lg bg-white rounded-t-[28px] sm:rounded-[28px] p-5 max-h-[90vh] overflow-y-auto flex flex-col gap-3 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">
                {editingEvent ? 'Edit Event OSIS' : 'Buat Event OSIS Baru'}
              </h3>
              <button type="button" onClick={() => setEventModalOpen(false)} className="p-1.5 rounded-full hover:bg-slate-100">
                <X className="w-5 h-5" />
              </button>
            </div>

            {evBannerPreview && (
              <div className="w-full aspect-[16/7] rounded-2xl overflow-hidden bg-slate-100 border border-slate-200">
                <img src={evBannerPreview} alt="Pratinjau banner" className="w-full h-full object-cover" />
              </div>
            )}

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-slate-700">Banner Event</label>
              <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                {banners.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => {
                      setEvBannerId(b.id);
                      setEvBannerPreview(b.imageUrl || '');
                      setEvBannerBase64('');
                    }}
                    className={`px-3 py-1.5 rounded-full text-[11px] font-semibold border whitespace-nowrap shrink-0 ${
                      evBannerId === b.id ? 'bg-blue-50 border-[#1d4ed8] text-[#1d4ed8]' : 'border-slate-200 text-slate-600'
                    }`}
                  >
                    {b.title || 'Banner'}
                  </button>
                ))}
                <label className="px-3 py-1.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-700 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0">
                  <Upload className="w-3 h-3" /> Upload
                  <input type="file" accept="image/*" onChange={handleEventBannerFile} className="hidden" />
                </label>
              </div>
            </div>

            <input
              required
              type="text"
              value={evTitle}
              onChange={(e) => setEvTitle(e.target.value)}
              placeholder="Judul Event"
              className="h-11 px-3.5 rounded-2xl border border-slate-200 text-sm"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="date"
                required
                value={evStart}
                onChange={(e) => setEvStart(e.target.value)}
                className="h-11 px-3 rounded-2xl border border-slate-200 text-xs"
              />
              <input
                type="date"
                value={evEnd}
                onChange={(e) => setEvEnd(e.target.value)}
                className="h-11 px-3 rounded-2xl border border-slate-200 text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <input
                required
                type="text"
                value={evLocation}
                onChange={(e) => setEvLocation(e.target.value)}
                placeholder="Lokasi"
                className="h-11 px-3.5 rounded-2xl border border-slate-200 text-sm"
              />
              <select
                value={evStatus}
                onChange={(e) => setEvStatus(e.target.value as AksaraEvent['status'])}
                className="h-11 px-3 rounded-2xl border border-slate-200 text-xs font-semibold bg-white"
              >
                <option value="akan_datang">Akan Datang</option>
                <option value="berlangsung">Berlangsung</option>
                <option value="selesai">Selesai</option>
              </select>
            </div>
            <input
              type="text"
              value={evSekbid}
              onChange={(e) => setEvSekbid(e.target.value)}
              placeholder="Seksi Bidang"
              className="h-11 px-3.5 rounded-2xl border border-slate-200 text-sm"
            />
            <textarea
              rows={2}
              value={evDesc}
              onChange={(e) => setEvDesc(e.target.value)}
              placeholder="Deskripsi event..."
              className="p-3.5 rounded-2xl border border-slate-200 text-sm resize-none"
            />
            <button type="submit" className="h-12 rounded-full bg-[#1649c6] text-white text-sm font-bold">
              {editingEvent ? 'Simpan Perubahan Event' : 'Simpan Event'}
            </button>
          </form>
        </div>
      )}

      {/* 4. Popup Masuk User Modal (matches Screenshots 134259 & 134305) */}
      {popupModalOpen && (
        <div
          className="fixed inset-0 z-[70] bg-slate-900/55 flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setPopupModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-lg bg-white rounded-t-[28px] sm:rounded-[28px] max-h-[92vh] flex flex-col overflow-hidden shadow-2xl"
          >
            <div className="px-5 py-4 bg-gradient-to-r from-[#5b4ce2] to-[#3b82f6] text-white flex items-center justify-between">
              <div>
                <h3 className="text-base font-extrabold">Popup Masuk User</h3>
                <p className="text-[11px] text-white/85">Muncul otomatis saat anggota masuk ke akunnya</p>
              </div>
              <button type="button" onClick={() => setPopupModalOpen(false)} className="p-1.5 rounded-full hover:bg-white/20">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto flex flex-col gap-3.5">
              <div className="p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold text-[#057a55]">Popup Aktif untuk Anggota</p>
                  <p className="text-[11px] text-slate-600">Tampilkan pengumuman / ucapan saat login</p>
                </div>
                <button
                  type="button"
                  onClick={() => setPopupEnabled((v) => !v)}
                  className={`w-12 h-7 rounded-full p-1 transition-colors shrink-0 ${
                    popupEnabled ? 'bg-[#1d4ed8]' : 'bg-slate-300'
                  }`}
                >
                  <div className={`w-5 h-5 rounded-full bg-white shadow-sm transition-transform ${popupEnabled ? 'translate-x-5' : ''}`} />
                </button>
              </div>

              <div>
                <p className="text-xs font-bold text-[#1d4ed8] mb-1.5">Jenis Popup</p>
                <div className="flex gap-2 overflow-x-auto no-scrollbar">
                  {(
                    [
                      ['event', 'Pengumuman Event'],
                      ['greeting', 'Ucapan Selamat'],
                      ['announcement', 'Pengumuman'],
                    ] as const
                  ).map(([tid, lbl]) => (
                    <button
                      key={tid}
                      type="button"
                      onClick={() => setPopupType(tid)}
                      className={`px-3.5 py-2 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 border ${
                        popupType === tid ? 'bg-[#d7f7ee] border-emerald-200 text-[#057a55]' : 'border-slate-200 text-slate-600'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => popupFileRef.current?.click()}
                className="h-11 rounded-full border border-slate-200 hover:bg-slate-50 text-xs font-bold text-[#1d4ed8] inline-flex items-center justify-center gap-2"
              >
                <Upload className="w-4 h-4" />
                <span>{popupBannerFile ? popupBannerFile.name : 'Upload Banner HD (Opsional)'}</span>
              </button>
              <input
                ref={popupFileRef}
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const f = e.target.files?.[0] || null;
                  setPopupBannerFile(f);
                  if (f) setPopupBannerId('');
                }}
                className="hidden"
              />

              <div className="flex gap-2 overflow-x-auto no-scrollbar">
                {banners.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => {
                      setPopupBannerId(b.id);
                      setPopupBannerFile(null);
                    }}
                    className={`px-3 py-1.5 rounded-full text-[11px] font-semibold border whitespace-nowrap shrink-0 ${
                      popupBannerId === b.id ? 'bg-blue-50 border-[#1d4ed8] text-[#1d4ed8]' : 'border-slate-200 text-slate-600'
                    }`}
                  >
                    {b.title || 'Banner'}
                  </button>
                ))}
              </div>

              <input
                type="text"
                value={popupBadge}
                onChange={(e) => setPopupBadge(e.target.value)}
                placeholder="Label Badge Atas"
                className="h-11 px-3.5 rounded-2xl border border-slate-200 text-sm"
              />
              <input
                type="text"
                value={popupTitle}
                onChange={(e) => setPopupTitle(e.target.value)}
                placeholder="Judul Popup"
                className="h-11 px-3.5 rounded-2xl border border-slate-200 text-sm"
              />
              <input
                type="text"
                value={popupHighlight}
                onChange={(e) => setPopupHighlight(e.target.value)}
                placeholder="Sorotan Waktu / Tanggal (Opsional)"
                className="h-11 px-3.5 rounded-2xl border border-slate-200 text-sm"
              />
              <textarea
                rows={3}
                value={popupDesc}
                onChange={(e) => setPopupDesc(e.target.value)}
                placeholder="Isi Ucapan / Deskripsi Event"
                className="p-3.5 rounded-2xl border border-slate-200 text-sm resize-none"
              />

              <div>
                <p className="text-xs font-bold text-[#1d4ed8] mb-1.5">Tombol Aksi Popup</p>
                <div className="flex gap-2 overflow-x-auto no-scrollbar">
                  {(
                    [
                      ['event', 'Menu Event'],
                      ['info', 'Ruang Info'],
                      ['proker', 'Program Kerja'],
                      ['none', 'Tutup Saja'],
                    ] as const
                  ).map(([tid, lbl]) => (
                    <button
                      key={tid}
                      type="button"
                      onClick={() => setPopupTarget(tid)}
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 border ${
                        popupTarget === tid ? 'bg-[#d7f7ee] border-emerald-200 text-[#057a55]' : 'border-slate-200 text-slate-600'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>

              <input
                type="text"
                value={popupActionLabel}
                onChange={(e) => setPopupActionLabel(e.target.value)}
                placeholder="Teks Tombol Arahkan"
                className="h-11 px-3.5 rounded-2xl border border-slate-200 text-sm"
              />
            </div>

            <div className="p-4 border-t border-slate-100 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setPopupModalOpen(false)}
                className="h-11 rounded-full border border-slate-200 text-sm font-bold text-[#1d4ed8]"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={async () => {
                  const chosen = popupBannerId ? banners.find((b) => b.id === popupBannerId) : null;
                  const existingB64 = chosen?.imageUrl?.includes(',')
                    ? chosen.imageUrl.split(',')[1]
                    : toImageSrc(loginPopup?.bannerImage || '')?.split(',')[1] || '';
                  await props.onSaveLoginPopup({
                    enabled: popupEnabled,
                    type: popupType,
                    badgeLabel: popupBadge,
                    title: popupTitle,
                    highlightDate: popupHighlight,
                    description: popupDesc,
                    bannerId: popupBannerId || undefined,
                    bannerFile: popupBannerFile,
                    existingBannerBase64: existingB64 || undefined,
                    actionTarget: popupTarget,
                    actionLabel: popupActionLabel,
                  });
                  setPopupModalOpen(false);
                }}
                className="h-11 rounded-full bg-[#1649c6] text-white text-sm font-bold"
              >
                Aktifkan &amp; Simpan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5. Banner Add/Edit Modal */}
      {bannerModalOpen && (
        <div
          className="fixed inset-0 z-[70] bg-slate-900/55 flex items-center justify-center p-4"
          onClick={() => setBannerModalOpen(false)}
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!bnrTitle.trim()) return;
              if (editingBanner) {
                await props.onUpdateBanner(editingBanner.id, {
                  title: bnrTitle,
                  subtitle: bnrSubtitle,
                  tagLabel: bnrTag,
                  imageFile: bnrFile,
                });
              } else {
                await props.onCreateBanner({
                  title: bnrTitle,
                  subtitle: bnrSubtitle,
                  tagLabel: bnrTag,
                  imageFile: bnrFile,
                });
              }
              setBannerModalOpen(false);
            }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white rounded-[28px] p-5 flex flex-col gap-3 shadow-2xl"
          >
            <h3 className="text-base font-extrabold text-slate-900">
              {editingBanner ? 'Edit Slide Banner' : 'Tambah Slide Banner'}
            </h3>
            <input
              required
              type="text"
              value={bnrTitle}
              onChange={(e) => setBnrTitle(e.target.value)}
              placeholder="Judul Banner"
              className="h-11 px-3.5 rounded-2xl border border-slate-200 text-sm"
            />
            <input
              type="text"
              value={bnrSubtitle}
              onChange={(e) => setBnrSubtitle(e.target.value)}
              placeholder="Subjudul (opsional)"
              className="h-11 px-3.5 rounded-2xl border border-slate-200 text-sm"
            />
            <input
              type="text"
              value={bnrTag}
              onChange={(e) => setBnrTag(e.target.value)}
              placeholder="Label Badge"
              className="h-11 px-3.5 rounded-2xl border border-slate-200 text-sm uppercase"
            />
            <button
              type="button"
              onClick={() => bnrFileRef.current?.click()}
              className="h-11 rounded-2xl border border-dashed border-slate-300 text-xs font-bold text-[#1d4ed8] inline-flex items-center justify-center gap-2"
            >
              <Upload className="w-4 h-4" />
              <span>{bnrFile ? bnrFile.name : 'Pilih Gambar Banner'}</span>
            </button>
            <input
              ref={bnrFileRef}
              type="file"
              accept="image/*"
              onChange={(e) => setBnrFile(e.target.files?.[0] || null)}
              className="hidden"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setBannerModalOpen(false)} className="px-4 py-2 rounded-full bg-slate-100 text-xs font-bold">
                Batal
              </button>
              <button type="submit" className="px-4 py-2 rounded-full bg-[#1d4ed8] text-white text-xs font-bold">
                Simpan Banner
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 6. Info Modal */}
      {infoModalOpen && (
        <div className="fixed inset-0 z-[70] bg-slate-900/55 flex items-center justify-center p-4" onClick={() => setInfoModalOpen(false)}>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!infoTitle.trim() || !infoContent.trim()) return;
              await props.onCreateAnnouncement({
                title: infoTitle,
                content: infoContent,
                category: infoCat,
                isPinned: infoPinned,
              });
              setInfoModalOpen(false);
            }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white rounded-[28px] p-5 flex flex-col gap-3 shadow-2xl"
          >
            <h3 className="text-base font-extrabold text-slate-900">Buat Pengumuman Baru</h3>
            <input required value={infoTitle} onChange={(e) => setInfoTitle(e.target.value)} placeholder="Judul" className="h-11 px-3.5 rounded-2xl border border-slate-200 text-sm" />
            <input value={infoCat} onChange={(e) => setInfoCat(e.target.value)} placeholder="Kategori" className="h-11 px-3.5 rounded-2xl border border-slate-200 text-sm" />
            <textarea required rows={3} value={infoContent} onChange={(e) => setInfoContent(e.target.value)} placeholder="Isi pengumuman..." className="p-3.5 rounded-2xl border border-slate-200 text-sm resize-none" />
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
              <input type="checkbox" checked={infoPinned} onChange={(e) => setInfoPinned(e.target.checked)} className="rounded accent-[#7c3aed]" />
              Sematkan di atas
            </label>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setInfoModalOpen(false)} className="px-4 py-2 rounded-full bg-slate-100 text-xs font-bold">Batal</button>
              <button type="submit" className="px-4 py-2 rounded-full bg-[#7c3aed] text-white text-xs font-bold">Kirim Info</button>
            </div>
          </form>
        </div>
      )}

      {/* 7. Kas Modal */}
      {kasModalOpen && (
        <div className="fixed inset-0 z-[70] bg-slate-900/55 flex items-center justify-center p-4" onClick={() => setKasModalOpen(false)}>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const num = Number(kasAmount);
              if (!kasTitle.trim() || !Number.isFinite(num) || num <= 0) return;
              await props.onAddKas({ title: kasTitle, type: kasType, amount: num, category: kasCat, notes: kasNotes });
              setKasModalOpen(false);
            }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white rounded-[28px] p-5 flex flex-col gap-3 shadow-2xl"
          >
            <h3 className="text-base font-extrabold text-slate-900">Catat Transaksi Kas</h3>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setKasType('masuk')} className={`py-2 rounded-xl text-xs font-bold ${kasType === 'masuk' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600'}`}>Pemasukan</button>
              <button type="button" onClick={() => setKasType('keluar')} className={`py-2 rounded-xl text-xs font-bold ${kasType === 'keluar' ? 'bg-rose-600 text-white' : 'bg-slate-100 text-slate-600'}`}>Pengeluaran</button>
            </div>
            <input required value={kasTitle} onChange={(e) => setKasTitle(e.target.value)} placeholder="Keterangan transaksi" className="h-11 px-3.5 rounded-2xl border border-slate-200 text-sm" />
            <input required type="number" min="1" value={kasAmount} onChange={(e) => setKasAmount(e.target.value)} placeholder="Nominal (Rp)" className="h-11 px-3.5 rounded-2xl border border-slate-200 text-sm" />
            <input value={kasCat} onChange={(e) => setKasCat(e.target.value)} placeholder="Kategori" className="h-11 px-3.5 rounded-2xl border border-slate-200 text-sm" />
            <input value={kasNotes} onChange={(e) => setKasNotes(e.target.value)} placeholder="Catatan (opsional)" className="h-11 px-3.5 rounded-2xl border border-slate-200 text-sm" />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setKasModalOpen(false)} className="px-4 py-2 rounded-full bg-slate-100 text-xs font-bold">Batal</button>
              <button type="submit" className="px-4 py-2 rounded-full bg-[#058c73] text-white text-xs font-bold">Simpan Kas</button>
            </div>
          </form>
        </div>
      )}

      {/* 8. Edit Member Position & Role Modal */}
      {editingMember && (
        <div className="fixed inset-0 z-[70] bg-slate-900/55 flex items-center justify-center p-4" onClick={() => setEditingMember(null)}>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await props.onUpdateMemberRoleAndPosition(editingMember.uid, {
                jabatan: mbrJabatan,
                role: mbrRole,
                sekbid: mbrSekbid,
                statusAktif: mbrStatus,
              });
              setEditingMember(null);
            }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white rounded-[28px] p-5 flex flex-col gap-3 shadow-2xl"
          >
            <h3 className="text-base font-extrabold text-slate-900">
              Atur Posisi: {editingMember.name}
            </h3>
            <div>
              <label className="text-[11px] font-semibold text-slate-500">Jabatan Tampil di Bagan</label>
              <input value={mbrJabatan} onChange={(e) => setMbrJabatan(e.target.value)} className="mt-1 w-full h-11 px-3.5 rounded-2xl border border-slate-200 text-sm" />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-500">Hak Akses Aplikasi</label>
              <select value={mbrRole} onChange={(e) => setMbrRole(e.target.value)} className="mt-1 w-full h-11 px-3 rounded-2xl border border-slate-200 text-sm bg-white font-semibold">
                <option value="ANGGOTA">ANGGOTA (Lihat saja)</option>
                <option value="BENDAHARA">BENDAHARA (Kelola Kas)</option>
                <option value="SEKRETARIS">SEKRETARIS (Kelola Info, Event &amp; Proker)</option>
                <option value="KETUA OSIS">KETUA OSIS (Akses Pengurus Penuh)</option>
                <option value="ADMIN">ADMIN (Akses Penuh)</option>
              </select>
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-500">Seksi Bidang</label>
              <input
                list="aksara-admin-sekbid-opts"
                value={mbrSekbid}
                onChange={(e) => setMbrSekbid(e.target.value)}
                placeholder="Seksi Bidang"
                className="mt-1 w-full h-11 px-3.5 rounded-2xl border border-slate-200 text-sm"
              />
              <datalist id="aksara-admin-sekbid-opts">
                <option value="Pengurus Inti (BPH)" />
                <option value="Sekbid SDM" />
                {divisions.map((d) => (
                  <option key={d.id} value={d.name} />
                ))}
              </datalist>
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-500">Status Keanggotaan</label>
              <select value={mbrStatus} onChange={(e) => setMbrStatus(e.target.value)} className="mt-1 w-full h-11 px-3 rounded-2xl border border-slate-200 text-sm bg-white font-semibold">
                <option value="AKTIF">AKTIF</option>
                <option value="NONAKTIF">NONAKTIF</option>
              </select>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditingMember(null)} className="px-4 py-2 rounded-full bg-slate-100 text-xs font-bold">Batal</button>
              <button type="submit" className="px-4 py-2 rounded-full bg-[#1d4ed8] text-white text-xs font-bold">Simpan</button>
            </div>
          </form>
        </div>
      )}
      {/* 9. Compact Ya / Tidak Confirmation for Deleting Attendance Recap */}
      <ConfirmDialog
        open={Boolean(confirmDeleteAbsen)}
        title={
          confirmDeleteAbsen?.mode === 'all'
            ? 'Hapus Semua Rekap Absensi?'
            : 'Hapus Rekap Absensi Siswa?'
        }
        description={
          confirmDeleteAbsen?.mode === 'all' ? (
            <>
              Apakah Anda yakin ingin menghapus seluruh <b>{attendance.length}</b> catatan rekap
              absensi? Tindakan ini tidak dapat dibatalkan.
            </>
          ) : confirmDeleteAbsen ? (
            <>
              Apakah Anda yakin ingin menghapus absensi{' '}
              <b>{confirmDeleteAbsen.item.memberName}</b> pada acara{' '}
              <b>{confirmDeleteAbsen.item.eventTitle}</b>?
            </>
          ) : null
        }
        loading={deletingAbsen}
        onCancel={() => {
          if (!deletingAbsen) setConfirmDeleteAbsen(null);
        }}
        onConfirm={async () => {
          if (!confirmDeleteAbsen) return;
          setDeletingAbsen(true);
          try {
            if (confirmDeleteAbsen.mode === 'all') {
              await props.onClearAllAttendance();
            } else {
              await props.onDeleteAttendance(confirmDeleteAbsen.item.id);
            }
            setConfirmDeleteAbsen(null);
          } finally {
            setDeletingAbsen(false);
          }
        }}
      />

      {/* 10. Unified Compact Ya / Tidak Confirmation for All Admin Delete & Logout Actions */}
      <ConfirmDialog
        open={Boolean(confirmPopup)}
        title={confirmPopup?.title || ''}
        description={confirmPopup?.description || null}
        variant={confirmPopup?.variant || 'danger'}
        loading={confirmBusy}
        onCancel={() => {
          if (!confirmBusy) setConfirmPopup(null);
        }}
        onConfirm={async () => {
          if (!confirmPopup) return;
          setConfirmBusy(true);
          try {
            await confirmPopup.onConfirm();
            setConfirmPopup(null);
          } finally {
            setConfirmBusy(false);
          }
        }}
      />
    </div>
  );
};
