import React, { useState } from 'react';
import {
  ThumbsUp,
  MessageSquare,
  Send,
  Trash2,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { AvatarCircle } from './AvatarCircle';
import { ConfirmDialog } from './ConfirmDialog';
import { formatDateID } from '../utils/format';
import type { AksaraAspiration, AksaraAspirationComment } from '../types/aksara';

interface AspirationCardProps {
  aspiration: AksaraAspiration;
  currentAccountKey?: string;
  isAdminView?: boolean;
  canComment?: boolean;
  defaultShowComments?: boolean;
  onToggleLike: (id: string) => void | Promise<void>;
  onAddComment: (aspirationId: string, message: string) => void | Promise<void>;
  onDeleteComment?: (aspirationId: string, commentId: string) => void | Promise<void>;
  onRequireAuth?: () => void;
}

function formatCommentTime(ts: number): string {
  if (!ts) return '';
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return '';
  const datePart = d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
  const timePart = d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
  return `${datePart} • ${timePart}`;
}

export const AspirationCard: React.FC<AspirationCardProps> = ({
  aspiration,
  currentAccountKey = '',
  isAdminView = false,
  canComment = false,
  defaultShowComments = false,
  onToggleLike,
  onAddComment,
  onDeleteComment,
  onRequireAuth,
}) => {
  const [commentsOpen, setCommentsOpen] = useState(
    defaultShowComments || (aspiration.comments?.length ?? 0) > 0
  );
  const [commentText, setCommentText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [liking, setLiking] = useState(false);
  const [confirmDeleteComment, setConfirmDeleteComment] =
    useState<AksaraAspirationComment | null>(null);

  const comments = aspiration.comments || [];
  const likedBy = aspiration.likedBy || {};
  const isLikedByMe = Boolean(currentAccountKey && likedBy[currentAccountKey]);
  const likeCount =
    Object.keys(likedBy).length > 0
      ? Object.values(likedBy).filter(Boolean).length
      : aspiration.likes || 0;

  const statusMeta =
    aspiration.status === 'selesai'
      ? { label: 'Selesai', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' }
      : aspiration.status === 'ditinjau'
        ? { label: 'Ditinjau', cls: 'bg-amber-50 text-amber-800 border-amber-200' }
        : { label: 'Terkirim', cls: 'bg-violet-50 text-violet-700 border-violet-200' };

  const handleLike = async () => {
    if (liking) return;
    setLiking(true);
    try {
      await onToggleLike(aspiration.id);
    } finally {
      setLiking(false);
    }
  };

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canComment) {
      onRequireAuth?.();
      return;
    }
    const clean = commentText.trim();
    if (!clean || submitting) return;
    setSubmitting(true);
    try {
      await onAddComment(aspiration.id, clean);
      setCommentText('');
      setCommentsOpen(true);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <article className="aksara-card-sm p-4 sm:p-5 flex flex-col gap-3.5 border border-violet-100/80 bg-white">
      {/* Header */}
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <AvatarCircle
            name={aspiration.isAnonymous ? 'A' : aspiration.authorName}
            className="w-9 h-9 border border-violet-100 shrink-0"
            textClassName="text-xs"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-sm font-bold text-slate-900 truncate">
                {aspiration.isAnonymous ? 'Anonim' : aspiration.authorName}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-semibold">
                {aspiration.category || 'Umum'}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
              {formatDateID(aspiration.createdAt)}
            </p>
          </div>
        </div>
        <span
          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${statusMeta.cls}`}
        >
          {statusMeta.label}
        </span>
      </div>

      {/* Readable Content */}
      <div className="flex flex-col gap-1.5">
        {aspiration.title && (
          <h3 className="text-[15px] font-extrabold text-slate-900 leading-snug">
            {aspiration.title}
          </h3>
        )}
        <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap break-words">
          {aspiration.message}
        </p>
      </div>

      {/* Official Admin Reply if present */}
      {aspiration.reply && (
        <div className="p-3 rounded-2xl bg-gradient-to-r from-blue-50 to-indigo-50/70 border border-blue-200/70 text-xs text-blue-950">
          <span className="inline-flex items-center gap-1 font-extrabold text-[#1d4ed8] mb-0.5">
            <ShieldCheck className="w-3.5 h-3.5" />
            Tanggapan Pengurus OSIS
          </span>
          <p className="leading-relaxed">{aspiration.reply}</p>
        </div>
      )}

      {/* Action Bar: 1-Account Like/Unlike + Comment Toggle */}
      <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={liking}
            onClick={handleLike}
            aria-pressed={isLikedByMe}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold transition-all tabular-nums border ${
              isLikedByMe
                ? 'bg-[#6d28d9] border-[#6d28d9] text-white shadow-xs'
                : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-violet-50 hover:border-violet-200 hover:text-[#6d28d9]'
            } disabled:opacity-60`}
          >
            <ThumbsUp className={`w-3.5 h-3.5 ${isLikedByMe ? 'fill-current' : ''}`} />
            <span>{isLikedByMe ? 'Didukung' : 'Dukung'}</span>
            <span
              className={`px-1.5 py-0.5 rounded-full text-[10px] leading-none ${
                isLikedByMe ? 'bg-white/20 text-white' : 'bg-white text-slate-600'
              }`}
            >
              {likeCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setCommentsOpen((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-slate-50 hover:bg-blue-50 border border-slate-200 hover:border-blue-200 text-xs font-bold text-slate-700 hover:text-[#1d4ed8] transition-colors tabular-nums"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>{comments.length} Komentar</span>
            {commentsOpen ? (
              <ChevronUp className="w-3.5 h-3.5 opacity-70" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 opacity-70" />
            )}
          </button>
        </div>
      </div>

      {/* Live Comments Thread */}
      {commentsOpen && (
        <div className="rounded-2xl bg-slate-50/85 border border-slate-200/80 p-3 sm:p-3.5 flex flex-col gap-3">
          {comments.length === 0 ? (
            <p className="text-xs text-slate-500 text-center py-1">
              Belum ada komentar. Jadilah yang pertama menanggapi aspirasi ini!
            </p>
          ) : (
            <div className="flex flex-col gap-2.5 max-h-64 overflow-y-auto pr-0.5">
              {comments.map((c) => {
                const canDel =
                  Boolean(onDeleteComment) &&
                  (isAdminView || (currentAccountKey && c.authorUid === currentAccountKey));
                return (
                  <div
                    key={c.id}
                    className={`rounded-xl p-2.5 sm:p-3 flex items-start gap-2.5 border ${
                      c.isAdmin
                        ? 'bg-blue-50/90 border-blue-200/80'
                        : 'bg-white border-slate-200/80'
                    }`}
                  >
                    <AvatarCircle
                      src={c.authorPhoto}
                      name={c.authorName}
                      className="w-7 h-7 border border-white shrink-0"
                      textClassName="text-[9.5px]"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                          <span className="text-xs font-bold text-slate-900 truncate">
                            {c.authorName}
                          </span>
                          {c.isAdmin && (
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#1d4ed8] text-white text-[9px] font-extrabold uppercase tracking-wide">
                              <ShieldCheck className="w-2.5 h-2.5" />
                              Admin
                            </span>
                          )}
                          {!c.isAdmin && c.authorRole && (
                            <span className="text-[10px] text-slate-500 font-medium truncate">
                              • {c.authorRole}
                            </span>
                          )}
                        </div>
                        {canDel && (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteComment(c)}
                            aria-label="Hapus komentar"
                            className="p-1 rounded-full text-slate-400 hover:text-rose-600 hover:bg-rose-50 shrink-0"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                      <p className="text-xs text-slate-700 leading-relaxed mt-0.5 whitespace-pre-wrap break-words">
                        {c.message}
                      </p>
                      {c.createdAt > 0 && (
                        <p className="text-[10px] text-slate-400 mt-1 tabular-nums">
                          {formatCommentTime(c.createdAt)}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Comment Composer */}
          <form onSubmit={handleCommentSubmit} className="flex items-center gap-2">
            <input
              type="text"
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              onFocus={() => {
                if (!canComment && onRequireAuth) {
                  onRequireAuth();
                }
              }}
              placeholder={
                isAdminView
                  ? 'Tulis tanggapan sebagai Admin...'
                  : canComment
                    ? 'Tulis komentar Anda...'
                    : 'Masuk akun untuk menulis komentar...'
              }
              maxLength={400}
              className="flex-1 min-w-0 h-9 px-3.5 rounded-full bg-white border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500/30"
            />
            <button
              type="submit"
              disabled={submitting || (canComment && !commentText.trim())}
              aria-label="Kirim komentar"
              className={`h-9 px-3.5 rounded-full text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0 transition-colors disabled:opacity-50 ${
                isAdminView
                  ? 'bg-[#1d4ed8] hover:bg-[#1e40af]'
                  : 'bg-[#6d28d9] hover:bg-[#5b21b6]'
              }`}
            >
              <Send className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Kirim</span>
            </button>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmDeleteComment)}
        title="Hapus Komentar?"
        description={
          confirmDeleteComment ? (
            <>
              Yakin menghapus komentar dari <b>{confirmDeleteComment.authorName}</b>?
            </>
          ) : null
        }
        onCancel={() => setConfirmDeleteComment(null)}
        onConfirm={async () => {
          if (confirmDeleteComment && onDeleteComment) {
            await onDeleteComment(aspiration.id, confirmDeleteComment.id);
          }
          setConfirmDeleteComment(null);
        }}
      />
    </article>
  );
};
