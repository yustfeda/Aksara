import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Calendar as CalendarIcon,
  Pencil,
  Trash2,
  Repeat,
  Briefcase,
  X,
} from 'lucide-react';
import { formatDateID } from '../utils/format';
import { Mascot } from './Mascot';
import { ConfirmDialog } from './ConfirmDialog';
import type { AksaraCalendarSchedule, AksaraEvent, AksaraProgram } from '../types/aksara';

interface KalenderViewProps {
  events: AksaraEvent[];
  schedules: AksaraCalendarSchedule[];
  programs: AksaraProgram[];
  canManage: boolean;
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
}

interface DayItem {
  id: string;
  kind: 'schedule' | 'event' | 'proker' | 'kas';
  title: string;
  subtitle: string;
  badge: string;
  rawSchedule?: AksaraCalendarSchedule;
  progress?: number;
}

const WEEKDAYS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
const MONTHS = [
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

function toYmd(y: number, m: number, d: number): string {
  return `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

function parseYmd(val?: string): string | null {
  if (!val) return null;
  if (/^\d{4}-\d{2}-\d{2}/.test(val)) return val.slice(0, 10);
  const dt = new Date(val);
  if (Number.isNaN(dt.getTime())) return null;
  return toYmd(dt.getFullYear(), dt.getMonth(), dt.getDate());
}

/**
 * Monthly Calendar OSIS (v1)
 * Admin-created calendar dates are stored SEPARATELY in `calendar_schedules` and NEVER added to Events.
 */
export const KalenderView: React.FC<KalenderViewProps> = ({
  events,
  schedules,
  programs,
  canManage,
  onCreateSchedule,
  onUpdateSchedule,
  onDeleteSchedule,
}) => {
  const today = new Date();
  const todayStr = toYmd(today.getFullYear(), today.getMonth(), today.getDate());

  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [selectedDate, setSelectedDate] = useState(todayStr);

  // Inline create / edit form state for calendar-only schedules
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AksaraCalendarSchedule | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Jadwal OSIS');
  const [date, setDate] = useState(todayStr);
  const [endDate, setEndDate] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<AksaraCalendarSchedule | null>(null);

  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const firstDayOffset = (new Date(viewYear, viewMonth, 1).getDay() + 6) % 7;

  const scheduleByDate = useMemo(() => {
    const map = new Map<string, DayItem[]>();
    const pushItem = (dateKey: string, item: DayItem) => {
      const list = map.get(dateKey) || [];
      list.push(item);
      map.set(dateKey, list);
    };

    // 1. Admin Calendar-only Schedules (violet)
    for (const sc of schedules) {
      const sKey = parseYmd(sc.date);
      const eKey = parseYmd(sc.endDate) || sKey;
      if (!sKey || !eKey) continue;
      for (let d = 1; d <= daysInMonth; d++) {
        const key = toYmd(viewYear, viewMonth, d);
        if (key >= sKey && key <= eKey) {
          pushItem(key, {
            id: `sch_${sc.id}_${key}`,
            kind: 'schedule',
            title: sc.title,
            subtitle: sc.description || sc.category || 'Jadwal Kalender OSIS',
            badge: sc.category || 'Kalender',
            rawSchedule: sc,
          });
        }
      }
    }

    // 2. Read-only Events OSIS markers (blue)
    for (const ev of events) {
      const sKey = parseYmd(ev.startDate);
      const eKey = parseYmd(ev.endDate) || sKey;
      if (!sKey || !eKey) continue;
      for (let d = 1; d <= daysInMonth; d++) {
        const key = toYmd(viewYear, viewMonth, d);
        if (key >= sKey && key <= eKey) {
          pushItem(key, {
            id: `evt_${ev.id}_${key}`,
            kind: 'event',
            title: ev.title,
            subtitle: `${ev.location || '-'} • ${ev.sekbid || 'OSIS'}`,
            badge: 'Event',
          });
        }
      }
    }

    // 3. Program Kerja target dates & fixed recurring monthly Kas dates
    for (const pr of programs) {
      if (pr.syncToCalendar === false) continue;

      if (pr.isKasRecurring && (pr.recurringDays || []).length > 0) {
        for (const dayNum of pr.recurringDays || []) {
          if (dayNum >= 1 && dayNum <= daysInMonth) {
            const key = toYmd(viewYear, viewMonth, dayNum);
            pushItem(key, {
              id: `kas_${pr.id}_${key}`,
              kind: 'kas',
              title: pr.title,
              subtitle: `Jadwal tetap tiap tgl ${dayNum} • ${pr.sekbid}`,
              badge: 'Kas Tetap',
              progress: pr.progress,
            });
          }
        }
      } else if (pr.targetDate) {
        const pKey = parseYmd(pr.targetDate);
        if (pKey && pKey.startsWith(`${viewYear}-${String(viewMonth + 1).padStart(2, '0')}`)) {
          pushItem(pKey, {
            id: `prk_${pr.id}_${pKey}`,
            kind: 'proker',
            title: pr.title,
            subtitle: `${pr.sekbid} • Progres ${pr.progress}%`,
            badge: 'Proker',
            progress: pr.progress,
          });
        }
      }

      for (const act of pr.activities || []) {
        if (act.date) {
          const aKey = parseYmd(act.date);
          if (aKey && aKey.startsWith(`${viewYear}-${String(viewMonth + 1).padStart(2, '0')}`)) {
            pushItem(aKey, {
              id: `act_${pr.id}_${act.id}_${aKey}`,
              kind: 'proker',
              title: `${pr.title}: ${act.title}`,
              subtitle: act.done ? 'Terlaksana' : 'Belum terlaksana',
              badge: act.done ? 'Selesai' : 'Kegiatan',
              progress: pr.progress,
            });
          }
        }
      }
    }

    return map;
  }, [daysInMonth, events, programs, schedules, viewMonth, viewYear]);

  const selectedItems = scheduleByDate.get(selectedDate) || [];

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const openNewForm = () => {
    setEditing(null);
    setTitle('');
    setCategory('Jadwal OSIS');
    setDate(selectedDate || todayStr);
    setEndDate('');
    setDescription('');
    setFormOpen(true);
  };

  const openEditForm = (sc: AksaraCalendarSchedule) => {
    setEditing(sc);
    setTitle(sc.title);
    setCategory(sc.category || 'Jadwal OSIS');
    setDate(parseYmd(sc.date) || todayStr);
    setEndDate(parseYmd(sc.endDate) || '');
    setDescription(sc.description || '');
    setFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !date) return;
    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        category: category.trim() || 'Jadwal OSIS',
        date,
        endDate: endDate || date,
        description: description.trim(),
        color: 'violet' as const,
      };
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
      {/* Month Header & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={goPrevMonth}
            aria-label="Bulan sebelumnya"
            className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-700"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <h3 className="text-sm sm:text-base font-extrabold text-slate-900 min-w-[140px] text-center">
            {MONTHS[viewMonth]} {viewYear}
          </h3>
          <button
            type="button"
            onClick={goNextMonth}
            aria-label="Bulan berikutnya"
            className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-700"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setViewYear(today.getFullYear());
              setViewMonth(today.getMonth());
              setSelectedDate(todayStr);
            }}
            className="px-3 py-1.5 rounded-full bg-blue-50 text-[#1d4ed8] text-[11px] font-bold hover:bg-blue-100"
          >
            Hari Ini
          </button>
        </div>

        {canManage && (
          <button
            type="button"
            onClick={openNewForm}
            className="px-3.5 py-2 rounded-full bg-[#7c3aed] hover:bg-[#6d28d9] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Tambah Jadwal Kalender</span>
          </button>
        )}
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-3 text-[10.5px] sm:text-xs font-medium text-slate-600">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#7c3aed]" />
          Jadwal Kalender
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#1d4ed8]" />
          Event OSIS
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#057a55]" />
          Program Kerja
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#d97706]" />
          Uang Kas Bulanan
        </span>
      </div>

      {/* Calendar Grid */}
      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        <div className="grid grid-cols-7 bg-slate-50 border-b border-slate-200">
          {WEEKDAYS.map((wd) => (
            <div
              key={wd}
              className="py-2 text-center text-[10.5px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider"
            >
              {wd}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7">
          {Array.from({ length: firstDayOffset }).map((_, i) => (
            <div key={`empty-${i}`} className="h-12 sm:h-14 border-b border-r border-slate-100 bg-slate-50/40" />
          ))}

          {Array.from({ length: daysInMonth }).map((_, idx) => {
            const d = idx + 1;
            const key = toYmd(viewYear, viewMonth, d);
            const items = scheduleByDate.get(key) || [];
            const isSelected = key === selectedDate;
            const isToday = key === todayStr;

            const hasSchedule = items.some((x) => x.kind === 'schedule');
            const hasEvent = items.some((x) => x.kind === 'event');
            const hasProker = items.some((x) => x.kind === 'proker');
            const hasKas = items.some((x) => x.kind === 'kas');

            return (
              <button
                key={key}
                type="button"
                onClick={() => setSelectedDate(key)}
                className={`h-12 sm:h-14 p-1 border-b border-r border-slate-100 flex flex-col items-center justify-between transition-colors ${
                  isSelected
                    ? 'bg-violet-50 ring-2 ring-inset ring-[#7c3aed]'
                    : 'hover:bg-slate-50'
                }`}
              >
                <span
                  className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] sm:text-xs font-bold tabular-nums ${
                    isToday
                      ? 'bg-[#1d4ed8] text-white'
                      : isSelected
                        ? 'text-[#7c3aed]'
                        : 'text-slate-700'
                  }`}
                >
                  {d}
                </span>

                <div className="flex items-center gap-0.5 h-2">
                  {hasSchedule && <span className="w-1.5 h-1.5 rounded-full bg-[#7c3aed]" />}
                  {hasEvent && <span className="w-1.5 h-1.5 rounded-full bg-[#1d4ed8]" />}
                  {hasProker && <span className="w-1.5 h-1.5 rounded-full bg-[#057a55]" />}
                  {hasKas && <span className="w-1.5 h-1.5 rounded-full bg-[#d97706]" />}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Inline Add / Edit Form (calendar_schedules ONLY — never added to Event menu!) */}
      {formOpen && canManage && (
        <form
          onSubmit={handleSave}
          className="rounded-2xl border border-violet-200 bg-violet-50/40 p-4 flex flex-col gap-3"
        >
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-xs sm:text-sm font-extrabold text-slate-900">
                {editing ? 'Ubah Jadwal Kalender' : 'Tambah Jadwal Kalender Baru'}
              </h4>
              <p className="text-[10.5px] text-slate-500">
                Jadwal ini hanya tampil di Kalender OSIS (tidak masuk ke menu Event).
              </p>
            </div>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="p-1 rounded-full hover:bg-white text-slate-500"
              aria-label="Tutup form"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <input
            required
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Nama jadwal kalender"
            className="h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/30"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <input
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Label (mis. Rapat / Pengingat)"
              className="h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/30"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                required
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="h-10 px-2.5 rounded-xl border border-slate-200 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-violet-500/30"
              />
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="h-10 px-2.5 rounded-xl border border-slate-200 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-violet-500/30"
              />
            </div>
          </div>

          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Catatan singkat jadwal (opsional)..."
            className="p-3 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/30 resize-none"
          />

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="px-4 py-2 rounded-full bg-white border border-slate-200 text-xs font-semibold text-slate-700"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-full bg-[#7c3aed] hover:bg-[#6d28d9] text-white text-xs font-bold disabled:opacity-60"
            >
              {saving ? 'Menyimpan...' : editing ? 'Simpan Perubahan' : 'Simpan ke Kalender'}
            </button>
          </div>
        </form>
      )}

      {/* Selected Day Schedule List */}
      <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs sm:text-sm font-extrabold text-slate-900">
            Jadwal {formatDateID(selectedDate)}
          </p>
          <span className="text-[11px] font-semibold text-slate-500 tabular-nums">
            {selectedItems.length} item
          </span>
        </div>

        {selectedItems.length === 0 ? (
          <div className="py-5 flex flex-col items-center text-center gap-2 text-slate-500">
            <Mascot variant="confused" alt="Tidak ada jadwal" className="w-16 h-16" />
            <p className="text-xs">Belum ada jadwal pada tanggal ini.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {selectedItems.map((item) => (
              <div
                key={item.id}
                className="p-3 rounded-xl bg-white border border-slate-200 flex items-start justify-between gap-2"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        item.kind === 'schedule'
                          ? 'bg-violet-50 text-[#7c3aed]'
                          : item.kind === 'kas'
                            ? 'bg-amber-50 text-amber-700'
                            : item.kind === 'proker'
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-blue-50 text-blue-700'
                      }`}
                    >
                      {item.kind === 'kas' && <Repeat className="w-2.5 h-2.5" />}
                      {item.kind === 'proker' && <Briefcase className="w-2.5 h-2.5" />}
                      {(item.kind === 'event' || item.kind === 'schedule') && (
                        <CalendarIcon className="w-2.5 h-2.5" />
                      )}
                      {item.badge}
                    </span>
                    <p className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                      {item.title}
                    </p>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">{item.subtitle}</p>
                </div>

                {canManage && item.kind === 'schedule' && item.rawSchedule && (
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditForm(item.rawSchedule!)}
                      aria-label="Ubah jadwal"
                      className="p-1.5 rounded-full bg-slate-100 hover:bg-violet-50 text-slate-600 hover:text-[#7c3aed]"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(item.rawSchedule!)}
                      aria-label="Hapus jadwal"
                      className="p-1.5 rounded-full bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        title="Hapus Jadwal Kalender?"
        description={
          confirmDelete ? (
            <>
              Yakin menghapus jadwal <b>{confirmDelete.title}</b>?
            </>
          ) : null
        }
        onCancel={() => setConfirmDelete(null)}
        onConfirm={async () => {
          if (!confirmDelete) return;
          const id = confirmDelete.id;
          setConfirmDelete(null);
          await onDeleteSchedule(id);
        }}
      />
    </div>
  );
};
