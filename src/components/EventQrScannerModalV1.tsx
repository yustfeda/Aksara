import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import {
  X,
  QrCode,
  Camera,
  CameraOff,
  Upload,
  CheckCircle2,
  AlertCircle,
  Search,
  UserCheck,
} from 'lucide-react';
import type { AksaraAttendance, AksaraEvent, MemberProfile } from '../types/aksara';

interface EventQrScannerModalV1Props {
  event: AksaraEvent;
  members: MemberProfile[];
  attendance: AksaraAttendance[];
  onClose: () => void;
  onScanSubmit: (params: {
    eventId: string;
    eventTitle: string;
    qrRaw: string;
  }) => Promise<{ ok: boolean; message: string; memberName?: string }>;
}

/**
 * Event QR / Barcode Attendance Scanner Modal (v1)
 * Supports live camera scanning, QR image file upload, and quick manual NIA/member lookup.
 */
export const EventQrScannerModalV1: React.FC<EventQrScannerModalV1Props> = ({
  event,
  members,
  attendance,
  onClose,
  onScanSubmit,
}) => {
  const scannerId = 'aksara-qr-reader-v1';
  const qrRef = useRef<Html5Qrcode | null>(null);
  const lastScanRef = useRef<{ text: string; ts: number }>({ text: '', ts: 0 });
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [manualCode, setManualCode] = useState('');
  const [searchMember, setSearchMember] = useState('');
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const eventAttendees = useMemo(
    () =>
      attendance.filter(
        (a) =>
          a.status === 'hadir' &&
          (a.eventId === event.id ||
            a.eventTitle.trim().toLowerCase() === event.title.trim().toLowerCase())
      ),
    [attendance, event.id, event.title]
  );

  const attendedMemberIds = useMemo(() => {
    const s = new Set<string>();
    for (const a of eventAttendees) {
      if (a.memberId) s.add(a.memberId);
      if (a.nia && a.nia !== '-') s.add(a.nia.trim().toUpperCase());
    }
    return s;
  }, [eventAttendees]);

  const filteredMembers = useMemo(() => {
    const q = searchMember.trim().toLowerCase();
    return members.filter((m) => {
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.nia.toLowerCase().includes(q) ||
        m.username.toLowerCase().includes(q)
      );
    });
  }, [members, searchMember]);

  const processQrText = async (rawText: string) => {
    const now = Date.now();
    if (lastScanRef.current.text === rawText && now - lastScanRef.current.ts < 3000) return;
    lastScanRef.current = { text: rawText, ts: now };
    setSubmitting(true);
    try {
      const res = await onScanSubmit({
        eventId: event.id,
        eventTitle: event.title,
        qrRaw: rawText,
      });
      setFeedback({ ok: res.ok, message: res.message });
    } finally {
      setSubmitting(false);
    }
  };

  const stopCamera = async () => {
    if (qrRef.current) {
      try {
        if (qrRef.current.isScanning) {
          await qrRef.current.stop();
        }
        qrRef.current.clear();
      } catch {
        // ignore stop errors
      }
      qrRef.current = null;
    }
    setCameraActive(false);
  };

  const startCamera = async () => {
    setCameraError(null);
    setFeedback(null);
    try {
      await stopCamera();
      const instance = new Html5Qrcode(scannerId);
      qrRef.current = instance;
      await instance.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 220, height: 220 } },
        (decodedText) => {
          void processQrText(decodedText);
        },
        () => {}
      );
      setCameraActive(true);
    } catch {
      setCameraError(
        'Kamera tidak dapat diakses. Gunakan opsi unggah gambar QR atau input NIA manual di bawah.'
      );
      setCameraActive(false);
    }
  };

  useEffect(() => {
    return () => {
      void stopCamera();
    };
  }, []);

  const handleFileScan = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setFeedback(null);
    setCameraError(null);
    try {
      const instance = qrRef.current || new Html5Qrcode(scannerId);
      const decoded = await instance.scanFile(file, true);
      await processQrText(decoded);
    } catch {
      setFeedback({
        ok: false,
        message: 'Tidak ditemukan kode QR yang terbaca pada gambar tersebut.',
      });
    }
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualCode.trim()) return;
    await processQrText(manualCode.trim());
    setManualCode('');
  };

  const committeeTotal = Math.max(event.committeeCount || 0, eventAttendees.length);

  return (
    <div
      className="fixed inset-0 z-[70] bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-xl bg-white rounded-t-[28px] sm:rounded-[28px] max-h-[92vh] flex flex-col overflow-hidden shadow-2xl animate-aksara-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 bg-gradient-to-r from-[#1d4ed8] via-[#1356c4] to-[#0284c7] text-white flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <QrCode className="w-5 h-5 shrink-0" />
              <h2 className="text-base font-extrabold truncate">Absensi QR Panitia</h2>
            </div>
            <p className="text-xs text-white/85 truncate mt-0.5">
              {event.title} • {eventAttendees.length}/{committeeTotal} Hadir
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              void stopCamera();
              onClose();
            }}
            aria-label="Tutup scanner"
            className="w-9 h-9 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto flex flex-col gap-4">
          {/* Camera Container */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 flex flex-col items-center gap-3">
            <div
              id={scannerId}
              className={`w-full max-w-[300px] rounded-xl overflow-hidden bg-slate-900 ${
                cameraActive ? 'min-h-[220px]' : 'h-0'
              }`}
            />

            {!cameraActive && (
              <div className="py-4 text-center flex flex-col items-center gap-2 text-slate-600">
                <div className="w-14 h-14 rounded-2xl bg-blue-100 text-[#1d4ed8] flex items-center justify-center">
                  <QrCode className="w-7 h-7" />
                </div>
                <p className="text-xs max-w-xs leading-relaxed">
                  Arahkan kamera ke QR E-KTA anggota atau unggah gambar QR untuk mencatat kehadiran otomatis.
                </p>
              </div>
            )}

            <div className="flex flex-wrap justify-center gap-2">
              {cameraActive ? (
                <button
                  type="button"
                  onClick={() => void stopCamera()}
                  className="px-4 py-2 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <CameraOff className="w-4 h-4" />
                  <span>Hentikan Kamera</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void startCamera()}
                  className="px-4 py-2 rounded-full bg-[#1d4ed8] hover:bg-[#1e40af] text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Camera className="w-4 h-4" />
                  <span>Mulai Scan Kamera</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-4 py-2 rounded-full bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Upload className="w-4 h-4" />
                <span>Scan dari Foto</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileScan}
                className="hidden"
              />
            </div>

            {cameraError && (
              <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 px-3 py-2 rounded-xl text-center">
                {cameraError}
              </p>
            )}
          </div>

          {/* Feedback Alert */}
          {feedback && (
            <div
              className={`p-3 rounded-2xl text-xs font-semibold flex items-center gap-2 border ${
                feedback.ok
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-rose-50 border-rose-200 text-rose-700'
              }`}
            >
              {feedback.ok ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{feedback.message}</span>
            </div>
          )}

          {/* Manual NIA / Username Input */}
          <form onSubmit={handleManualSubmit} className="flex gap-2">
            <input
              type="text"
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value)}
              placeholder="Atau ketik NIA / username anggota..."
              className="flex-1 h-10 px-3.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            />
            <button
              type="submit"
              disabled={submitting || !manualCode.trim()}
              className="px-4 h-10 rounded-xl bg-[#057a55] hover:bg-[#046c4e] text-white text-xs font-bold disabled:opacity-50"
            >
              Catat
            </button>
          </form>

          {/* Quick Member Checklist */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-bold text-slate-800">
                Daftar Anggota ({eventAttendees.length} Hadir)
              </p>
              <div className="relative w-44">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchMember}
                  onChange={(e) => setSearchMember(e.target.value)}
                  placeholder="Cari nama..."
                  className="w-full h-8 pl-8 pr-2.5 rounded-lg border border-slate-200 text-[11px] focus:outline-none focus:ring-2 focus:ring-blue-500/25"
                />
              </div>
            </div>

            <div className="max-h-48 overflow-y-auto divide-y divide-slate-100 rounded-2xl border border-slate-200">
              {filteredMembers.map((m) => {
                const isHere =
                  attendedMemberIds.has(m.uid) ||
                  (m.nia !== '-' && attendedMemberIds.has(m.nia.trim().toUpperCase()));
                return (
                  <div
                    key={m.uid}
                    className="px-3 py-2 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900 truncate">{m.name}</p>
                      <p className="text-[10.5px] text-slate-500 tabular-nums truncate">
                        {m.nia} • {m.role}
                      </p>
                    </div>
                    {isHere ? (
                      <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[10.5px] font-bold inline-flex items-center gap-1 shrink-0">
                        <UserCheck className="w-3 h-3" />
                        <span>Hadir</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => void processQrText(m.nia !== '-' ? m.nia : m.uid)}
                        className="px-2.5 py-1 rounded-full bg-blue-50 hover:bg-blue-100 text-[#1d4ed8] text-[10.5px] font-bold shrink-0"
                      >
                        Tandai Hadir
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
