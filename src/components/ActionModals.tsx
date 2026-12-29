import React, { useEffect, useMemo, useState } from 'react';
import {
  X,
  Download,
  Search,
  HelpCircle,
  CheckCircle2,
  Camera,
  Image as ImageIcon,
  Upload,
} from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import { downloadCSV, formatDateID, toImageSrc } from '../utils/format';
import { Mascot } from './Mascot';
import { AvatarCircle } from './AvatarCircle';
import { KalenderView } from './KalenderView';
import { ProkerView } from './ProkerView';
import type { UserPermissions } from '../hooks/useAksaraStore';
import type {
  AksaraAnnouncement,
  AksaraAttendance,
  AksaraBanner,
  AksaraCalendarSchedule,
  AksaraDivision,
  AksaraEvent,
  AksaraKasTransaction,
  AksaraProgram,
  AksaraSettings,
  MemberProfile,
  QuickModalType,
} from '../types/aksara';

interface ActionModalsProps {
  activeModal: QuickModalType;
  onClose: () => void;
  profile: MemberProfile | null;
  permissions: UserPermissions;
  events: AksaraEvent[];
  calendarSchedules?: AksaraCalendarSchedule[];
  banners?: AksaraBanner[];
  attendance: AksaraAttendance[];
  programs: AksaraProgram[];
  divisions?: AksaraDivision[];
  members: MemberProfile[];
  orgConfig?: AksaraSettings['orgConfig'];
  editingEvent?: AksaraEvent | null;
  editingInfo?: AksaraAnnouncement | null;
  editingKas?: AksaraKasTransaction | null;
  onSubmitAspiration: (p: { message: string; category: string; isAnonymous: boolean; title?: string }) => Promise<void>;
  onSubmitQuote: (text: string) => Promise<void>;
  onCreateEvent: (p: { title: string; description: string; startDate: string; endDate?: string; location: string; sekbid: string; status?: AksaraEvent['status']; bannerId?: string; bannerBase64?: string }) => Promise<void>;
  onUpdateEvent: (id: string, p: { title: string; description: string; startDate: string; endDate?: string; location: string; sekbid: string; status?: AksaraEvent['status']; bannerId?: string; bannerBase64?: string }) => Promise<void>;
  onCreateSchedule: (p: { title: string; description: string; date: string; endDate?: string; category?: string; color?: AksaraCalendarSchedule['color'] }) => Promise<void>;
  onUpdateSchedule: (id: string, p: { title: string; description: string; date: string; endDate?: string; category?: string; color?: AksaraCalendarSchedule['color'] }) => Promise<void>;
  onDeleteSchedule: (id: string) => Promise<void>;
  onCreateProgram: (p: { title: string; sekbid: string; pic?: string; description?: string; isKasRecurring: boolean; recurringDays: number[]; targetDate?: string; syncToCalendar?: boolean; activities?: Array<{ title: string; date?: string }> }) => Promise<void>;
  onUpdateProgram: (id: string, p: { title: string; sekbid: string; pic?: string; description?: string; isKasRecurring: boolean; recurringDays: number[]; targetDate?: string; syncToCalendar?: boolean }) => Promise<void>;
  onDeleteProgram: (id: string) => Promise<void>;
  onToggleActivity: (programId: string, activityId: string) => Promise<void>;
  onAddActivity: (programId: string, title: string, date?: string) => Promise<void>;
  onRemoveActivity: (programId: string, activityId: string) => Promise<void>;
  onCreateAnnouncement: (p: { title: string; content: string; category: string; isPinned?: boolean }) => Promise<void>;
  onUpdateAnnouncement: (id: string, p: { title: string; content: string; category: string; isPinned?: boolean }) => Promise<void>;
  onAddKas: (p: { title: string; type: 'masuk' | 'keluar'; amount: number; category: string; notes?: string }) => Promise<void>;
  onUpdateKas: (id: string, p: { title: string; type: 'masuk' | 'keluar'; amount: number; category: string }) => Promise<void>;
  onUpdateProfile: (updates: Partial<MemberProfile>) => Promise<void>;
  onUploadPhoto: (file: File) => Promise<string | null>;
  onLogin: (identifier: string, password: string) => Promise<void>;
  onRegister: (
    email: string,
    password: string,
    name: string,
    extra?: { username?: string; regCode?: string }
  ) => Promise<void>;
}

export const ActionModals: React.FC<ActionModalsProps> = ({
  activeModal,
  onClose,
  profile,
  permissions,
  events,
  calendarSchedules = [],
  banners = [],
  attendance,
  programs,
  divisions = [],
  members,
  orgConfig,
  editingEvent = null,
  editingInfo = null,
  editingKas = null,
  onSubmitAspiration,
  onSubmitQuote,
  onCreateEvent,
  onUpdateEvent,
  onCreateSchedule,
  onUpdateSchedule,
  onDeleteSchedule,
  onCreateProgram,
  onUpdateProgram,
  onDeleteProgram,
  onToggleActivity,
  onAddActivity,
  onRemoveActivity,
  onCreateAnnouncement,
  onUpdateAnnouncement,
  onAddKas,
  onUpdateKas,
  onUpdateProfile,
  onUploadPhoto,
  onLogin,
  onRegister,
}) => {
  const [aspTitle, setAspTitle] = useState('');
  const [aspMsg, setAspMsg] = useState('');
  const [aspCat, setAspCat] = useState('Fasilitas Sekolah');
  const [aspAnon, setAspAnon] = useState(false);

  const [quoteText, setQuoteText] = useState('');

  const [evTitle, setEvTitle] = useState('');
  const [evDesc, setEvDesc] = useState('');
  const [evStart, setEvStart] = useState(() => new Date().toISOString().slice(0, 10));
  const [evLoc, setEvLoc] = useState('Aula Sekolah');
  const [evSekbid, setEvSekbid] = useState('OSIS Inti');
  const [evStatus, setEvStatus] = useState<AksaraEvent['status']>('akan_datang');
  const [evBannerId, setEvBannerId] = useState('');
  const [evBannerBase64, setEvBannerBase64] = useState('');

  const [infoTitle, setInfoTitle] = useState('');
  const [infoContent, setInfoContent] = useState('');
  const [infoCat, setInfoCat] = useState('Pengumuman');
  const [infoPin, setInfoPin] = useState(false);

  const [kasTitle, setKasTitle] = useState('');
  const [kasType, setKasType] = useState<'masuk' | 'keluar'>('masuk');
  const [kasAmount, setKasAmount] = useState('');
  const [kasCat, setKasCat] = useState('Iuran Anggota');

  useEffect(() => {
    if (activeModal === 'buat-event') {
      if (editingEvent) {
        setEvTitle(editingEvent.title);
        setEvDesc(editingEvent.description || '');
        setEvStart(editingEvent.startDate ? editingEvent.startDate.slice(0, 10) : new Date().toISOString().slice(0, 10));
        setEvLoc(editingEvent.location || 'Aula Sekolah');
        setEvSekbid(editingEvent.sekbid || 'OSIS Inti');
        setEvStatus(editingEvent.status || 'akan_datang');
        setEvBannerId(editingEvent.bannerId || '');
        setEvBannerBase64(editingEvent.bannerUrl || '');
      } else {
        setEvTitle('');
        setEvDesc('');
        setEvStart(new Date().toISOString().slice(0, 10));
        setEvLoc('Aula Sekolah');
        setEvSekbid('OSIS Inti');
        setEvStatus('akan_datang');
        setEvBannerId('');
        setEvBannerBase64('');
      }
    }
    if (activeModal === 'buat-info') {
      if (editingInfo) {
        setInfoTitle(editingInfo.title);
        setInfoContent(editingInfo.content || '');
        setInfoCat(editingInfo.category || 'Pengumuman');
        setInfoPin(Boolean(editingInfo.isPinned));
      } else {
        setInfoTitle('');
        setInfoContent('');
        setInfoCat('Pengumuman');
        setInfoPin(false);
      }
    }
    if (activeModal === 'tambah-kas') {
      if (editingKas) {
        setKasTitle(editingKas.title);
        setKasType(editingKas.type);
        setKasAmount(String(editingKas.amount));
        setKasCat(editingKas.category || 'Kas OSIS');
      } else {
        setKasTitle('');
        setKasType('masuk');
        setKasAmount('');
        setKasCat('Iuran Anggota');
      }
    }
  }, [activeModal, editingEvent, editingInfo, editingKas]);

  const [profName, setProfName] = useState(profile?.name || '');
  const [profRole, setProfRole] = useState(profile?.role || '');
  const [profNip, setProfNip] = useState(profile?.nip || '-');
  const [profMotto, setProfMotto] = useState(profile?.motto || '');
  const [profKelas, setProfKelas] = useState(profile?.kelas || '-');

  useEffect(() => {
    if (activeModal === 'edit-profil' && profile) {
      setProfName(profile.name);
      setProfRole(profile.role);
      setProfNip(profile.nip);
      setProfMotto(profile.motto);
      setProfKelas(profile.kelas || '-');
    }
  }, [activeModal, profile]);

  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [authName, setAuthName] = useState('');
  const [authUsername, setAuthUsername] = useState('');
  const [authIdentifier, setAuthIdentifier] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authRegCode, setAuthRegCode] = useState('');
  const [authPass, setAuthPass] = useState('');
  const [authErr, setAuthErr] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const [absenSearch, setAbsenSearch] = useState('');
  const [absenFilter, setAbsenFilter] = useState<'semua' | 'hadir' | 'tidak_hadir'>('semua');

  const myAttendance = useMemo(() => {
    if (!profile) return [];
    const uid = (profile.uid || '').trim();
    const nia = (profile.nia || '').trim().toLowerCase();
    const name = (profile.name || '').trim().toLowerCase();
    return attendance.filter((a) => {
      if (uid && a.memberId && a.memberId === uid) return true;
      if (nia && nia !== '-' && (a.nia || '').trim().toLowerCase() === nia) return true;
      if (name && (a.memberName || '').trim().toLowerCase() === name) return true;
      return false;
    });
  }, [attendance, profile]);

  const filteredAbsen = useMemo(() => {
    const q = absenSearch.trim().toLowerCase();
    return myAttendance.filter((a) => {
      if (absenFilter === 'hadir' && a.status !== 'hadir') return false;
      if (absenFilter === 'tidak_hadir' && a.status === 'hadir') return false;
      if (!q) return true;
      return (
        a.memberName.toLowerCase().includes(q) ||
        a.nia.toLowerCase().includes(q) ||
        a.eventTitle.toLowerCase().includes(q)
      );
    });
  }, [absenFilter, absenSearch, myAttendance]);

  if (!activeModal) return null;

  const isWide =
    activeModal === 'absen' ||
    activeModal === 'struktur' ||
    activeModal === 'proker' ||
    activeModal === 'kalender';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-sm p-0 sm:p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className={`w-full ${
          isWide ? 'sm:max-w-3xl' : 'sm:max-w-lg'
        } max-h-[88vh] bg-white rounded-t-[28px] sm:rounded-[28px] shadow-2xl flex flex-col overflow-hidden animate-aksara-in`}
      >
        <div className="sm:hidden w-10 h-1.5 bg-slate-200 rounded-full mx-auto mt-2.5 shrink-0" />

        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3 shrink-0">
          <h2 className="text-lg font-bold text-slate-900 truncate">
            {activeModal === 'panduan' && 'Panduan Menu AKSARA'}
            {activeModal === 'proker' && 'Program Kerja & Progres Divisi'}
            {activeModal === 'kalender' && 'Kalender Agenda OSIS'}
            {activeModal === 'struktur' && 'Struktur Pengurus OSIS'}
            {activeModal === 'absen' && 'Rekap Absen Acara OSIS (Tabel)'}
            {activeModal === 'auth' &&
              (authMode === 'login' ? 'Masuk Akun AKSARA' : 'Daftar Akun Baru')}
            {activeModal === 'tulis-aspirasi' && 'Sampaikan Aspirasimu'}
            {activeModal === 'tulis-kata' && 'Tulis Kata-Kata Semangat'}
            {activeModal === 'buat-event' && (editingEvent ? 'Edit Event OSIS' : 'Buat Event OSIS Baru')}
            {activeModal === 'buat-info' && (editingInfo ? 'Edit Pengumuman' : 'Buat Pengumuman Baru')}
            {activeModal === 'tambah-kas' && (editingKas ? 'Edit Transaksi Kas' : 'Catat Transaksi Kas OSIS')}
            {activeModal === 'edit-profil' && 'Edit Profil Anggota'}
            {activeModal === 'qr-modal' && 'QR Code Absensi E-KTA'}
          </h2>
          <button
            onClick={onClose}
            aria-label="Tutup"
            className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto flex-1">
          {activeModal === 'panduan' && (
            <div className="flex flex-col gap-3 text-sm text-slate-700">
              <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-blue-50/70">
                <Mascot
                  variant="confused"
                  alt="Panduan Menu AKSARA"
                  className="w-16 h-16 shrink-0"
                />
                <p className="text-xs sm:text-sm text-slate-700 leading-snug">
                  Semua informasi di portal AKSARA terhubung langsung dan diperbarui otomatis bersama aplikasi OSIS.
                </p>
              </div>
              {[
                ['Beranda', 'Ringkasan event aktif, pengumuman, saldo kas OSIS, ayat pilihan, dan menu cepat.'],
                ['Event & Proker', 'Pantau jadwal agenda multi-hari, hitung mundur otomatis, dan gabung kepanitiaan.'],
                ['Info & Kas', 'Baca pengumuman resmi, kirim aspirasi siswa (bisa anonim), dan cek transparansi kas & rapat.'],
                ["Al-Qur'an Digital", 'Mushaf lengkap 114 surah dengan teks Arab, latin, terjemahan Indonesia, favorit, dan murottal.'],
                ['E-KTA Anggota', 'Kartu identitas resmi digital 3D yang bisa dibalik, dilengkapi QR absensi & unduh PNG HD.'],
              ].map(([title, desc]) => (
                <div key={title} className="p-3.5 rounded-2xl bg-slate-50 flex items-start gap-3">
                  <HelpCircle className="w-5 h-5 text-[#057a55] shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-slate-900">{title}</p>
                    <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{desc}</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeModal === 'proker' && (
            <ProkerView
              divisions={divisions}
              programs={programs}
              canManage={permissions.canManageEvents}
              onCreateProgram={onCreateProgram}
              onUpdateProgram={onUpdateProgram}
              onDeleteProgram={onDeleteProgram}
              onToggleActivity={onToggleActivity}
              onAddActivity={onAddActivity}
              onRemoveActivity={onRemoveActivity}
            />
          )}

          {activeModal === 'kalender' && (
            <KalenderView
              events={events}
              schedules={calendarSchedules}
              programs={programs}
              canManage={permissions.canManageEvents}
              onCreateSchedule={onCreateSchedule}
              onUpdateSchedule={onUpdateSchedule}
              onDeleteSchedule={onDeleteSchedule}
            />
          )}

          {activeModal === 'struktur' && (
            <div className="flex flex-col gap-3">
              {orgConfig?.pembinaName && (
                <div className="p-4 rounded-2xl bg-gradient-to-r from-[#eef2ff] to-[#e0f5ec] border border-blue-100 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#1d4ed8]">
                      {orgConfig.pembinaTitle || 'Pembina OSIS'}
                    </p>
                    <p className="text-base font-extrabold text-slate-900 mt-0.5">
                      {orgConfig.pembinaName}
                    </p>
                  </div>
                </div>
              )}

              {members.length === 0 ? (
                <div className="py-8 text-center flex flex-col items-center gap-2 text-slate-500">
                  <Mascot
                    variant="confused"
                    alt="Data struktur kosong"
                    className="w-24 h-24 drop-shadow-sm"
                  />
                  <p className="text-sm font-semibold text-slate-800">Data pengurus belum dimuat</p>
                  <p className="text-xs max-w-xs">Daftar anggota OSIS akan tampil di sini setelah tersedia.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {members.map((m) => (
                    <div key={m.uid} className="p-4 rounded-2xl border border-slate-200 flex items-center gap-3">
                      <AvatarCircle
                        src={m.photoURL}
                        name={m.name}
                        className="w-12 h-12 border border-slate-200"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900 truncate">{m.name}</p>
                        <p className="text-xs text-violet-700 font-semibold truncate">{m.role}</p>
                        <p className="text-[11px] text-slate-500 tabular-nums">
                          {m.nia}{m.kelas && m.kelas !== '-' ? ` • ${m.kelas}` : ''}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeModal === 'absen' && (
            <div className="flex flex-col gap-4">
              <div className="px-3.5 py-2.5 rounded-2xl bg-blue-50 border border-blue-100 text-xs text-blue-900">
                Menampilkan riwayat absensi khusus akun <b>{profile?.name || 'Anda'}</b>.
              </div>
              <div className="flex flex-wrap items-center gap-2 justify-between">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={absenSearch}
                    onChange={(e) => setAbsenSearch(e.target.value)}
                    placeholder="Cari nama event..."
                    className="w-full h-10 pl-10 pr-3 rounded-xl border border-slate-200 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                  />
                </div>
                <div className="flex items-center gap-1.5">
                  {(
                    [
                      ['semua', 'Semua'],
                      ['hadir', 'Hadir'],
                      ['tidak_hadir', 'Tidak Hadir'],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      onClick={() => setAbsenFilter(id)}
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold ${
                        absenFilter === id
                          ? 'bg-[#1d4ed8] text-white'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                  <button
                    onClick={() =>
                      downloadCSV(
                        'rekap-absen-aksara.csv',
                        ['Nama', 'NIA', 'Event', 'Tanggal', 'Waktu', 'Status'],
                        filteredAbsen.map((a) => [
                          a.memberName,
                          a.nia,
                          a.eventTitle,
                          a.date,
                          a.time || '-',
                          a.status,
                        ])
                      )
                    }
                    className="px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold inline-flex items-center gap-1"
                  >
                    <Download className="w-3.5 h-3.5" />
                    CSV
                  </button>
                </div>
              </div>

              <div className="border border-slate-200 rounded-2xl overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-3 whitespace-nowrap">Anggota</th>
                      <th className="px-4 py-3 whitespace-nowrap">NIA</th>
                      <th className="px-4 py-3 whitespace-nowrap">Acara</th>
                      <th className="px-4 py-3 whitespace-nowrap">Tanggal</th>
                      <th className="px-4 py-3 whitespace-nowrap">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredAbsen.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                          <div className="flex flex-col items-center gap-2">
                            <Mascot
                              variant="confused"
                              alt="Belum ada rekapan absensi"
                              className="w-20 h-20 drop-shadow-sm"
                            />
                            <p className="text-xs sm:text-sm">Belum ada rekapan absensi.</p>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      filteredAbsen.map((a) => {
                        const eventStillExists = a.eventId
                          ? events.some((ev) => ev.id === a.eventId)
                          : events.some((ev) => ev.title.trim().toLowerCase() === a.eventTitle.trim().toLowerCase());
                        return (
                          <tr key={a.id} className="hover:bg-slate-50">
                            <td className="px-4 py-3 font-semibold text-slate-900 whitespace-nowrap">{a.memberName}</td>
                            <td className="px-4 py-3 text-slate-600 tabular-nums whitespace-nowrap">{a.nia}</td>
                            <td className="px-4 py-3 text-slate-700 whitespace-nowrap">
                              {a.eventTitle}
                              {!eventStillExists && (
                                <span className="ml-1.5 px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 text-[9.5px] font-semibold">
                                  Arsip
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3 text-slate-500 tabular-nums whitespace-nowrap">{formatDateID(a.date)}</td>
                            <td className="px-4 py-3 whitespace-nowrap">
                              <span
                                className={`text-xs font-semibold capitalize ${
                                  a.status === 'hadir' ? 'text-emerald-700' : 'text-rose-600'
                                }`}
                              >
                                {a.status.replace('_', ' ')}
                              </span>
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

          {activeModal === 'tulis-aspirasi' && (
            <form
              className="flex flex-col gap-3.5"
              onSubmit={async (e) => {
                e.preventDefault();
                if (!aspMsg.trim()) return;
                setSubmitting(true);
                try {
                  await onSubmitAspiration({
                    title: aspTitle,
                    message: aspMsg,
                    category: aspCat,
                    isAnonymous: aspAnon,
                  });
                  setAspTitle('');
                  setAspMsg('');
                  onClose();
                } catch {
                  // handled by toast
                } finally {
                  setSubmitting(false);
                }
              }}
            >
              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">Kategori</label>
                <select
                  value={aspCat}
                  onChange={(e) => setAspCat(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-slate-200 text-sm bg-white"
                >
                  <option>Fasilitas Sekolah</option>
                  <option>Kegiatan OSIS</option>
                  <option>Akademik &amp; Ekskul</option>
                  <option>Kritik &amp; Saran</option>
                  <option>Lainnya</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">Judul (Opsional)</label>
                <input
                  value={aspTitle}
                  onChange={(e) => setAspTitle(e.target.value)}
                  placeholder="Contoh: Usulan penambahan tempat sampah"
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">Isi Aspirasi</label>
                <textarea
                  required
                  rows={4}
                  value={aspMsg}
                  onChange={(e) => setAspMsg(e.target.value)}
                  placeholder="Tuliskan saran, ide, atau masukanmu secara sopan dan jelas..."
                  className="w-full p-3.5 rounded-xl border border-slate-200 text-sm resize-none"
                />
              </div>
              <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={aspAnon}
                  onChange={(e) => setAspAnon(e.target.checked)}
                  className="w-4 h-4 accent-[#6d28d9]"
                />
                <span>Kirim sebagai Anonim (nama tidak ditampilkan)</span>
              </label>
              <button
                type="submit"
                disabled={submitting}
                className="h-12 rounded-2xl bg-[#6d28d9] hover:bg-[#5b21b6] text-white text-sm font-semibold transition-colors disabled:opacity-60"
              >
                {submitting ? 'Mengirim...' : 'Kirim Aspirasi'}
              </button>
            </form>
          )}

          {activeModal === 'tulis-kata' && (
            <form
              className="flex flex-col gap-3.5"
              onSubmit={async (e) => {
                e.preventDefault();
                if (!quoteText.trim()) return;
                setSubmitting(true);
                await onSubmitQuote(quoteText);
                setQuoteText('');
                setSubmitting(false);
                onClose();
              }}
            >
              <p className="text-xs text-slate-500">
                Kutipan yang dikirim akan masuk antrean moderasi dan tampil di Beranda setelah di-ACC Admin.
              </p>
              <textarea
                required
                rows={4}
                maxLength={180}
                value={quoteText}
                onChange={(e) => setQuoteText(e.target.value)}
                placeholder="Tuliskan kutipan inspirasimu..."
                className="w-full p-3.5 rounded-xl border border-slate-200 text-sm resize-none"
              />
              <button
                type="submit"
                disabled={submitting}
                className="h-12 rounded-2xl bg-[#1d4ed8] hover:bg-[#1e40af] text-white text-sm font-semibold disabled:opacity-60"
              >
                {submitting ? 'Mengirim...' : 'Kirim Kutipan Semangat'}
              </button>
            </form>
          )}

          {activeModal === 'buat-event' && (
            !permissions.canManageEvents ? (
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-sm text-amber-900">
                Hanya Admin atau pengurus yang ditunjuk yang dapat membuat atau mengedit event OSIS.
              </div>
            ) : (
            <form
              className="flex flex-col gap-3.5"
              onSubmit={async (e) => {
                e.preventDefault();
                if (!evTitle.trim()) return;
                setSubmitting(true);
                const payload = {
                  title: evTitle,
                  description: evDesc,
                  startDate: evStart,
                  location: evLoc,
                  sekbid: evSekbid,
                  status: evStatus,
                  ...(evBannerId ? { bannerId: evBannerId } : {}),
                  ...(evBannerBase64 ? { bannerBase64: evBannerBase64 } : {}),
                };
                if (editingEvent) {
                  await onUpdateEvent(editingEvent.id, payload);
                } else {
                  await onCreateEvent(payload);
                }
                setEvTitle('');
                setEvDesc('');
                setEvBannerId('');
                setEvBannerBase64('');
                setSubmitting(false);
                onClose();
              }}
            >
              <input
                required
                value={evTitle}
                onChange={(e) => setEvTitle(e.target.value)}
                placeholder="Nama Event / Program Kerja"
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="date"
                  required
                  value={evStart}
                  onChange={(e) => setEvStart(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-slate-200 text-sm"
                />
                <input
                  value={evSekbid}
                  onChange={(e) => setEvSekbid(e.target.value)}
                  placeholder="Sekbid / Divisi"
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  value={evLoc}
                  onChange={(e) => setEvLoc(e.target.value)}
                  placeholder="Lokasi Acara"
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm"
                />
                <select
                  value={evStatus}
                  onChange={(e) => setEvStatus(e.target.value as AksaraEvent['status'])}
                  className="w-full h-11 px-3 rounded-xl border border-slate-200 text-sm bg-white"
                >
                  <option value="akan_datang">Akan Datang</option>
                  <option value="berlangsung">Berlangsung</option>
                  <option value="selesai">Selesai</option>
                </select>
              </div>

              {/* Event Banner Picker (from saved banners or Base64 upload) */}
              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col gap-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700">
                    <ImageIcon className="w-3.5 h-3.5 text-blue-600" />
                    Banner Event (Opsional)
                  </span>
                  <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-slate-200 hover:bg-blue-50 text-[11px] font-semibold text-blue-700 cursor-pointer">
                    <Upload className="w-3 h-3" />
                    <span>Unggah Gambar</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const reader = new FileReader();
                        reader.onload = () => {
                          if (typeof reader.result === 'string') {
                            setEvBannerId('');
                            setEvBannerBase64(reader.result);
                          }
                        };
                        reader.readAsDataURL(file);
                      }}
                    />
                  </label>
                </div>

                {banners.length > 0 && (
                  <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        setEvBannerId('');
                        setEvBannerBase64('');
                      }}
                      className={`px-3 py-1.5 rounded-xl text-[11px] font-semibold shrink-0 border ${
                        !evBannerId && !evBannerBase64
                          ? 'bg-slate-800 text-white border-slate-800'
                          : 'bg-white text-slate-600 border-slate-200'
                      }`}
                    >
                      Tanpa Banner
                    </button>
                    {banners.map((b) => {
                      const selected = evBannerId === b.id;
                      const src = toImageSrc(b.imageUrl);
                      return (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => {
                            setEvBannerId(b.id);
                            setEvBannerBase64(src);
                          }}
                          className={`relative w-20 h-12 rounded-xl overflow-hidden shrink-0 border-2 transition-all ${
                            selected ? 'border-blue-600 ring-2 ring-blue-200' : 'border-transparent opacity-85 hover:opacity-100'
                          }`}
                          title={b.title || 'Banner'}
                        >
                          {src ? (
                            <img src={src} alt={b.title || 'Banner'} className="w-full h-full object-cover" />
                          ) : (
                            <span className="w-full h-full bg-blue-600 text-white text-[9px] flex items-center justify-center p-1">
                              {b.title || 'Banner'}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}

                {evBannerBase64 && (
                  <div className="relative rounded-xl overflow-hidden h-28 bg-slate-200">
                    <img
                      src={toImageSrc(evBannerBase64)}
                      alt="Pratinjau banner event"
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setEvBannerId('');
                        setEvBannerBase64('');
                      }}
                      className="absolute top-2 right-2 w-7 h-7 rounded-full bg-slate-900/70 text-white flex items-center justify-center"
                      aria-label="Hapus banner"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>

              <textarea
                rows={3}
                value={evDesc}
                onChange={(e) => setEvDesc(e.target.value)}
                placeholder="Deskripsi singkat kegiatan..."
                className="w-full p-3.5 rounded-xl border border-slate-200 text-sm resize-none"
              />
              <button
                type="submit"
                disabled={submitting}
                className="h-12 rounded-2xl bg-[#1d4ed8] hover:bg-[#1e40af] text-white text-sm font-semibold disabled:opacity-60"
              >
                {submitting ? 'Menyimpan...' : editingEvent ? 'Simpan Perubahan Event' : 'Publikasikan Event'}
              </button>
            </form>
            )
          )}

          {activeModal === 'buat-info' && (
            !permissions.canManageInfo ? (
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-sm text-amber-900">
                Hanya Admin atau pengurus yang ditunjuk yang dapat membuat atau mengedit pengumuman.
              </div>
            ) : (
            <form
              className="flex flex-col gap-3.5"
              onSubmit={async (e) => {
                e.preventDefault();
                if (!infoTitle.trim() || !infoContent.trim()) return;
                setSubmitting(true);
                const payload = {
                  title: infoTitle,
                  content: infoContent,
                  category: infoCat,
                  isPinned: infoPin,
                };
                if (editingInfo) {
                  await onUpdateAnnouncement(editingInfo.id, payload);
                } else {
                  await onCreateAnnouncement(payload);
                }
                setInfoTitle('');
                setInfoContent('');
                setSubmitting(false);
                onClose();
              }}
            >
              <input
                required
                value={infoTitle}
                onChange={(e) => setInfoTitle(e.target.value)}
                placeholder="Judul Pengumuman"
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm"
              />
              <select
                value={infoCat}
                onChange={(e) => setInfoCat(e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-slate-200 text-sm bg-white"
              >
                <option>Pengumuman</option>
                <option>Memo Internal</option>
                <option>Jadwal Rapat</option>
                <option>Informasi Sekolah</option>
              </select>
              <textarea
                required
                rows={4}
                value={infoContent}
                onChange={(e) => setInfoContent(e.target.value)}
                placeholder="Isi pengumuman resmi OSIS..."
                className="w-full p-3.5 rounded-xl border border-slate-200 text-sm resize-none"
              />
              <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={infoPin}
                  onChange={(e) => setInfoPin(e.target.checked)}
                  className="w-4 h-4 accent-[#7c3aed]"
                />
                <span>Sematkan di bagian paling atas</span>
              </label>
              <button
                type="submit"
                disabled={submitting}
                className="h-12 rounded-2xl bg-[#7c3aed] hover:bg-[#6d28d9] text-white text-sm font-semibold disabled:opacity-60"
              >
                {submitting
                  ? 'Menyimpan...'
                  : editingInfo
                    ? 'Simpan Perubahan Pengumuman'
                    : 'Publikasikan Pengumuman'}
              </button>
            </form>
            )
          )}

          {activeModal === 'tambah-kas' && (
            !permissions.canManageKas ? (
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-sm text-amber-900">
                Hanya Admin atau pengurus yang ditunjuk yang dapat mencatat atau mengedit transaksi kas.
              </div>
            ) : (
            <form
              className="flex flex-col gap-3.5"
              onSubmit={async (e) => {
                e.preventDefault();
                const amt = Number(kasAmount.replace(/\D/g, ''));
                if (!kasTitle.trim() || !amt) return;
                setSubmitting(true);
                const payload = {
                  title: kasTitle,
                  type: kasType,
                  amount: amt,
                  category: kasCat,
                };
                if (editingKas) {
                  await onUpdateKas(editingKas.id, payload);
                } else {
                  await onAddKas(payload);
                }
                setKasTitle('');
                setKasAmount('');
                setSubmitting(false);
                onClose();
              }}
            >
              <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
                <button
                  type="button"
                  onClick={() => setKasType('masuk')}
                  className={`py-2 rounded-lg text-xs font-bold ${
                    kasType === 'masuk' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-600'
                  }`}
                >
                  Pemasukan
                </button>
                <button
                  type="button"
                  onClick={() => setKasType('keluar')}
                  className={`py-2 rounded-lg text-xs font-bold ${
                    kasType === 'keluar' ? 'bg-rose-600 text-white shadow-sm' : 'text-slate-600'
                  }`}
                >
                  Pengeluaran
                </button>
              </div>
              <input
                required
                value={kasTitle}
                onChange={(e) => setKasTitle(e.target.value)}
                placeholder="Keterangan transaksi"
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm"
              />
              <input
                required
                inputMode="numeric"
                value={kasAmount}
                onChange={(e) => setKasAmount(e.target.value)}
                placeholder="Nominal Rupiah"
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm tabular-nums"
              />
              <input
                value={kasCat}
                onChange={(e) => setKasCat(e.target.value)}
                placeholder="Kategori"
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm"
              />
              <button
                type="submit"
                disabled={submitting}
                className="h-12 rounded-2xl bg-[#057a55] hover:bg-[#046c4e] text-white text-sm font-semibold disabled:opacity-60"
              >
                {submitting ? 'Menyimpan...' : editingKas ? 'Simpan Perubahan Kas' : 'Simpan Transaksi Kas'}
              </button>
            </form>
            )
          )}

          {activeModal === 'edit-profil' && profile && (
            <form
              className="flex flex-col gap-3.5"
              onSubmit={async (e) => {
                e.preventDefault();
                setSubmitting(true);
                await onUpdateProfile({
                  name: profName.trim() || profile.name,
                  role: profRole.trim() || profile.role,
                  nip: profNip.trim() || '-',
                  kelas: profKelas.trim() || '-',
                  motto: profMotto.trim(),
                });
                setSubmitting(false);
                onClose();
              }}
            >
              <div className="flex items-center gap-4 p-3 rounded-2xl bg-slate-50">
                <AvatarCircle
                  src={profile.photoURL}
                  name={profile.name}
                  className="w-16 h-16 border-2 border-white shadow-sm"
                  textClassName="text-lg"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold text-slate-900">Foto Profil</p>
                  <p className="text-[11px] text-slate-500 mb-2">
                    Langsung tersinkronisasi ke aplikasi &amp; E-KTA.
                  </p>
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-slate-200 hover:bg-slate-100 text-xs font-semibold text-[#1d4ed8] cursor-pointer">
                    <Camera className="w-3.5 h-3.5" />
                    <span>{uploadingPhoto ? 'Mengunggah...' : 'Ganti Foto'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      disabled={uploadingPhoto}
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        setUploadingPhoto(true);
                        try {
                          await onUploadPhoto(file);
                        } finally {
                          setUploadingPhoto(false);
                        }
                      }}
                    />
                  </label>
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">Nama Lengkap</label>
                <input
                  required
                  value={profName}
                  onChange={(e) => setProfName(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-600 block mb-1">Jabatan / Status</label>
                  <input
                    value={profRole}
                    disabled={!permissions.isAdmin}
                    onChange={(e) => setProfRole(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm disabled:bg-slate-100 disabled:text-slate-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600 block mb-1">NIP / NIS</label>
                  <input
                    value={profNip}
                    onChange={(e) => setProfNip(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">Kelas</label>
                <input
                  value={profKelas}
                  onChange={(e) => setProfKelas(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">Motto</label>
                <textarea
                  rows={3}
                  value={profMotto}
                  onChange={(e) => setProfMotto(e.target.value)}
                  className="w-full p-3.5 rounded-xl border border-slate-200 text-sm resize-none"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="h-12 rounded-2xl bg-[#1d4ed8] hover:bg-[#1e40af] text-white text-sm font-semibold disabled:opacity-60"
              >
                {submitting ? 'Menyimpan...' : 'Simpan Perubahan Profil'}
              </button>
            </form>
          )}

          {activeModal === 'qr-modal' && profile && (
            <div className="flex flex-col items-center text-center gap-4 py-2">
              <div className="flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-[#eaf8fc] border border-cyan-200/70 max-w-xs w-full text-left">
                <Mascot
                  variant="kta"
                  alt="QR Absensi E-KTA"
                  className="w-12 h-12 shrink-0"
                />
                <p className="text-xs text-slate-700 leading-snug">
                  Tunjukkan QR ini kepada panitia untuk scan absensi resmi <b>AKSARA</b>.
                </p>
              </div>
              <div className="p-5 rounded-3xl bg-white border-2 border-blue-100 shadow-lg">
                <QRCodeCanvas
                  value={JSON.stringify({
                    app: 'AKSARA-OSIS',
                    nia: profile.nia,
                    name: profile.name,
                    role: profile.role,
                  })}
                  size={220}
                  level="H"
                />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900">{profile.name}</h3>
                <p className="text-sm text-slate-600">
                  {profile.role} • <span className="tabular-nums font-semibold">{profile.nia}</span>
                </p>
                <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Siap untuk scan absensi acara OSIS
                </p>
              </div>
            </div>
          )}

          {activeModal === 'auth' && (
            <div className="flex flex-col gap-4">
              <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-blue-50">
                <Mascot
                  variant="welcome"
                  alt="Selamat Datang AKSARA"
                  className="w-16 h-16 shrink-0"
                />
                <p className="text-xs text-slate-700 leading-snug">
                  Masuk menggunakan akun <b>AKSARA</b> Anda untuk menampilkan profil, foto, E-KTA, kas, dan seluruh informasi OSIS.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-xl">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('login');
                    setAuthErr(null);
                  }}
                  className={`py-2 rounded-lg text-xs font-bold ${
                    authMode === 'login' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  Masuk
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('register');
                    setAuthErr(null);
                  }}
                  className={`py-2 rounded-lg text-xs font-bold ${
                    authMode === 'register' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  Daftar Baru
                </button>
              </div>

              <form
                className="flex flex-col gap-3"
                onSubmit={async (e) => {
                  e.preventDefault();
                  setAuthErr(null);
                  setSubmitting(true);
                  try {
                    if (authMode === 'login') {
                      await onLogin(authIdentifier, authPass);
                    } else {
                      await onRegister(authEmail, authPass, authName, {
                        username: authUsername,
                        regCode: authRegCode,
                      });
                    }
                    onClose();
                  } catch (err) {
                    const msg = err instanceof Error ? err.message : 'Autentikasi gagal.';
                    setAuthErr(msg);
                  } finally {
                    setSubmitting(false);
                  }
                }}
              >
                {authMode === 'login' ? (
                  <input
                    type="text"
                    required
                    value={authIdentifier}
                    onChange={(e) => setAuthIdentifier(e.target.value)}
                    placeholder="username"
                    className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm"
                  />
                ) : (
                  <>
                    <input
                      required
                      value={authName}
                      onChange={(e) => setAuthName(e.target.value)}
                      placeholder="Nama Lengkap"
                      className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm"
                    />
                    <input
                      required
                      value={authUsername}
                      onChange={(e) => setAuthUsername(e.target.value.replace(/\s+/g, ''))}
                      placeholder="username"
                      className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm"
                    />
                    <input
                      type="email"
                      required
                      value={authEmail}
                      onChange={(e) => setAuthEmail(e.target.value)}
                      placeholder="Email aktif"
                      className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm"
                    />
                    <input
                      type="text"
                      required
                      value={authRegCode}
                      onChange={(e) => setAuthRegCode(e.target.value.toUpperCase())}
                      placeholder="Kode Registrasi OSIS (Wajib dari Admin)"
                      className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm uppercase tracking-wider"
                    />
                  </>
                )}
                <input
                  type="password"
                  required
                  minLength={authMode === 'register' ? 6 : undefined}
                  value={authPass}
                  onChange={(e) => setAuthPass(e.target.value)}
                  placeholder="Kata Sandi"
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-sm"
                />
                {authErr && (
                  <p className="text-xs text-rose-600 bg-rose-50 p-2.5 rounded-xl">{authErr}</p>
                )}
                <button
                  type="submit"
                  disabled={submitting}
                  className="h-12 rounded-2xl bg-[#1d4ed8] hover:bg-[#1e40af] text-white text-sm font-semibold disabled:opacity-60"
                >
                  {submitting ? 'Memproses...' : authMode === 'login' ? 'Masuk Akun' : 'Daftar Akun'}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
