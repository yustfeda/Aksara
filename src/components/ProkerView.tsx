import React, { useMemo, useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  Repeat,
  Calendar as CalendarIcon,
  CheckCircle2,
  Circle,
  X,
  ArrowLeft,
  ChevronRight,
} from 'lucide-react';
import { formatDateID } from '../utils/format';
import { Mascot } from './Mascot';
import { ConfirmDialog } from './ConfirmDialog';
import type { AksaraDivision, AksaraProgram } from '../types/aksara';

interface ProkerViewProps {
  divisions: AksaraDivision[];
  programs: AksaraProgram[];
  canManage: boolean;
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
}

const MONTH_DAYS = Array.from({ length: 31 }, (_, i) => i + 1);

/**
 * Program Kerja view (v1)
 * - Lists Program Kerja cards first with division summary & filter chips.
 * - NO manual +10% button: progress % updates STRICTLY from checklist activity completions.
 * - Clicking a Proker card opens its checklist detail panel (editable ONLY for Admin / appointed users).
 */
export const ProkerView: React.FC<ProkerViewProps> = ({
  divisions,
  programs,
  canManage,
  onCreateProgram,
  onUpdateProgram,
  onDeleteProgram,
  onToggleActivity,
  onAddActivity,
  onRemoveActivity,
}) => {
  const [selectedProkerId, setSelectedProkerId] = useState<string | null>(null);
  const [divFilter, setDivFilter] = useState<string>('ALL');
  const [confirmDelete, setConfirmDelete] = useState<
    | { kind: 'program'; id: string; title: string; clearSelected?: boolean }
    | { kind: 'activity'; programId: string; activityId: string; title: string }
    | null
  >(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AksaraProgram | null>(null);
  const [title, setTitle] = useState('');
  const [sekbid, setSekbid] = useState(divisions[0]?.name || 'Pengurus Inti OSIS');
  const [pic, setPic] = useState('');
  const [description, setDescription] = useState('');
  const [isKasRecurring, setIsKasRecurring] = useState(false);
  const [recurringDays, setRecurringDays] = useState<number[]>([5, 20]);
  const [targetDate, setTargetDate] = useState('');
  const [syncToCalendar, setSyncToCalendar] = useState(true);
  const [initialActivities, setInitialActivities] = useState<Array<{ title: string; date: string }>>([
    { title: '', date: '' },
  ]);
  const [saving, setSaving] = useState(false);

  // Activity input inside detail panel
  const [newActTitle, setNewActTitle] = useState('');
  const [newActDate, setNewActDate] = useState('');

  const allowedDivisionOptions = useMemo(() => {
    const names = Array.from(new Set(divisions.map((d) => d.name.trim()).filter(Boolean)));
    if (names.length > 0) return names;
    return ['Pengurus Inti OSIS'];
  }, [divisions]);

  const divisionNames = useMemo(() => {
    const set = new Set<string>();
    for (const d of divisions) {
      if (d.name.trim()) set.add(d.name.trim());
    }
    for (const p of programs) {
      if (p.sekbid?.trim()) set.add(p.sekbid.trim());
    }
    return Array.from(set);
  }, [divisions, programs]);

  const filteredPrograms = useMemo(
    () => (divFilter === 'ALL' ? programs : programs.filter((p) => p.sekbid === divFilter)),
    [divFilter, programs]
  );

  const selectedProker = useMemo(
    () => (selectedProkerId ? programs.find((p) => p.id === selectedProkerId) || null : null),
    [programs, selectedProkerId]
  );

  const toggleDay = (d: number) => {
    setRecurringDays((prev) =>
      prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d].sort((a, b) => a - b)
    );
  };

  const openNew = () => {
    setEditing(null);
    setTitle('');
    setSekbid(allowedDivisionOptions[0] || '');
    setPic('');
    setDescription('');
    setIsKasRecurring(false);
    setRecurringDays([5, 20]);
    setTargetDate('');
    setSyncToCalendar(true);
    setInitialActivities([{ title: '', date: '' }]);
    setFormOpen(true);
  };

  const openEdit = (p: AksaraProgram) => {
    setEditing(p);
    setTitle(p.title);
    setSekbid(p.sekbid || allowedDivisionOptions[0] || '');
    setPic(p.pic && p.pic !== '-' ? p.pic : '');
    setDescription(p.description || '');
    setIsKasRecurring(Boolean(p.isKasRecurring));
    setRecurringDays((p.recurringDays || []).length > 0 ? p.recurringDays! : [5, 20]);
    setTargetDate(p.targetDate ? p.targetDate.slice(0, 10) : '');
    setSyncToCalendar(p.syncToCalendar !== false);
    setFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      if (editing) {
        await onUpdateProgram(editing.id, {
          title,
          sekbid,
          pic,
          description,
          isKasRecurring,
          recurringDays,
          targetDate: isKasRecurring ? '' : targetDate,
          syncToCalendar,
        });
      } else {
        await onCreateProgram({
          title,
          sekbid,
          pic,
          description,
          isKasRecurring,
          recurringDays,
          targetDate: isKasRecurring ? '' : targetDate,
          syncToCalendar,
          activities: initialActivities.filter((a) => a.title.trim()),
        });
      }
      setFormOpen(false);
      setEditing(null);
    } finally {
      setSaving(false);
    }
  };

  const handleAddActivity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProker || !newActTitle.trim()) return;
    await onAddActivity(
      selectedProker.id,
      newActTitle.trim(),
      selectedProker.isKasRecurring ? '' : newActDate
    );
    setNewActTitle('');
    setNewActDate('');
  };

  // Detail View when a Proker card is clicked
  if (selectedProker) {
    const acts = selectedProker.activities || [];
    const doneCount = acts.filter((a) => a.done).length;

    return (
      <div className="flex flex-col gap-4 animate-aksara-in">
        <button
          type="button"
          onClick={() => setSelectedProkerId(null)}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1d4ed8] hover:underline self-start"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Daftar Program Kerja</span>
        </button>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 flex flex-col gap-3 shadow-xs">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-[#1d4ed8] text-[10.5px] font-bold">
                  {selectedProker.sekbid}
                </span>
                {selectedProker.isKasRecurring && (
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 text-[10.5px] font-bold inline-flex items-center gap-1">
                    <Repeat className="w-2.5 h-2.5" />
                    Kas Bulanan Tetap
                  </span>
                )}
              </div>
              <h3 className="text-base sm:text-lg font-extrabold text-slate-900 mt-1.5">
                {selectedProker.title}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {selectedProker.status === 'selesai' ? 'Selesai' : 'Berjalan'} • PIC: {selectedProker.pic || '-'}
              </p>
            </div>
            {canManage && (
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => openEdit(selectedProker)}
                  className="p-2 rounded-full bg-slate-100 hover:bg-blue-50 text-slate-600 hover:text-[#1d4ed8]"
                  aria-label="Ubah proker"
                >
                  <Pencil className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setConfirmDelete({
                      kind: 'program',
                      id: selectedProker.id,
                      title: selectedProker.title,
                      clearSelected: true,
                    })
                  }
                  className="p-2 rounded-full bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-600"
                  aria-label="Hapus proker"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          {selectedProker.description && (
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              {selectedProker.description}
            </p>
          )}

          {/* Auto Progress Bar (strictly checklist-based, no manual +10% button!) */}
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
            <div className="flex items-center justify-between text-xs font-bold mb-1.5">
              <span className="text-slate-700">
                Realisasi Kegiatan ({doneCount}/{acts.length} terlaksana)
              </span>
              <span
                className={`tabular-nums ${
                  selectedProker.progress >= 100 ? 'text-emerald-700' : 'text-[#1d4ed8]'
                }`}
              >
                {selectedProker.progress}%
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-slate-200 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  selectedProker.progress >= 100 ? 'bg-[#057a55]' : 'bg-[#1d4ed8]'
                }`}
                style={{ width: `${Math.min(100, Math.max(0, selectedProker.progress))}%` }}
              />
            </div>
            <p className="text-[10.5px] text-slate-500 mt-1.5">
              Persentase progres otomatis dihitung dari checklist kegiatan yang terlaksana.
            </p>
          </div>

          {/* Schedule meta */}
          {selectedProker.isKasRecurring && (selectedProker.recurringDays || []).length > 0 ? (
            <div className="flex items-center gap-1.5 flex-wrap text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
              <Repeat className="w-3.5 h-3.5 shrink-0" />
              <span>
                Jadwal tetap per bulan: tanggal{' '}
                <b>{(selectedProker.recurringDays || []).join(', ')}</b>
              </span>
            </div>
          ) : selectedProker.targetDate ? (
            <div className="inline-flex items-center gap-1.5 text-xs text-slate-600">
              <CalendarIcon className="w-3.5 h-3.5 text-[#057a55]" />
              <span>Target: {formatDateID(selectedProker.targetDate)}</span>
            </div>
          ) : null}

          {/* Checklist Activities */}
          <div className="pt-2 border-t border-slate-100 flex flex-col gap-2">
            <p className="text-xs font-bold text-slate-800">
              Daftar Kegiatan ({acts.length})
            </p>

            {acts.length === 0 ? (
              <p className="text-xs text-slate-400 italic py-2">
                {canManage
                  ? 'Belum ada kegiatan. Tambahkan kegiatan di bawah agar progres otomatis terhitung.'
                  : 'Belum ada rincian kegiatan untuk program kerja ini.'}
              </p>
            ) : (
              <div className="flex flex-col gap-2">
                {acts.map((act) => (
                  <div
                    key={act.id}
                    className={`px-3 py-2.5 rounded-xl border flex items-center justify-between gap-2 transition-colors ${
                      act.done
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                        : 'bg-slate-50 border-slate-200 text-slate-800'
                    }`}
                  >
                    {canManage ? (
                      <button
                        type="button"
                        onClick={() => void onToggleActivity(selectedProker.id, act.id)}
                        className="flex items-center gap-2.5 min-w-0 flex-1 text-left"
                      >
                        {act.done ? (
                          <CheckCircle2 className="w-4.5 h-4.5 text-[#057a55] shrink-0" />
                        ) : (
                          <Circle className="w-4.5 h-4.5 text-slate-400 shrink-0" />
                        )}
                        <div className="min-w-0">
                          <p
                            className={`text-xs sm:text-sm font-semibold truncate ${
                              act.done ? 'line-through opacity-80' : ''
                            }`}
                          >
                            {act.title}
                          </p>
                          <p className="text-[10.5px] opacity-75">
                            {act.done ? 'Terlaksana' : 'Belum terlaksana'}
                            {act.date ? ` • ${formatDateID(act.date)}` : ''}
                          </p>
                        </div>
                      </button>
                    ) : (
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        {act.done ? (
                          <CheckCircle2 className="w-4.5 h-4.5 text-[#057a55] shrink-0" />
                        ) : (
                          <Circle className="w-4.5 h-4.5 text-slate-300 shrink-0" />
                        )}
                        <div className="min-w-0">
                          <p className={`text-xs sm:text-sm font-semibold truncate ${act.done ? 'line-through opacity-80' : ''}`}>
                            {act.title}
                          </p>
                          <p className="text-[10.5px] opacity-75">
                            {act.done ? 'Terlaksana' : 'Belum terlaksana'}
                            {act.date ? ` • ${formatDateID(act.date)}` : ''}
                          </p>
                        </div>
                      </div>
                    )}

                    {canManage && (
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmDelete({
                            kind: 'activity',
                            programId: selectedProker.id,
                            activityId: act.id,
                            title: act.title,
                          })
                        }
                        aria-label="Hapus kegiatan"
                        className="p-1.5 rounded-full hover:bg-rose-100 text-slate-400 hover:text-rose-600 shrink-0"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Add Activity Form (Strictly Admin / appointed users only) */}
            {canManage && (
              <form onSubmit={handleAddActivity} className="mt-2 flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  required
                  value={newActTitle}
                  onChange={(e) => setNewActTitle(e.target.value)}
                  placeholder="Tambah kegiatan baru..."
                  className="flex-1 h-10 px-3 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                />
                {!selectedProker.isKasRecurring && (
                  <input
                    type="date"
                    value={newActDate}
                    onChange={(e) => setNewActDate(e.target.value)}
                    className="h-10 px-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                  />
                )}
                <button
                  type="submit"
                  className="h-10 px-4 rounded-xl bg-[#057a55] hover:bg-[#046c4e] text-white text-xs font-bold shrink-0"
                >
                  + Kegiatan
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Top Action Button (matches Screenshot 134417) */}
      {canManage && (
        <button
          type="button"
          onClick={openNew}
          className="w-full h-12 rounded-full bg-[#058c73] hover:bg-[#04745f] text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-sm transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Program Kerja Baru</span>
        </button>
      )}

      {/* Overall & Per-Division Progress Graph (Visible to all users) */}
      {divisionNames.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h4 className="text-xs sm:text-sm font-extrabold text-slate-900">
                Grafik Progres Program Kerja per Divisi
              </h4>
              <p className="text-[11px] text-slate-500">
                Mengikuti divisi pada Struktur Organisasi ({divisions.length || divisionNames.length} divisi)
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-[#057a55] text-xs font-extrabold tabular-nums shrink-0">
              {programs.length
                ? Math.round(programs.reduce((s, p) => s + (p.progress || 0), 0) / programs.length)
                : 0}
              % Rata-rata
            </span>
          </div>

          <div className="flex flex-col gap-2.5">
            {divisionNames.map((name) => {
              const items = programs.filter((p) => p.sekbid === name);
              const done = items.filter((p) => p.progress >= 100).length;
              const avg = items.length
                ? Math.round(items.reduce((s, p) => s + p.progress, 0) / items.length)
                : 0;
              return (
                <div key={name} className="flex flex-col gap-1">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-bold text-slate-800 truncate">{name}</span>
                    <span className="text-slate-500 tabular-nums shrink-0">
                      {done}/{items.length} selesai • <b className="text-[#057a55]">{avg}%</b>
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        avg >= 100
                          ? 'bg-[#057a55]'
                          : avg >= 50
                            ? 'bg-gradient-to-r from-[#1d4ed8] to-[#058c73]'
                            : 'bg-[#1d4ed8]'
                      }`}
                      style={{ width: `${Math.min(100, Math.max(0, avg))}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Division Filter Chips */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
        <button
          type="button"
          onClick={() => setDivFilter('ALL')}
          className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
            divFilter === 'ALL'
              ? 'bg-[#d7f7ee] text-[#057a55] border border-emerald-200'
              : 'bg-white border border-slate-200 text-slate-600'
          }`}
        >
          Semua ({programs.length})
        </button>
        {divisionNames.map((name) => {
          const count = programs.filter((p) => p.sekbid === name).length;
          return (
            <button
              key={name}
              type="button"
              onClick={() => setDivFilter(name)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                divFilter === name
                  ? 'bg-[#d7f7ee] text-[#057a55] border border-emerald-200'
                  : 'bg-white border border-slate-200 text-slate-600'
              }`}
            >
              {name} ({count})
            </button>
          );
        })}
      </div>

      {/* Add / Edit Program Form */}
      {formOpen && canManage && (
        <form
          onSubmit={handleSave}
          className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4 flex flex-col gap-3"
        >
          <div className="flex items-center justify-between">
            <h4 className="text-xs sm:text-sm font-extrabold text-slate-900">
              {editing ? 'Edit Program Kerja' : 'Buat Program Kerja Baru'}
            </h4>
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
            placeholder="Nama program kerja"
            className="h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <select
              required
              value={sekbid}
              onChange={(e) => setSekbid(e.target.value)}
              aria-label="Pilih Seksi Bidang / Divisi"
              className="h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
            >
              {allowedDivisionOptions.map((divName) => (
                <option key={divName} value={divName}>
                  {divName}
                </option>
              ))}
              {editing && sekbid && !allowedDivisionOptions.includes(sekbid) && (
                <option value={sekbid}>{sekbid} (arsip)</option>
              )}
            </select>
            <input
              type="text"
              value={pic}
              onChange={(e) => setPic(e.target.value)}
              placeholder="Penanggung jawab (PIC)"
              className="h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
            />
          </div>

          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Deskripsi singkat program kerja..."
            className="p-3 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30 resize-none"
          />

          <label className="flex items-center gap-2.5 text-xs font-semibold text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={isKasRecurring}
              onChange={(e) => setIsKasRecurring(e.target.checked)}
              className="rounded accent-amber-600 w-4 h-4"
            />
            <span>Program Uang Kas (tanggal tetap per bulan, bisa 2x / 3x dst.)</span>
          </label>

          {isKasRecurring ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 flex flex-col gap-2">
              <p className="text-[11px] font-bold text-amber-800">
                Pilih Tanggal Tetap Setiap Bulan ({recurringDays.length}x / bulan)
              </p>
              <div className="grid grid-cols-7 sm:grid-cols-11 gap-1">
                {MONTH_DAYS.map((day) => {
                  const active = recurringDays.includes(day);
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => toggleDay(day)}
                      className={`h-7 rounded-lg text-[11px] font-bold transition-colors ${
                        active
                          ? 'bg-[#d97706] text-white'
                          : 'bg-white border border-amber-200 text-slate-700 hover:bg-amber-100'
                      }`}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Target Tanggal Pelaksanaan
              </label>
              <input
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
              />
            </div>
          )}

          <label className="flex items-center gap-2.5 text-xs font-semibold text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={syncToCalendar}
              onChange={(e) => setSyncToCalendar(e.target.checked)}
              className="rounded accent-[#057a55] w-4 h-4"
            />
            <span>Sinkronkan otomatis ke Kalender OSIS</span>
          </label>

          {!editing && (
            <div className="flex flex-col gap-2 pt-2 border-t border-emerald-200/70">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-bold text-slate-700">
                  Daftar Kegiatan Awal (opsional)
                </p>
                <button
                  type="button"
                  onClick={() => setInitialActivities((prev) => [...prev, { title: '', date: '' }])}
                  className="text-[11px] font-bold text-[#057a55] hover:underline"
                >
                  + Baris Kegiatan
                </button>
              </div>
              {initialActivities.map((row, idx) => (
                <div key={idx} className="flex gap-2">
                  <input
                    type="text"
                    value={row.title}
                    onChange={(e) =>
                      setInitialActivities((prev) =>
                        prev.map((r, i) => (i === idx ? { ...r, title: e.target.value } : r))
                      )
                    }
                    placeholder={`Kegiatan ${idx + 1}`}
                    className="flex-1 h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs"
                  />
                  {!isKasRecurring && (
                    <input
                      type="date"
                      value={row.date}
                      onChange={(e) =>
                        setInitialActivities((prev) =>
                          prev.map((r, i) => (i === idx ? { ...r, date: e.target.value } : r))
                        )
                      }
                      className="h-9 px-2 rounded-lg border border-slate-200 bg-white text-[11px]"
                    />
                  )}
                </div>
              ))}
            </div>
          )}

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
              className="px-4 py-2 rounded-full bg-[#057a55] hover:bg-[#046c4e] text-white text-xs font-bold disabled:opacity-60"
            >
              {saving ? 'Menyimpan...' : editing ? 'Simpan Perubahan' : 'Simpan Program'}
            </button>
          </div>
        </form>
      )}

      {/* Program Kerja List Cards (tap a card to open its checklist detail!) */}
      {filteredPrograms.length === 0 ? (
        <div className="py-10 text-center flex flex-col items-center gap-2 text-slate-500">
          <Mascot variant="confused" alt="Belum ada data program kerja" className="w-24 h-24" />
          <p className="text-sm font-semibold text-slate-800">Belum ada program kerja</p>
          <p className="text-xs max-w-xs">
            {canManage
              ? 'Ketuk "Tambah Program Kerja Baru" untuk membuat program kerja dan jadwal kas bulanan.'
              : 'Data program kerja OSIS akan tampil di sini.'}
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {filteredPrograms.map((p) => {
            const acts = p.activities || [];
            const doneCount = acts.filter((a) => a.done).length;
            return (
              <div
                key={p.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs hover:border-blue-300 transition-all cursor-pointer"
                onClick={() => setSelectedProkerId(p.id)}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-[#1d4ed8] text-[10.5px] font-bold">
                        {p.sekbid}
                      </span>
                      {p.isKasRecurring && (
                        <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 text-[10.5px] font-bold inline-flex items-center gap-1">
                          <Repeat className="w-2.5 h-2.5" />
                          Kas Bulanan
                        </span>
                      )}
                    </div>
                    <h4 className="text-sm sm:text-base font-bold text-slate-900 mt-1.5">
                      {p.title}
                    </h4>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {p.status === 'selesai' ? 'Selesai' : 'Berjalan'} • {p.progress}% • PIC: {p.pic || '-'}
                    </p>
                  </div>

                  {canManage ? (
                    <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => openEdit(p)}
                        aria-label="Ubah proker"
                        className="p-1.5 rounded-full bg-slate-100 hover:bg-blue-50 text-[#1d4ed8]"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmDelete({
                            kind: 'program',
                            id: p.id,
                            title: p.title,
                          })
                        }
                        aria-label="Hapus proker"
                        className="p-1.5 rounded-full bg-slate-100 hover:bg-rose-50 text-rose-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <ChevronRight className="w-4 h-4 text-slate-400 shrink-0 mt-1" />
                  )}
                </div>

                {/* Progress Bar */}
                <div className="mt-3 h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      p.progress >= 100 ? 'bg-[#057a55]' : 'bg-[#058c73]'
                    }`}
                    style={{ width: `${Math.min(100, Math.max(0, p.progress))}%` }}
                  />
                </div>

                <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500">
                  <span>
                    {acts.length > 0
                      ? `${doneCount}/${acts.length} kegiatan terlaksana`
                      : canManage
                        ? 'Ketuk untuk tambah kegiatan'
                        : 'Ketuk untuk lihat rincian'}
                  </span>
                  <span className="font-bold text-[#1d4ed8] inline-flex items-center gap-0.5">
                    {canManage ? 'Kelola Checklist' : 'Lihat Progres'}
                    <ChevronRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        title={confirmDelete?.kind === 'program' ? 'Hapus Program Kerja?' : 'Hapus Kegiatan?'}
        description={
          confirmDelete ? (
            <>
              Yakin menghapus <b>{confirmDelete.title}</b>?
            </>
          ) : null
        }
        onCancel={() => setConfirmDelete(null)}
        onConfirm={async () => {
          if (!confirmDelete) return;
          const target = confirmDelete;
          setConfirmDelete(null);
          if (target.kind === 'program') {
            await onDeleteProgram(target.id);
            if (target.clearSelected) setSelectedProkerId(null);
          } else {
            await onRemoveActivity(target.programId, target.activityId);
          }
        }}
      />
    </div>
  );
};
