import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import {
  X,
  QrCode,
  Camera,
  CameraOff,
  Upload,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  Clock,
} from 'lucide-react';
import { AvatarCircle } from './AvatarCircle';
import type { AksaraPiketAttendance, AksaraPiketSchedule } from '../types/aksara';

interface PiketQrScannerModalV1Props {
  schedule: AksaraPiketSchedule;
  todayStr: string;
  piketAttendance: AksaraPiketAttendance[];
  onClose: () => void;
  onScanSubmit: (params: {
    scheduleId: string;
    qrRaw: string;
  }) => Promise<{ ok: boolean; message: string; memberName?: string }>;
}

/**
 * Strict QR-ONLY Attendance Scanner for Piket Program Kerja.
 * No manual click-to-mark-present button and no manual text bypass:
 * attendance status changes ONLY by scanning a valid member QR from E-KTA or Profil.
 */
export const PiketQrScannerModalV1: React.FC<PiketQrScannerModalV1Props> = ({
  schedule,
  todayStr,
  piketAttendance,
  onClose,
  onScanSubmit,
}) => {
  const scannerId = 'aksara-piket-qr-reader-v1';
  const qrRef = useRef<Html5Qrcode | null>(null);
  const lastScanRef = useRef<{ text: string; ts: number }>({ text: '', ts: 0 });
  const fileInputRef = useRef<HTMLInputElement>(null);
  const isMountedRef = useRef(true);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [processing, setProcessing] = useState(false);

  const todayMap = useMemo(() => {
    const map = new Map<string, AksaraPiketAttendance>();
    for (const a of piketAttendance) {
      if (a.scheduleId === schedule.id && a.date === todayStr) {
        if (a.memberUid) map.set(a.memberUid, a);
        if (a.nia && a.nia !== '-') map.set(`nia:${a.nia.trim().toUpperCase()}`, a);
      }
    }
    return map;
  }, [piketAttendance, schedule.id, todayStr]);

  const presentCount = useMemo(() => {
    let count = 0;
    for (const m of schedule.members) {
      const hit =
        todayMap.get(m.uid) ||
        (m.nia && m.nia !== '-' ? todayMap.get(`nia:${m.nia.trim().toUpperCase()}`) : undefined);
      if (hit) count += 1;
    }
    return count;
  }, [schedule.members, todayMap]);

  const stopCamera = useCallback(async () => {
    const inst = qrRef.current;
    qrRef.current = null;
    if (inst) {
      try {
        if (inst.isScanning) {
          await inst.stop();
        }
        inst.clear();
      } catch {
        // ignore stop errors
      }
    }
    if (isMountedRef.current) setCameraActive(false);
  }, []);

  const processQrText = useCallback(
    async (rawText: string) => {
      const now = Date.now();
      if (lastScanRef.current.text === rawText && now - lastScanRef.current.ts < 2800) return;
      lastScanRef.current = { text: rawText, ts: now };
      setProcessing(true);
      try {
        const res = await onScanSubmit({
          scheduleId: schedule.id,
          qrRaw: rawText,
        });
        if (isMountedRef.current) {
          setFeedback({ ok: res.ok, message: res.message });
        }
      } finally {
        if (isMountedRef.current) setProcessing(false);
      }
    },
    [onScanSubmit, schedule.id]
  );

  const startCamera = useCallback(async () => {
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
      if (isMountedRef.current) setCameraActive(true);
    } catch {
      if (isMountedRef.current) {
        setCameraError(
          'Kamera tidak dapat diakses. Izinkan akses kamera browser atau gunakan opsi unggah foto QR resmi.'
        );
        setCameraActive(false);
      }
    }
  }, [processQrText, stopCamera]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      void stopCamera();
    };
  }, [stopCamera]);

  const handleFileScan = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setFeedback(null);
    setCameraError(null);
    setProcessing(true);
    try {
      const instance = qrRef.current || new Html5Qrcode(scannerId);
      const decoded = await instance.scanFile(file, true);
      await processQrText(decoded);
    } catch {
      setFeedback({
        ok: false,
        message: 'Tidak ditemukan kode QR yang terbaca pada foto tersebut.',
      });
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[80] bg-slate-900/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={() => {
        void stopCamera();
        onClose();
      }}
    >
      <div
        className="w-full sm:max-w-lg bg-white rounded-t-[28px] sm:rounded-[28px] max-h-[92vh] flex flex-col overflow-hidden shadow-2xl animate-aksara-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 bg-gradient-to-r from-[#057a55] via-[#0f766e] to-[#1d4ed8] text-white flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <QrCode className="w-5 h-5 shrink-0" />
              <h2 className="text-base font-extrabold truncate">Scan QR Kehadiran Piket</h2>
            </div>
            <p className="text-xs text-white/85 truncate mt-0.5">
              {schedule.programTitle} • {schedule.slotLabel} ({presentCount}/{schedule.members.length} Hadir)
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              void stopCamera();
              onClose();
            }}
            aria-label="Tutup scanner piket"
            className="w-9 h-9 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto flex flex-col gap-4">
          {/* Strict QR Verification Banner */}
          <div className="px-3.5 py-2.5 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-start gap-2.5 text-xs text-emerald-900">
            <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
            <p className="leading-snug">
              Absensi piket <b>wajib melalui scan QR</b> dari menu <b>Profil</b> atau <b>E-KTA</b>{' '}
              anggota yang bertugas. Status tidak dapat diubah dengan klik manual.
            </p>
          </div>

          {/* Camera Scanner Area */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3 flex flex-col items-center gap-3">
            <div
              id={scannerId}
              className={`w-full max-w-[300px] rounded-xl overflow-hidden bg-slate-900 ${
                cameraActive ? 'min-h-[220px]' : 'h-0'
              }`}
            />

            {!cameraActive && (
              <div className="py-4 text-center flex flex-col items-center gap-2 text-slate-600">
                <div className="w-14 h-14 rounded-2xl bg-emerald-100 text-[#057a55] flex items-center justify-center">
                  <QrCode className="w-7 h-7" />
                </div>
                <p className="text-xs max-w-xs leading-relaxed">
                  Tekan <b>Mulai Scan Kamera</b> lalu arahkan ke QR Absen milik anggota yang piket hari ini.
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
                  disabled={processing}
                  onClick={() => void startCamera()}
                  className="px-4 py-2 rounded-full bg-[#057a55] hover:bg-[#046c4e] text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-60"
                >
                  <Camera className="w-4 h-4" />
                  <span>Mulai Scan Kamera</span>
                </button>
              )}

              <button
                type="button"
                disabled={processing}
                onClick={() => fileInputRef.current?.click()}
                className="px-4 py-2 rounded-full bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-60"
              >
                <Upload className="w-4 h-4" />
                <span>Scan Foto QR</span>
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
              <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 px-3 py-2 rounded-xl text-center">
                {cameraError}
              </p>
            )}
          </div>

          {/* Scan Feedback */}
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

          {/* Read-only Assigned Duty Roster Status */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between text-xs font-bold text-slate-800">
              <span>Petugas Terjadwal ({presentCount}/{schedule.members.length} Hadir)</span>
              <span className="text-[11px] text-slate-500 font-medium tabular-nums">{todayStr}</span>
            </div>
            <div className="max-h-52 overflow-y-auto divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
              {schedule.members.map((m) => {
                const rec =
                  todayMap.get(m.uid) ||
                  (m.nia && m.nia !== '-'
                    ? todayMap.get(`nia:${m.nia.trim().toUpperCase()}`)
                    : undefined);
                return (
                  <div
                    key={m.uid}
                    className="px-3 py-2.5 flex items-center justify-between gap-2.5 text-xs"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <AvatarCircle
                        src={m.photoURL}
                        name={m.name}
                        className="w-9 h-9 border border-slate-200 shrink-0"
                        textClassName="text-[11px]"
                      />
                      <div className="min-w-0">
                        <p className="font-bold text-slate-900 truncate">{m.name}</p>
                        <p className="text-[10.5px] text-slate-500 tabular-nums truncate">
                          {m.nia}
                          {m.role ? ` • ${m.role}` : ''}
                        </p>
                      </div>
                    </div>
                    {rec ? (
                      <span className="px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10.5px] font-bold inline-flex items-center gap-1 shrink-0 tabular-nums">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Hadir {rec.time}</span>
                      </span>
                    ) : (
                      <span className="px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-700 text-[10.5px] font-semibold inline-flex items-center gap-1 shrink-0">
                        <Clock className="w-3 h-3" />
                        <span>Wajib Scan QR</span>
                      </span>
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
