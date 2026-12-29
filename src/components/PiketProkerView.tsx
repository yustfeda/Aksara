import React, { useMemo, useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  QrCode,
  CheckCircle2,
  Clock,
  Search,
  CalendarClock,
  CalendarCheck,
  CalendarOff,
  Repeat,
  CalendarDays,
  CalendarRange,
  X,
  History,
  Check,
} from 'lucide-react';
import { AvatarCircle } from './AvatarCircle';
import { Mascot } from './Mascot';
import { ConfirmDialog } from './ConfirmDialog';
import { PiketQrScannerModalV1 } from './PiketQrScannerModalV1';
import { formatDateID } from '../utils/format';
import { getEffectiveTodayHoliday, getTodayIsoDate, isSundayPiketSlot } from '../utils/piket';
import type {
  AksaraPiketAttendance,
  AksaraPiketHoliday,
  AksaraPiketSchedule,
  AksaraProgram,
  MemberProfile,
  PiketFrequency,
} from '../types/aksara';

const FREQ_META: Record<
  PiketFrequency,
  { label: string; badge: string; gradient: string; icon: React.FC<{ className?: string }> }
> = {
  harian: {
    label: 'Harian',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    gradient: 'from-[#057a55] to-[#0f766e]',
    icon: Repeat,
  },
  mingguan: {
    label: 'Mingguan',
    badge: 'bg-blue-50 text-blue-700 border-blue-200',
    gradient: 'from-[#1d4ed8] to-[#0284c7]',
    icon: CalendarDays,
  },
  bulanan: {
    label: 'Bulanan',
    badge: 'bg-violet-50 text-violet-700 border-violet-200',
    gradient: 'from-[#6d28d9] to-[#4f46e5]',
    icon: CalendarRange,
  },
  tahunan: {
    label: 'Tahunan',
    badge: 'bg-amber-50 text-amber-800 border-amber-200',
    gradient: 'from-[#d97706] to-[#ea580c]',
    icon: CalendarClock,
  },
};

const DAY_SLOTS: Array<{ key: string; label: string; jsDay: number }> = [
  { key: '1-senin', label: 'Senin', jsDay: 1 },
  { key: '2-selasa', label: 'Selasa', jsDay: 2 },
  { key: '3-rabu', label: 'Rabu', jsDay: 3 },
  { key: '4-kamis', label: 'Kamis', jsDay: 4 },
  { key: '5-jumat', label: 'Jumat', jsDay: 5 },
  { key: '6-sabtu', label: 'Sabtu', jsDay: 6 },
  { key: '7-minggu', label: 'Minggu', jsDay: 0 },
];

const WEEK_SLOTS: Array<{ key: string; label: string; week: number }> = [
  { key: 'w1', label: 'Minggu ke-1', week: 1 },
  { key: 'w2', label: 'Minggu ke-2', week: 2 },
  { key: 'w3', label: 'Minggu ke-3', week: 3 },
  { key: 'w4', label: 'Minggu ke-4', week: 4 },
  { key: 'w5', label: 'Minggu ke-5', week: 5 },
];

const MONTH_NAMES = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

function getTodayStr(): string {
  return getTodayIsoDate();
}

function isScheduleActiveToday(s: AksaraPiketSchedule, now: Date): boolean {
  const jsDay = now.getDay();
  const dateOfMonth = now.getDate();
  const weekOfMonth = Math.ceil(dateOfMonth / 7);
  const monthIdx = now.getMonth();

  if (s.frequency === 'harian') {
    const match = DAY_SLOTS.find((d) => d.jsDay === jsDay);
    return Boolean(
      match &&
        (s.slotKey === match.key || s.slotLabel.toLowerCase().includes(match.label.toLowerCase()))
    );
  }
  if (s.frequency === 'mingguan') {
    const match = WEEK_SLOTS.find((w) => w.week === weekOfMonth);
    return Boolean(match && s.slotKey === match.key);
  }
  if (s.frequency === 'bulanan') {
    const dayNum = Number(s.slotKey.replace(/\D/g, ''));
    return Number.isFinite(dayNum) && dayNum === dateOfMonth;
  }
  if (s.frequency === 'tahunan') {
    const mName = MONTH_NAMES[monthIdx].toLowerCase();
    return s.slotLabel.toLowerCase().includes(mName);
  }
  return false;
}

interface PiketScheduleCardProps {
  schedule: AksaraPiketSchedule;
  isToday: boolean;
  todayHoliday: AksaraPiketHoliday | null;
  canManage: boolean;
  todayAttendanceMap: Map<string, AksaraPiketAttendance>;
  currentProfile: MemberProfile | null;
  onScanQr: (schedule: AksaraPiketSchedule) => void;
  onEdit: (schedule: AksaraPiketSchedule) => void;
  onAskDelete: (schedule: AksaraPiketSchedule) => void;
  onOpenMyQr?: () => void;
}

const PiketScheduleCard = React.memo<PiketScheduleCardProps>(
  ({
    schedule,
    isToday,
    todayHoliday,
    canManage,
    todayAttendanceMap,
    currentProfile,
    onScanQr,
    onEdit,
    onAskDelete,
    onOpenMyQr,
  }) => {
    const meta = FREQ_META[schedule.frequency] || FREQ_META.harian;
    const presentCount = schedule.members.reduce((acc, m) => {
      const hit =
        todayAttendanceMap.get(`${schedule.id}|${m.uid}`) ||
        (m.nia && m.nia !== '-'
          ? todayAttendanceMap.get(`${schedule.id}|nia:${m.nia.trim().toUpperCase()}`)
          : undefined);
      return acc + (hit ? 1 : 0);
    }, 0);

    const amIAssigned = Boolean(
      currentProfile &&
        schedule.members.some(
          (m) =>
            m.uid === currentProfile.uid ||
            (currentProfile.nia &&
              currentProfile.nia !== '-' &&
              m.nia.trim().toUpperCase() === currentProfile.nia.trim().toUpperCase())
        )
    );

    const sundaySlot = isSundayPiketSlot(schedule);
    const isHolidayCard = Boolean(todayHoliday) || sundaySlot;
    const myTodayRecord = amIAssigned && currentProfile
      ? todayAttendanceMap.get(`${schedule.id}|${currentProfile.uid}`) ||
        (currentProfile.nia && currentProfile.nia !== '-'
          ? todayAttendanceMap.get(`${schedule.id}|nia:${currentProfile.nia.trim().toUpperCase()}`)
          : undefined)
      : undefined;

    return (
      <div
        className={`relative overflow-hidden rounded-2xl border p-3.5 sm:p-4 flex flex-col gap-3 transition-shadow ${
          isHolidayCard
            ? 'bg-slate-100/95 border-slate-300 text-slate-600'
            : isToday
              ? 'bg-gradient-to-br from-emerald-50/80 via-white to-blue-50/60 border-emerald-300 shadow-sm'
              : 'bg-white border-slate-200 hover:shadow-xs'
        }`}
      >
        {isHolidayCard && (
          <div
            aria-hidden="true"
            className="pointer-events-none select-none absolute inset-0 z-0 flex items-center justify-center overflow-hidden"
          >
            <span className="-rotate-12 text-slate-400/35 font-black tracking-[0.3em] text-4xl sm:text-5xl uppercase whitespace-nowrap">
              LIBUR
            </span>
          </div>
        )}

        <div className="relative z-10 flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span
                className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold border ${
                  isHolidayCard
                    ? 'bg-slate-200/80 text-slate-600 border-slate-300'
                    : meta.badge
                }`}
              >
                {schedule.slotLabel}
              </span>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  isHolidayCard ? 'bg-slate-200/70 text-slate-500' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {meta.label}
              </span>
              {todayHoliday ? (
                <span className="px-2.5 py-0.5 rounded-full bg-rose-600 text-white text-[9.5px] font-extrabold inline-flex items-center gap-1 shadow-xs">
                  <CalendarOff className="w-2.5 h-2.5" />
                  TIDAK ADA PIKET HARI INI!
                </span>
              ) : sundaySlot ? (
                <span className="px-2.5 py-0.5 rounded-full bg-slate-500 text-white text-[9.5px] font-extrabold inline-flex items-center gap-1">
                  <CalendarOff className="w-2.5 h-2.5" />
                  LIBUR (MINGGU)
                </span>
              ) : isToday ? (
                <span className="px-2 py-0.5 rounded-full bg-[#057a55] text-white text-[9.5px] font-extrabold inline-flex items-center gap-1">
                  <CalendarCheck className="w-2.5 h-2.5" />
                  HARI INI
                </span>
              ) : null}
              {amIAssigned && !isHolidayCard && (
                <span className="px-2 py-0.5 rounded-full bg-[#1d4ed8] text-white text-[9.5px] font-extrabold">
                  Tugas Anda
                </span>
              )}
            </div>
            {schedule.notes && (
              <p
                className={`text-[11.5px] mt-1.5 leading-snug ${
                  isHolidayCard ? 'text-slate-500' : 'text-slate-600'
                }`}
              >
                {schedule.notes}
              </p>
            )}
          </div>

          {!isHolidayCard && (
            <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-[10.5px] font-bold tabular-nums shrink-0">
              {presentCount}/{schedule.members.length} Hadir
            </span>
          )}
        </div>

        {/* Assigned Members Chips */}
        <div className="relative z-10 flex flex-wrap gap-2">
          {schedule.members.map((m) => {
            const rec = !isHolidayCard
              ? todayAttendanceMap.get(`${schedule.id}|${m.uid}`) ||
                (m.nia && m.nia !== '-'
                  ? todayAttendanceMap.get(`${schedule.id}|nia:${m.nia.trim().toUpperCase()}`)
                  : undefined)
              : undefined;
            return (
              <div
                key={m.uid}
                className={`inline-flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-full border text-xs ${
                  isHolidayCard
                    ? 'bg-slate-200/75 border-slate-300 text-slate-600'
                    : rec
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-slate-50 border-slate-200 text-slate-800'
                }`}
              >
                <AvatarCircle
                  src={m.photoURL}
                  name={m.name}
                  className={`w-6 h-6 border border-white shrink-0 ${isHolidayCard ? 'grayscale opacity-75' : ''}`}
                  textClassName="text-[9px]"
                />
                <span className="font-semibold text-[11.5px] max-w-[130px] truncate">{m.name}</span>
                {!isHolidayCard &&
                  (rec ? (
                    <span
                      title={`Terverifikasi QR pukul ${rec.time}`}
                      className="inline-flex items-center gap-0.5 text-[10px] font-bold text-emerald-700 tabular-nums"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {rec.time}
                    </span>
                  ) : (
                    <span
                      title="Belum scan QR hari ini"
                      className="inline-flex items-center gap-0.5 text-[9.5px] font-semibold text-amber-700"
                    >
                      <Clock className="w-3 h-3" />
                    </span>
                  ))}
              </div>
            );
          })}
        </div>

        {/* Actions */}
        {(canManage ||
          isHolidayCard ||
          (amIAssigned && !myTodayRecord && !isHolidayCard && onOpenMyQr)) && (
          <div
            className={`relative z-10 pt-2 border-t flex items-center justify-between gap-2 flex-wrap ${
              isHolidayCard ? 'border-slate-300/80' : 'border-slate-100'
            }`}
          >
            {canManage ? (
              <>
                {isHolidayCard ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-200/90 text-slate-600 text-[11px] font-bold border border-slate-300">
                    <CalendarOff className="w-3.5 h-3.5 text-rose-500" />
                    <span>{todayHoliday ? 'Libur • Tidak perlu absen' : 'Libur • Hari Minggu'}</span>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => onScanQr(schedule)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#057a55] hover:bg-[#046c4e] text-white text-[11px] font-bold shadow-xs transition-colors"
                  >
                    <QrCode className="w-3.5 h-3.5" />
                    <span>Scan QR Piket</span>
                  </button>
                )}
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onEdit(schedule)}
                    aria-label="Edit jadwal piket"
                    className="p-1.5 rounded-full bg-white/80 hover:bg-blue-50 text-slate-600 hover:text-[#1d4ed8] border border-slate-200/80"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onAskDelete(schedule)}
                    aria-label="Hapus jadwal piket"
                    className="p-1.5 rounded-full bg-white/80 hover:bg-rose-50 text-slate-600 hover:text-rose-600 border border-slate-200/80"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </>
            ) : isHolidayCard ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-200/90 text-slate-600 text-[11px] font-bold border border-slate-300">
                <CalendarOff className="w-3.5 h-3.5 text-rose-500" />
                <span>{todayHoliday ? 'Libur • Tidak perlu absen' : 'Libur • Hari Minggu'}</span>
              </span>
            ) : amIAssigned && !myTodayRecord && onOpenMyQr ? (
              <button
                type="button"
                onClick={onOpenMyQr}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#1d4ed8] hover:bg-[#1e40af] text-white text-[11px] font-bold transition-colors"
              >
                <QrCode className="w-3.5 h-3.5" />
                <span>Tampilkan QR Absen Saya</span>
              </button>
            ) : null}
          </div>
        )}
      </div>
    );
  }
);
PiketScheduleCard.displayName = 'PiketScheduleCard';

interface PiketProkerViewProps {
  programs: AksaraProgram[];
  members: MemberProfile[];
  piketSchedules: AksaraPiketSchedule[];
  piketAttendance: AksaraPiketAttendance[];
  piketHolidays?: AksaraPiketHoliday[];
  profile: MemberProfile | null;
  canManage: boolean;
  onCreateSchedule: (payload: {
    programId: string;
    programTitle: string;
    sekbid: string;
    frequency: PiketFrequency;
    slotKey: string;
    slotLabel: string;
    memberUids: string[];
    notes?: string;
  }) => Promise<void>;
  onUpdateSchedule: (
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
  onDeleteSchedule: (id: string) => Promise<void>;
  onScanAttendanceQr: (params: {
    scheduleId: string;
    qrRaw: string;
  }) => Promise<{ ok: boolean; message: string; memberName?: string }>;
  onDeletePiketAttendance?: (id: string) => Promise<void>;
  onAddHoliday?: (payload: { date: string; label: string }) => Promise<void>;
  onDeleteHoliday?: (id: string) => Promise<void>;
  onOpenMyQr?: () => void;
}

export const PiketProkerView: React.FC<PiketProkerViewProps> = ({
  programs,
  members,
  piketSchedules,
  piketAttendance,
  piketHolidays = [],
  profile,
  canManage,
  onCreateSchedule,
  onUpdateSchedule,
  onDeleteSchedule,
  onScanAttendanceQr,
  onDeletePiketAttendance,
  onAddHoliday,
  onDeleteHoliday,
  onOpenMyQr,
}) => {
  const [viewMode, setViewMode] = useState<'jadwal' | 'libur' | 'riwayat'>('jadwal');
  const [freqFilter, setFreqFilter] = useState<'ALL' | PiketFrequency>('ALL');
  const [programFilter, setProgramFilter] = useState<string>('ALL');

  // Form state (Admin / authorized only)
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AksaraPiketSchedule | null>(null);
  const [programId, setProgramId] = useState('');
  const [frequency, setFrequency] = useState<PiketFrequency>('harian');
  const [dayKey, setDayKey] = useState(DAY_SLOTS[0].key);
  const [weekKey, setWeekKey] = useState(WEEK_SLOTS[0].key);
  const [monthDay, setMonthDay] = useState<number>(1);
  const [yearMonth, setYearMonth] = useState<number>(0);
  const [yearDate, setYearDate] = useState<string>('');
  const [selectedUids, setSelectedUids] = useState<string[]>([]);
  const [memberSearch, setMemberSearch] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [formErr, setFormErr] = useState<string | null>(null);

  // Holiday form state
  const [holidayDate, setHolidayDate] = useState(() => getTodayStr());
  const [holidayLabel, setHolidayLabel] = useState('');
  const [savingHoliday, setSavingHoliday] = useState(false);

  // Scanner & confirm delete states
  const [scanningSchedule, setScanningSchedule] = useState<AksaraPiketSchedule | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<
    | { kind: 'schedule'; item: AksaraPiketSchedule }
    | { kind: 'attendance'; item: AksaraPiketAttendance }
    | { kind: 'holiday'; item: AksaraPiketHoliday }
    | null
  >(null);

  const now = useMemo(() => new Date(), []);
  const todayStr = useMemo(() => getTodayStr(), []);
  const todayHoliday = useMemo(
    () => getEffectiveTodayHoliday(piketHolidays, now),
    [now, piketHolidays]
  );

  // Fast O(1) attendance lookup for today
  const todayAttendanceMap = useMemo(() => {
    const map = new Map<string, AksaraPiketAttendance>();
    for (const a of piketAttendance) {
      if (a.date === todayStr) {
        if (a.memberUid) map.set(`${a.scheduleId}|${a.memberUid}`, a);
        if (a.nia && a.nia !== '-') {
          map.set(`${a.scheduleId}|nia:${a.nia.trim().toUpperCase()}`, a);
        }
      }
    }
    return map;
  }, [piketAttendance, todayStr]);

  // My active schedules today
  const myTodaySchedules = useMemo(() => {
    if (!profile) return [];
    const uid = profile.uid;
    const nia = (profile.nia || '').trim().toUpperCase();
    return piketSchedules.filter((s) => {
      if (!isScheduleActiveToday(s, now)) return false;
      return s.members.some(
        (m) => m.uid === uid || (nia && nia !== '-' && m.nia.trim().toUpperCase() === nia)
      );
    });
  }, [now, piketSchedules, profile]);

  // Filtered & grouped schedules by Program Kerja
  const groupedPrograms = useMemo(() => {
    const filtered = piketSchedules.filter((s) => {
      if (freqFilter !== 'ALL' && s.frequency !== freqFilter) return false;
      if (programFilter !== 'ALL' && s.programId !== programFilter) return false;
      return true;
    });
    const map = new Map<
      string,
      { programId: string; programTitle: string; sekbid: string; items: AksaraPiketSchedule[] }
    >();
    for (const s of filtered) {
      const key = s.programId || s.programTitle;
      const existing = map.get(key);
      if (existing) {
        existing.items.push(s);
      } else {
        map.set(key, {
          programId: s.programId,
          programTitle: s.programTitle,
          sekbid: s.sekbid,
          items: [s],
        });
      }
    }
    const groups = Array.from(map.values());
    for (const g of groups) {
      g.items.sort((a, b) => a.slotKey.localeCompare(b.slotKey));
    }
    return groups;
  }, [freqFilter, piketSchedules, programFilter]);

  const filteredMembers = useMemo(() => {
    const q = memberSearch.trim().toLowerCase();
    if (!q) return members;
    return members.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        m.nia.toLowerCase().includes(q) ||
        (m.role || '').toLowerCase().includes(q)
    );
  }, [memberSearch, members]);

  // Attendance history (User sees own; Admin sees all)
  const visibleHistory = useMemo(() => {
    if (canManage) return piketAttendance;
    if (!profile) return [];
    const uid = profile.uid;
    const nia = (profile.nia || '').trim().toUpperCase();
    return piketAttendance.filter(
      (a) => a.memberUid === uid || (nia && nia !== '-' && a.nia.trim().toUpperCase() === nia)
    );
  }, [canManage, piketAttendance, profile]);

  const openNew = () => {
    setEditing(null);
    setProgramId(programs[0]?.id || '');
    setFrequency('harian');
    setDayKey(DAY_SLOTS[0].key);
    setWeekKey(WEEK_SLOTS[0].key);
    setMonthDay(1);
    setYearMonth(now.getMonth());
    setYearDate('');
    setSelectedUids([]);
    setMemberSearch('');
    setNotes('');
    setFormErr(null);
    setFormOpen(true);
  };

  const openEdit = (s: AksaraPiketSchedule) => {
    setEditing(s);
    setProgramId(s.programId);
    setFrequency(s.frequency);
    if (s.frequency === 'harian') setDayKey(s.slotKey || DAY_SLOTS[0].key);
    if (s.frequency === 'mingguan') setWeekKey(s.slotKey || WEEK_SLOTS[0].key);
    if (s.frequency === 'bulanan') {
      const n = Number(s.slotKey.replace(/\D/g, ''));
      setMonthDay(Number.isFinite(n) && n >= 1 && n <= 31 ? n : 1);
    }
    if (s.frequency === 'tahunan') {
      const idx = MONTH_NAMES.findIndex((m) =>
        s.slotLabel.toLowerCase().includes(m.toLowerCase())
      );
      setYearMonth(idx >= 0 ? idx : 0);
      setYearDate(s.slotLabel);
    }
    setSelectedUids(s.memberUids.length ? s.memberUids : s.members.map((m) => m.uid));
    setMemberSearch('');
    setNotes(s.notes || '');
    setFormErr(null);
    setFormOpen(true);
  };

  const toggleMember = (uid: string) => {
    setSelectedUids((prev) =>
      prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid]
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormErr(null);
    const chosenProg = programs.find((p) => p.id === programId);
    if (!chosenProg && !editing) {
      setFormErr('Pilih Program Kerja terlebih dahulu.');
      return;
    }
    if (selectedUids.length === 0) {
      setFormErr('Pilih minimal 1 anggota untuk bertugas piket.');
      return;
    }

    let slotKey = '';
    let slotLabel = '';
    if (frequency === 'harian') {
      const d = DAY_SLOTS.find((x) => x.key === dayKey) || DAY_SLOTS[0];
      slotKey = d.key;
      slotLabel = d.label;
    } else if (frequency === 'mingguan') {
      const w = WEEK_SLOTS.find((x) => x.key === weekKey) || WEEK_SLOTS[0];
      slotKey = w.key;
      slotLabel = w.label;
    } else if (frequency === 'bulanan') {
      slotKey = `d${String(monthDay).padStart(2, '0')}`;
      slotLabel = `Tanggal ${monthDay}`;
    } else {
      const mName = MONTH_NAMES[yearMonth] || MONTH_NAMES[0];
      slotKey = `m${String(yearMonth + 1).padStart(2, '0')}`;
      slotLabel = yearDate.trim() ? yearDate.trim() : `Bulan ${mName}`;
    }

    const payload = {
      programId: chosenProg?.id || editing?.programId || '',
      programTitle: chosenProg?.title || editing?.programTitle || 'Program Kerja',
      sekbid: chosenProg?.sekbid || editing?.sekbid || 'OSIS',
      frequency,
      slotKey,
      slotLabel,
      memberUids: selectedUids,
      notes: notes.trim(),
    };

    setSaving(true);
    try {
      if (editing) {
        await onUpdateSchedule(editing.id, payload);
      } else {
        await onCreateSchedule(payload);
      }
      setFormOpen(false);
      setEditing(null);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Bold Red Holiday Banner when today is a holiday */}
      {todayHoliday ? (
        <div className="rounded-2xl bg-gradient-to-r from-[#dc2626] via-[#ef4444] to-[#b91c1c] text-white p-4 sm:p-5 flex items-start sm:items-center gap-3.5 shadow-lg border-2 border-rose-300">
          <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center shrink-0">
            <CalendarOff className="w-7 h-7" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-base sm:text-xl font-black tracking-wide leading-tight uppercase">
              TIDAK ADA PIKET HARI INI!
            </p>
            <p className="text-xs sm:text-sm font-bold text-rose-50 mt-1 leading-snug">
              Hari Libur: {todayHoliday.label} ({formatDateID(todayHoliday.date)})
            </p>
            <p className="text-[11px] text-rose-100/90 mt-0.5">
              Seluruh jadwal dan scan QR absensi piket diliburkan hari ini.
            </p>
          </div>
        </div>
      ) : myTodaySchedules.length > 0 ? (
        <div className="rounded-2xl bg-gradient-to-r from-[#1d4ed8] via-[#1356c4] to-[#057a55] text-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-md">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/20 text-[10px] font-extrabold uppercase tracking-wider">
              <CalendarClock className="w-3 h-3" />
              Anda Bertugas Piket Hari Ini
            </span>
            <p className="text-sm font-extrabold mt-1 leading-snug">
              {myTodaySchedules.map((s) => `${s.programTitle} (${s.slotLabel})`).join(' • ')}
            </p>
            <p className="text-[11px] text-white/85 mt-0.5">
              Wajib scan QR Absen Anda di Profil / E-KTA oleh Admin saat pelaksanaan piket.
            </p>
          </div>
          {onOpenMyQr && (
            <button
              type="button"
              onClick={onOpenMyQr}
              className="px-4 py-2 rounded-full bg-white text-[#1d4ed8] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shrink-0 shadow-sm hover:bg-blue-50 transition-colors"
            >
              <QrCode className="w-4 h-4" />
              <span>Buka QR Absen</span>
            </button>
          )}
        </div>
      ) : null}

      {/* Mode Switch + Add Button */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="inline-flex flex-wrap p-1 bg-slate-100 rounded-2xl gap-0.5">
          <button
            type="button"
            onClick={() => setViewMode('jadwal')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors ${
              viewMode === 'jadwal' ? 'bg-white text-[#057a55] shadow-xs' : 'text-slate-600'
            }`}
          >
            Jadwal ({piketSchedules.length})
          </button>
          <button
            type="button"
            onClick={() => setViewMode('libur')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1 transition-colors ${
              viewMode === 'libur' ? 'bg-white text-rose-600 shadow-xs' : 'text-slate-600'
            }`}
          >
            <CalendarOff className="w-3.5 h-3.5" />
            <span>Hari Libur ({piketHolidays.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('riwayat')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1 transition-colors ${
              viewMode === 'riwayat' ? 'bg-white text-[#1d4ed8] shadow-xs' : 'text-slate-600'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>Riwayat QR ({visibleHistory.length})</span>
          </button>
        </div>

        {canManage && viewMode === 'jadwal' && (
          <button
            type="button"
            onClick={openNew}
            disabled={programs.length === 0}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#057a55] hover:bg-[#046c4e] text-white text-xs font-bold shadow-xs transition-colors disabled:opacity-50 shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Atur Jadwal Piket</span>
          </button>
        )}
      </div>

      {/* Add / Edit Schedule Form (Admin / Authorized Only) */}
      {formOpen && canManage && (
        <form
          onSubmit={handleSave}
          className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 flex flex-col gap-3 animate-aksara-in"
        >
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-xs sm:text-sm font-extrabold text-slate-900">
              {editing ? 'Edit Jadwal Piket Proker' : 'Tambah Jadwal Piket Proker'}
            </h4>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="p-1 rounded-full hover:bg-white text-slate-500"
              aria-label="Tutup form piket"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Pilih Program Kerja
              </label>
              <select
                required
                value={programId}
                onChange={(e) => setProgramId(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
              >
                {programs.length === 0 ? (
                  <option value="">Belum ada program kerja</option>
                ) : (
                  programs.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title} ({p.sekbid})
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Tipe Jadwal Piket
              </label>
              <select
                value={frequency}
                onChange={(e) => setFrequency(e.target.value as PiketFrequency)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
              >
                <option value="harian">Harian (Senin – Minggu)</option>
                <option value="mingguan">Mingguan (Minggu ke-1 – ke-5)</option>
                <option value="bulanan">Bulanan (Tanggal 1 – 31)</option>
                <option value="tahunan">Tahunan (Bulan / Tanggal Khusus)</option>
              </select>
            </div>
          </div>

          {/* Slot Picker based on Frequency */}
          {frequency === 'harian' && (
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1.5">
                Pilih Hari Piket
              </label>
              <div className="flex flex-wrap gap-1.5">
                {DAY_SLOTS.map((d) => (
                  <button
                    key={d.key}
                    type="button"
                    onClick={() => setDayKey(d.key)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold transition-colors ${
                      dayKey === d.key
                        ? 'bg-[#057a55] text-white'
                        : 'bg-white border border-slate-200 text-slate-700 hover:bg-emerald-50'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {frequency === 'mingguan' && (
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1.5">
                Pilih Minggu Pelaksanaan
              </label>
              <div className="flex flex-wrap gap-1.5">
                {WEEK_SLOTS.map((w) => (
                  <button
                    key={w.key}
                    type="button"
                    onClick={() => setWeekKey(w.key)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold transition-colors ${
                      weekKey === w.key
                        ? 'bg-[#1d4ed8] text-white'
                        : 'bg-white border border-slate-200 text-slate-700 hover:bg-blue-50'
                    }`}
                  >
                    {w.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {frequency === 'bulanan' && (
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1.5">
                Tanggal Tetap Setiap Bulan
              </label>
              <div className="grid grid-cols-7 sm:grid-cols-11 gap-1">
                {Array.from({ length: 31 }, (_, i) => i + 1).map((day) => (
                  <button
                    key={day}
                    type="button"
                    onClick={() => setMonthDay(day)}
                    className={`h-8 rounded-lg text-xs font-bold transition-colors ${
                      monthDay === day
                        ? 'bg-[#6d28d9] text-white'
                        : 'bg-white border border-slate-200 text-slate-700 hover:bg-violet-50'
                    }`}
                  >
                    {day}
                  </button>
                ))}
              </div>
            </div>
          )}

          {frequency === 'tahunan' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Bulan Pelaksanaan
                </label>
                <select
                  value={yearMonth}
                  onChange={(e) => setYearMonth(Number(e.target.value))}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm"
                >
                  {MONTH_NAMES.map((m, idx) => (
                    <option key={m} value={idx}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Label Tanggal Tahunan (opsional)
                </label>
                <input
                  type="text"
                  value={yearDate}
                  onChange={(e) => setYearDate(e.target.value)}
                  placeholder={`Contoh: 17 ${MONTH_NAMES[yearMonth]}`}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm"
                />
              </div>
            </div>
          )}

          {/* Member Multi-Select Picker */}
          <div className="rounded-xl border border-slate-200 bg-white p-3 flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-[11px] font-bold text-slate-700">
                Pilih Anggota yang Piket ({selectedUids.length} dipilih)
              </span>
              <div className="relative w-full sm:w-48">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={memberSearch}
                  onChange={(e) => setMemberSearch(e.target.value)}
                  placeholder="Cari nama anggota..."
                  className="w-full h-8 pl-8 pr-2.5 rounded-lg border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/25"
                />
              </div>
            </div>

            <div className="max-h-40 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5 pr-0.5">
              {filteredMembers.map((m) => {
                const picked = selectedUids.includes(m.uid);
                return (
                  <button
                    key={m.uid}
                    type="button"
                    onClick={() => toggleMember(m.uid)}
                    className={`flex items-center gap-2 p-2 rounded-xl border text-left transition-colors ${
                      picked
                        ? 'bg-emerald-50 border-emerald-400 text-emerald-950'
                        : 'bg-slate-50/70 border-slate-200 text-slate-800 hover:bg-slate-100'
                    }`}
                  >
                    <AvatarCircle
                      src={m.photoURL}
                      name={m.name}
                      className="w-7 h-7 border border-white shrink-0"
                      textClassName="text-[10px]"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold truncate">{m.name}</p>
                      <p className="text-[10px] text-slate-500 truncate">{m.nia}</p>
                    </div>
                    <span
                      className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                        picked ? 'bg-[#057a55] text-white' : 'bg-white border border-slate-300'
                      }`}
                    >
                      {picked && <Check className="w-3 h-3" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Catatan tugas piket (opsional, contoh: Kebersihan ruang OSIS)"
            className="h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
          />

          {formErr && (
            <p className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 px-3 py-2 rounded-xl">
              {formErr}
            </p>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="px-4 py-2 rounded-full bg-white border border-slate-200 text-xs font-bold text-slate-700"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-full bg-[#057a55] hover:bg-[#046c4e] text-white text-xs font-bold disabled:opacity-60"
            >
              {saving ? 'Menyimpan...' : editing ? 'Simpan Perubahan' : 'Simpan Jadwal Piket'}
            </button>
          </div>
        </form>
      )}

      {viewMode === 'jadwal' ? (
        <>
          {/* Frequency & Program Filters */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              {(
                [
                  ['ALL', 'Semua'],
                  ['harian', 'Harian'],
                  ['mingguan', 'Mingguan'],
                  ['bulanan', 'Bulanan'],
                  ['tahunan', 'Tahunan'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setFreqFilter(id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
                    freqFilter === id
                      ? 'bg-[#057a55] text-white shadow-xs'
                      : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {programs.length > 0 && (
              <select
                value={programFilter}
                onChange={(e) => setProgramFilter(e.target.value)}
                aria-label="Filter Program Kerja"
                className="h-9 px-3 rounded-full border border-slate-200 bg-white text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
              >
                <option value="ALL">Semua Program Kerja</option>
                {programs.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Grouped Piket Cards per Program Kerja */}
          {groupedPrograms.length === 0 ? (
            <div className="py-10 text-center flex flex-col items-center gap-2 text-slate-500">
              <Mascot variant="confused" alt="Belum ada jadwal piket" className="w-24 h-24" />
              <p className="text-sm font-bold text-slate-800">Belum ada jadwal piket</p>
              <p className="text-xs max-w-xs leading-relaxed">
                {canManage
                  ? programs.length === 0
                    ? 'Buat Program Kerja terlebih dahulu, lalu atur jadwal piket harian, mingguan, bulanan, atau tahunan.'
                    : 'Tekan "Atur Jadwal Piket" untuk menentukan petugas piket berdasarkan Program Kerja yang tersedia.'
                  : 'Jadwal piket Program Kerja yang diatur oleh Admin akan tampil di sini.'}
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {groupedPrograms.map((group) => {
                const firstFreq = group.items[0]?.frequency || 'harian';
                const meta = FREQ_META[firstFreq];
                const Icon = meta.icon;
                return (
                  <section
                    key={group.programId || group.programTitle}
                    className="rounded-[24px] border border-slate-200 bg-white overflow-hidden shadow-xs"
                  >
                    <div
                      className={`px-4 py-3.5 bg-gradient-to-r ${meta.gradient} text-white flex items-center justify-between gap-3`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                          <Icon className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-sm sm:text-base font-extrabold truncate">
                            {group.programTitle}
                          </h3>
                          <p className="text-[11px] text-white/85 truncate">
                            {group.sekbid} • {group.items.length} jadwal piket
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="p-3.5 sm:p-4 grid grid-cols-1 md:grid-cols-2 gap-3 bg-slate-50/50">
                      {group.items.map((schedule) => (
                        <PiketScheduleCard
                          key={schedule.id}
                          schedule={schedule}
                          isToday={isScheduleActiveToday(schedule, now)}
                          todayHoliday={todayHoliday}
                          canManage={canManage}
                          todayAttendanceMap={todayAttendanceMap}
                          currentProfile={profile}
                          onScanQr={setScanningSchedule}
                          onEdit={openEdit}
                          onAskDelete={(item) => setConfirmDelete({ kind: 'schedule', item })}
                          onOpenMyQr={onOpenMyQr}
                        />
                      ))}
                    </div>
                  </section>
                );
              })}
            </div>
          )}
        </>
      ) : viewMode === 'libur' ? (
        <div className="flex flex-col gap-4">
          {canManage && onAddHoliday && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!holidayDate || !holidayLabel.trim()) return;
                setSavingHoliday(true);
                try {
                  await onAddHoliday({ date: holidayDate, label: holidayLabel.trim() });
                  setHolidayLabel('');
                } finally {
                  setSavingHoliday(false);
                }
              }}
              className="rounded-2xl border border-rose-200 bg-rose-50/70 p-4 flex flex-col gap-3"
            >
              <div className="flex items-center gap-2 text-rose-700 font-extrabold text-sm">
                <CalendarOff className="w-4 h-4 shrink-0" />
                <span>Tambah Tanggal Hari Libur Piket</span>
              </div>
              <p className="text-[11.5px] text-rose-800/90 leading-snug">
                Pada tanggal yang ditandai libur, seluruh jadwal piket otomatis menampilkan status merah{' '}
                <b>&ldquo;TIDAK ADA PIKET HARI INI!&rdquo;</b> dan absensi QR diliburkan. Tanggal libur
                yang sudah lewat otomatis terhapus dari daftar dan penyimpanan.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <input
                  type="date"
                  required
                  min={todayStr}
                  value={holidayDate}
                  onChange={(e) => setHolidayDate(e.target.value)}
                  className="h-10 px-3 rounded-xl border border-rose-200 bg-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/30"
                />
                <input
                  type="text"
                  required
                  value={holidayLabel}
                  onChange={(e) => setHolidayLabel(e.target.value)}
                  placeholder="Keterangan (mis. Libur Semester / Tanggal Merah)"
                  className="sm:col-span-2 h-10 px-3 rounded-xl border border-rose-200 bg-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/30"
                />
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingHoliday}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold disabled:opacity-60"
                >
                  <Plus className="w-4 h-4" />
                  <span>{savingHoliday ? 'Menyimpan...' : 'Simpan Hari Libur'}</span>
                </button>
              </div>
            </form>
          )}

          <div className="rounded-2xl border border-slate-300 bg-slate-100/90 p-3.5 sm:p-4 flex items-center gap-3 relative overflow-hidden">
            <div
              aria-hidden="true"
              className="pointer-events-none select-none absolute right-4 top-1/2 -translate-y-1/2 -rotate-12 text-slate-400/25 font-black tracking-[0.25em] text-2xl sm:text-3xl uppercase"
            >
              LIBUR
            </div>
            <div className="w-10 h-10 rounded-xl bg-slate-200 text-slate-600 flex items-center justify-center shrink-0 relative z-10">
              <CalendarOff className="w-5 h-5" />
            </div>
            <div className="min-w-0 relative z-10">
              <p className="text-sm font-extrabold text-slate-800">Hari Minggu Otomatis Libur</p>
              <p className="text-[11.5px] text-slate-600 leading-snug mt-0.5">
                Setiap hari Minggu tidak ada jadwal piket dan absensi QR otomatis diliburkan tanpa perlu ditambahkan manual.
              </p>
            </div>
          </div>

          {piketHolidays.length === 0 ? (
            <div className="py-10 text-center flex flex-col items-center gap-2 text-slate-500 rounded-2xl border border-slate-200 bg-white">
              <CalendarOff className="w-10 h-10 text-rose-300" />
              <p className="text-sm font-bold text-slate-800">Belum ada tanggal hari libur</p>
              <p className="text-xs max-w-xs leading-relaxed">
                {canManage
                  ? 'Tambahkan tanggal merah atau hari libur sekolah agar status piket otomatis berubah.'
                  : 'Tanggal hari libur piket yang ditetapkan Admin akan tampil di sini.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {piketHolidays.map((h) => {
                const isTodayH = h.date === todayStr;
                return (
                  <div
                    key={h.id}
                    className={`rounded-2xl border p-4 flex items-center justify-between gap-3 ${
                      isTodayH
                        ? 'bg-rose-50 border-rose-400 shadow-xs'
                        : 'bg-white border-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                        <CalendarOff className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-extrabold text-rose-700 truncate">{h.label}</p>
                        <p className="text-xs text-slate-600 tabular-nums mt-0.5">
                          {formatDateID(h.date)}
                        </p>
                        {isTodayH && (
                          <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-rose-600 text-white text-[9.5px] font-black uppercase">
                            TIDAK ADA PIKET HARI INI!
                          </span>
                        )}
                      </div>
                    </div>
                    {canManage && onDeleteHoliday && (
                      <button
                        type="button"
                        onClick={() => setConfirmDelete({ kind: 'holiday', item: h })}
                        aria-label={`Hapus hari libur ${h.label}`}
                        className="p-2 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-600 shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* Attendance History (Strictly QR Verified) */
        <div className="rounded-2xl border border-slate-200 bg-white overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
              <tr>
                <th className="px-4 py-3 whitespace-nowrap">Petugas</th>
                <th className="px-4 py-3 whitespace-nowrap">Program &amp; Jadwal</th>
                <th className="px-4 py-3 whitespace-nowrap">Tanggal &amp; Jam</th>
                <th className="px-4 py-3 whitespace-nowrap">Status</th>
                {canManage && onDeletePiketAttendance && (
                  <th className="px-4 py-3 whitespace-nowrap text-right">Aksi</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleHistory.length === 0 ? (
                <tr>
                  <td
                    colSpan={canManage && onDeletePiketAttendance ? 5 : 4}
                    className="px-4 py-8 text-center text-slate-500 text-xs"
                  >
                    Belum ada riwayat absensi piket via scan QR.
                  </td>
                </tr>
              ) : (
                visibleHistory.map((rec) => (
                  <tr key={rec.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 whitespace-nowrap">
                      <p className="font-bold text-slate-900">{rec.memberName}</p>
                      <p className="text-[10.5px] text-slate-500 tabular-nums">{rec.nia}</p>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <p className="font-semibold text-slate-800">{rec.programTitle}</p>
                      <p className="text-[10.5px] text-slate-500">
                        {rec.slotLabel} • {FREQ_META[rec.frequency]?.label || rec.frequency}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-slate-600 tabular-nums whitespace-nowrap">
                      {formatDateID(rec.date)} • {rec.time}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-bold inline-flex items-center gap-1">
                        <QrCode className="w-3 h-3" />
                        Hadir (QR)
                      </span>
                    </td>
                    {canManage && onDeletePiketAttendance && (
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setConfirmDelete({ kind: 'attendance', item: rec })}
                          aria-label={`Hapus riwayat ${rec.memberName}`}
                          className="p-1.5 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Strict QR-Only Scanner Modal */}
      {scanningSchedule && (
        <PiketQrScannerModalV1
          schedule={scanningSchedule}
          todayStr={todayStr}
          piketAttendance={piketAttendance}
          onClose={() => setScanningSchedule(null)}
          onScanSubmit={onScanAttendanceQr}
        />
      )}

      {/* Compact Ya / Tidak Delete Confirmation */}
      <ConfirmDialog
        open={Boolean(confirmDelete)}
        title={
          confirmDelete?.kind === 'schedule'
            ? 'Hapus Jadwal Piket?'
            : confirmDelete?.kind === 'holiday'
              ? 'Hapus Tanggal Libur?'
              : 'Hapus Riwayat Absen?'
        }
        description={
          confirmDelete?.kind === 'schedule' ? (
            <>
              Yakin menghapus jadwal piket <b>{confirmDelete.item.slotLabel}</b> untuk program{' '}
              <b>{confirmDelete.item.programTitle}</b>?
            </>
          ) : confirmDelete?.kind === 'holiday' ? (
            <>
              Yakin menghapus hari libur <b>{confirmDelete.item.label}</b> (
              {formatDateID(confirmDelete.item.date)})?
            </>
          ) : confirmDelete ? (
            <>
              Yakin menghapus riwayat hadir piket <b>{confirmDelete.item.memberName}</b> pada{' '}
              <b>{formatDateID(confirmDelete.item.date)}</b>?
            </>
          ) : null
        }
        onCancel={() => setConfirmDelete(null)}
        onConfirm={async () => {
          if (!confirmDelete) return;
          const target = confirmDelete;
          setConfirmDelete(null);
          if (target.kind === 'schedule') {
            await onDeleteSchedule(target.item.id);
          } else if (target.kind === 'holiday' && onDeleteHoliday) {
            await onDeleteHoliday(target.item.id);
          } else if (target.kind === 'attendance' && onDeletePiketAttendance) {
            await onDeletePiketAttendance(target.item.id);
          }
        }}
      />
    </div>
  );
};
