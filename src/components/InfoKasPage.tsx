import React, { useState } from 'react';
import {
  MessageSquare,
  Plus,
  ArrowDownLeft,
  ArrowUpRight,
  Calendar,
  MapPin,
  Pin,
  Pencil,
  Trash2,
} from 'lucide-react';
import { Mascot } from './Mascot';
import { ConfirmDialog } from './ConfirmDialog';
import { AspirationCard } from './AspirationCard';
import { formatDateID, formatRupiah } from '../utils/format';
import type {
  AksaraAnnouncement,
  AksaraAspiration,
  AksaraKasTransaction,
  AksaraMeeting,
  InfoSubTab,
  QuickModalType,
} from '../types/aksara';

interface InfoKasPageProps {
  subTab: InfoSubTab;
  onChangeSubTab: (tab: InfoSubTab) => void;
  announcements: AksaraAnnouncement[];
  aspirations: AksaraAspiration[];
  kasTransactions: AksaraKasTransaction[];
  kasStats: { masuk: number; keluar: number; balance: number };
  meetings: AksaraMeeting[];
  canManageInfo: boolean;
  canManageKas: boolean;
  onOpenModal: (modal: QuickModalType) => void;
  onEditAnnouncement: (info: AksaraAnnouncement) => void;
  onDeleteAnnouncement: (id: string) => void;
  onEditKas: (tx: AksaraKasTransaction) => void;
  onDeleteKas: (id: string) => void;
  onLikeAspiration: (id: string) => void | Promise<void>;
  onAddAspirationComment: (aspirationId: string, message: string) => void | Promise<void>;
  onDeleteAspirationComment?: (aspirationId: string, commentId: string) => void | Promise<void>;
  currentAccountKey?: string;
  isSignedIn?: boolean;
  isAdmin?: boolean;
  infoBadge?: number;
  aspirationBadge?: number;
}

export const InfoKasPage: React.FC<InfoKasPageProps> = ({
  subTab,
  onChangeSubTab,
  announcements,
  aspirations,
  kasTransactions,
  kasStats,
  meetings,
  canManageInfo,
  canManageKas,
  onOpenModal,
  onEditAnnouncement,
  onDeleteAnnouncement,
  onEditKas,
  onDeleteKas,
  onLikeAspiration,
  onAddAspirationComment,
  onDeleteAspirationComment,
  currentAccountKey = '',
  isSignedIn = false,
  isAdmin = false,
  infoBadge = 0,
  aspirationBadge = 0,
}) => {
  const [kasFilter, setKasFilter] = useState<'semua' | 'masuk' | 'keluar'>('semua');
  const [confirmDelete, setConfirmDelete] = useState<
    | { kind: 'info'; item: AksaraAnnouncement }
    | { kind: 'kas'; item: AksaraKasTransaction }
    | null
  >(null);

  const filteredKas = kasTransactions.filter((t) =>
    kasFilter === 'semua' ? true : t.type === kasFilter
  );

  return (
    <div className="flex flex-col animate-aksara-in">
      {/* Purple-to-Teal Hero Banner */}
      <div className="px-4 pt-4 md:px-6 md:pt-6 lg:px-8 lg:pt-7">
        <section className="relative overflow-hidden rounded-[26px] bg-gradient-to-r from-[#7c3aed] via-[#4f46e5] to-[#0f9b8e] text-white p-5 sm:p-6 shadow-[0_12px_28px_-10px_rgba(124,58,237,0.4)]">
          <div className="pointer-events-none absolute -right-10 -top-12 w-44 h-44 rounded-full bg-white/10" />
          <div className="relative z-10 flex items-center justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center shrink-0">
                <MessageSquare className="w-7 h-7 text-white" />
              </div>
              <div className="min-w-0">
                <span className="inline-block px-3 py-0.5 rounded-full bg-white/20 text-[11px] font-semibold mb-1.5 tabular-nums">
                  {aspirations.length} Aspirasi • {announcements.length} Info
                </span>
                <h1 className="text-lg sm:text-[24px] font-bold leading-tight tracking-tight">
                  Ruang Info, Aspirasi &amp; Kas
                </h1>
                <p className="text-xs sm:text-[13px] text-white/85 mt-1 leading-snug">
                  Pengumuman resmi, suara siswa, rapat &amp; transparansi kas
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Underline Sub-Tabs */}
      <div className="mt-3 bg-white border-b border-slate-200 px-2 md:px-6 lg:px-8">
        <div className="grid grid-cols-3 max-w-2xl">
          {[
            { id: 'informasi' as InfoSubTab, label: 'Informasi', badge: infoBadge },
            { id: 'aspirasi' as InfoSubTab, label: 'Aspirasi', badge: aspirationBadge },
            { id: 'kas' as InfoSubTab, label: 'Rapat & Kas', badge: 0 },
          ].map((tab) => {
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => onChangeSubTab(tab.id)}
                className={`relative py-3.5 text-sm font-semibold transition-colors whitespace-nowrap inline-flex items-center justify-center gap-1.5 ${
                  active ? 'text-[#1d4ed8]' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span>{tab.label}</span>
                {tab.badge > 0 && (
                  <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-extrabold leading-none inline-flex items-center justify-center tabular-nums">
                    {tab.badge > 99 ? '99+' : tab.badge}
                  </span>
                )}
                {active && (
                  <span className="absolute bottom-0 inset-x-0 h-[3px] rounded-t-full bg-[#1d4ed8]" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab Content */}
      <div className="px-4 py-5 md:px-6 lg:px-8 flex flex-col gap-5">
        {subTab === 'informasi' && (
          <>
            {/* Purple-bordered Info Card with EXACT Papan Informasi Mascot */}
            <section className="rounded-[24px] p-4 sm:p-5 bg-gradient-to-r from-[#f7f4ff] via-white to-[#faf8ff] border border-[#ddd6fe] shadow-sm flex items-center gap-4">
              <div className="w-18 h-18 sm:w-22 sm:h-22 shrink-0 flex items-center justify-center">
                <Mascot
                  variant="info"
                  alt="Info & Aspirasi Terbuka"
                  className="w-full h-full drop-shadow-sm"
                />
              </div>
              <div className="min-w-0 flex-1">
                <span className="inline-block px-3.5 py-1 rounded-full bg-[#ede9fe] text-[#6d28d9] text-xs font-bold">
                  Info &amp; Aspirasi Terbuka
                </span>
                <p className="mt-2 text-[13px] sm:text-[14px] text-slate-700 leading-snug">
                  Baca info resmi pengurus dan sampaikan suaramu di forum aspirasi.
                </p>
              </div>
              {canManageInfo && (
                <button
                  onClick={() => onOpenModal('buat-info')}
                  className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#7c3aed] hover:bg-[#6d28d9] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  <span>Buat Info</span>
                </button>
              )}
            </section>

            {announcements.length === 0 ? (
              <section className="flex flex-col items-center justify-center text-center py-12 sm:py-16 px-6">
                <Mascot
                  variant="confused"
                  alt="Belum ada pengumuman"
                  className="w-28 h-28 sm:w-32 sm:h-32 mb-3 drop-shadow-sm"
                />
                <h2 className="text-base sm:text-[19px] font-bold text-slate-900">Belum ada pengumuman</h2>
                <p className="mt-1.5 text-xs sm:text-[14px] text-slate-500 max-w-sm leading-relaxed">
                  Informasi terbaru dari Admin atau Sekretaris OSIS akan tampil di sini.
                </p>
                {canManageInfo && (
                  <button
                    onClick={() => onOpenModal('buat-info')}
                    className="mt-5 sm:hidden inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#7c3aed] text-white text-sm font-semibold"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Buat Pengumuman</span>
                  </button>
                )}
              </section>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {announcements.map((info) => (
                  <article key={info.id} className="aksara-card-sm p-5 flex flex-col gap-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <span className="font-semibold text-violet-700">
                            {info.category || 'Pengumuman'}
                          </span>
                          <span>•</span>
                          <span>{formatDateID(info.createdAt)}</span>
                        </div>
                        <h3 className="text-base font-bold text-slate-900 mt-1">{info.title}</h3>
                      </div>
                      {info.isPinned && (
                        <Pin className="w-4 h-4 text-violet-600 shrink-0 mt-1" />
                      )}
                    </div>
                    <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                      {info.content}
                    </p>
                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                      <p className="text-xs text-slate-400">
                        Oleh <span className="font-medium text-slate-600">{info.author}</span>
                      </p>
                      {canManageInfo && (
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            onClick={() => onEditAnnouncement(info)}
                            aria-label="Edit pengumuman"
                            className="p-1.5 rounded-full bg-slate-100 hover:bg-violet-50 text-slate-600 hover:text-violet-700 transition-colors"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setConfirmDelete({ kind: 'info', item: info })}
                            aria-label="Hapus pengumuman"
                            className="p-1.5 rounded-full bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-600 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </>
        )}

        {subTab === 'aspirasi' && (
          <>
            <section className="rounded-[24px] p-4 sm:p-5 bg-gradient-to-r from-[#f7f4ff] via-white to-[#faf8ff] border border-[#ddd6fe] shadow-sm flex items-center justify-between gap-4">
              <div className="flex items-center gap-4 min-w-0">
                <div className="w-16 h-16 sm:w-20 sm:h-20 shrink-0 flex items-center justify-center">
                  <Mascot
                    variant="info"
                    alt="Forum Aspirasi Siswa"
                    className="w-full h-full drop-shadow-sm"
                  />
                </div>
                <div className="min-w-0">
                  <h2 className="text-base sm:text-lg font-bold text-slate-900">Forum Aspirasi Siswa</h2>
                  <p className="text-xs sm:text-sm text-slate-600 mt-0.5 leading-snug">
                    Sampaikan ide, saran, atau masukan secara terbuka maupun anonim
                  </p>
                </div>
              </div>
              <button
                onClick={() => onOpenModal('tulis-aspirasi')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#6d28d9] hover:bg-[#5b21b6] text-white text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>Tulis Aspirasi</span>
              </button>
            </section>

            {aspirations.length === 0 ? (
              <section className="flex flex-col items-center justify-center text-center py-12 sm:py-16 px-6">
                <Mascot
                  variant="confused"
                  alt="Belum ada aspirasi"
                  className="w-28 h-28 sm:w-32 sm:h-32 mb-3 drop-shadow-sm"
                />
                <h2 className="text-base sm:text-[19px] font-bold text-slate-900">Belum ada aspirasi</h2>
                <p className="mt-1.5 text-xs sm:text-[14px] text-slate-500 max-w-sm leading-relaxed">
                  Jadilah yang pertama menyampaikan suara dan ide untuk kemajuan sekolah.
                </p>
              </section>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {aspirations.map((asp) => (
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
          </>
        )}

        {subTab === 'kas' && (
          <div className="flex flex-col gap-5">
            {/* Kas Highlight Banner with Info Mascot */}
            <section className="rounded-[24px] p-4 sm:p-5 bg-gradient-to-r from-[#effaf7] via-white to-[#f0f7ff] border border-emerald-200/80 shadow-sm flex items-center gap-4">
              <div className="w-16 h-16 sm:w-20 sm:h-20 shrink-0 flex items-center justify-center">
                <Mascot
                  variant="info"
                  alt="Transparansi Kas & Rapat"
                  className="w-full h-full drop-shadow-sm"
                />
              </div>
              <div className="min-w-0 flex-1">
                <span className="inline-block px-3 py-1 rounded-full bg-[#d7f7ee] text-[#057a55] text-xs font-bold">
                  Transparansi Rapat &amp; Kas
                </span>
                <p className="mt-1.5 text-[13px] sm:text-[14px] text-slate-700 leading-snug">
                  Pantau pemasukan, pengeluaran kas OSIS, serta notulen rapat secara terbuka.
                </p>
              </div>
            </section>

            {/* Kas Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="rounded-[24px] p-5 bg-gradient-to-br from-[#fef3c7] to-[#fde68a]/60 border border-amber-200/80">
                <p className="text-xs font-semibold text-amber-800">Saldo Kas OSIS Saat Ini</p>
                <p className="mt-1.5 text-2xl sm:text-3xl font-extrabold text-amber-900 tabular-nums">
                  {formatRupiah(kasStats.balance)}
                </p>
              </div>
              <div className="aksara-card-sm p-5">
                <div className="flex items-center justify-between text-xs font-semibold text-emerald-700">
                  <span>Total Pemasukan</span>
                  <ArrowDownLeft className="w-4 h-4" />
                </div>
                <p className="mt-1.5 text-xl sm:text-2xl font-bold text-slate-900 tabular-nums">
                  {formatRupiah(kasStats.masuk)}
                </p>
              </div>
              <div className="aksara-card-sm p-5">
                <div className="flex items-center justify-between text-xs font-semibold text-rose-600">
                  <span>Total Pengeluaran</span>
                  <ArrowUpRight className="w-4 h-4" />
                </div>
                <p className="mt-1.5 text-xl sm:text-2xl font-bold text-slate-900 tabular-nums">
                  {formatRupiah(kasStats.keluar)}
                </p>
              </div>
            </div>

            {/* Kas Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 p-1 bg-slate-200/60 rounded-full">
                {[
                  { id: 'semua' as const, label: 'Semua' },
                  { id: 'masuk' as const, label: 'Pemasukan' },
                  { id: 'keluar' as const, label: 'Pengeluaran' },
                ].map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setKasFilter(f.id)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                      kasFilter === f.id
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              {canManageKas && (
                <button
                  onClick={() => onOpenModal('tambah-kas')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#057a55] hover:bg-[#046c4e] text-white text-xs font-semibold transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  <span>Catat Kas</span>
                </button>
              )}
            </div>

            {/* Transactions */}
            <div className="aksara-card-sm overflow-hidden">
              {filteredKas.length === 0 ? (
                <div className="py-10 px-6 flex flex-col items-center text-center gap-2 text-slate-500">
                  <Mascot
                    variant="confused"
                    alt="Belum ada transaksi kas"
                    className="w-24 h-24 drop-shadow-sm"
                  />
                  <p className="text-sm font-semibold text-slate-800">Belum ada transaksi kas</p>
                  <p className="text-xs max-w-xs">
                    Pencatatan pemasukan dan pengeluaran kas OSIS akan tampil di sini.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {filteredKas.map((t) => (
                    <div
                      key={t.id}
                      className="p-4 flex items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                            t.type === 'masuk'
                              ? 'bg-emerald-50 text-emerald-600'
                              : 'bg-rose-50 text-rose-600'
                          }`}
                        >
                          {t.type === 'masuk' ? (
                            <ArrowDownLeft className="w-5 h-5" />
                          ) : (
                            <ArrowUpRight className="w-5 h-5" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900 truncate">{t.title}</p>
                          <p className="text-xs text-slate-500 truncate">
                            {t.category || 'Kas OSIS'} • {t.dateLabel || formatDateID(t.date)}
                            {t.recordedBy ? ` • ${t.recordedBy}` : ''}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <p
                          className={`text-sm font-bold tabular-nums whitespace-nowrap ${
                            t.type === 'masuk' ? 'text-emerald-700' : 'text-rose-600'
                          }`}
                        >
                          {t.type === 'masuk' ? '+' : '-'}{formatRupiah(t.amount)}
                        </p>
                        {canManageKas && (
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              onClick={() => onEditKas(t)}
                              aria-label="Edit transaksi kas"
                              className="p-1.5 rounded-full bg-slate-100 hover:bg-emerald-50 text-slate-600 hover:text-emerald-700 transition-colors"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => setConfirmDelete({ kind: 'kas', item: t })}
                              aria-label="Hapus transaksi kas"
                              className="p-1.5 rounded-full bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-600 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Rapat & Notulen */}
            <div className="flex flex-col gap-3">
              <h3 className="text-base font-bold text-slate-900">Agenda &amp; Notulen Rapat</h3>
              {meetings.length === 0 ? (
                <div className="aksara-card-sm p-5 text-sm text-slate-500">
                  Belum ada catatan rapat terbaru.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {meetings.map((m) => (
                    <div key={m.id} className="aksara-card-sm p-5 flex flex-col gap-2">
                      <h4 className="text-sm font-bold text-slate-900">{m.title}</h4>
                      <div className="flex flex-wrap gap-3 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-blue-600" />
                          {formatDateID(m.date)}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-orange-500" />
                          {m.location}
                        </span>
                      </div>
                      <p className="text-sm text-slate-600 leading-relaxed">{m.summary}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        title={
          confirmDelete?.kind === 'info' ? 'Hapus Pengumuman?' : 'Hapus Transaksi Kas?'
        }
        description={
          confirmDelete?.kind === 'info' ? (
            <>
              Yakin menghapus pengumuman <b>{confirmDelete.item.title}</b>?
            </>
          ) : confirmDelete ? (
            <>
              Yakin menghapus transaksi <b>{confirmDelete.item.title}</b>?
            </>
          ) : null
        }
        onCancel={() => setConfirmDelete(null)}
        onConfirm={() => {
          if (!confirmDelete) return;
          if (confirmDelete.kind === 'info') onDeleteAnnouncement(confirmDelete.item.id);
          else onDeleteKas(confirmDelete.item.id);
          setConfirmDelete(null);
        }}
      />
    </div>
  );
};
