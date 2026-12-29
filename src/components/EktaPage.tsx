import React, { useRef, useState } from 'react';
import {
  IdCard,
  Pencil,
  RotateCw,
  QrCode,
  Download,
  BadgeCheck,
  LogIn,
} from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import { toPng } from 'html-to-image';
import { Mascot } from './Mascot';
import { AksaraLogo } from './AksaraLogo';
import { AvatarCircle } from './AvatarCircle';
import type { MemberProfile, QuickModalType } from '../types/aksara';

interface EktaPageProps {
  profile: MemberProfile | null;
  onOpenModal: (modal: QuickModalType) => void;
  onNotify: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export const EktaPage: React.FC<EktaPageProps> = ({
  profile,
  onOpenModal,
  onNotify,
}) => {
  const [flipped, setFlipped] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const cardFrontRef = useRef<HTMLDivElement | null>(null);

  if (!profile) {
    return (
      <div className="px-4 py-4 md:px-6 md:py-6 lg:px-8 lg:py-7 flex flex-col gap-5 animate-aksara-in">
        <section className="relative overflow-hidden rounded-[26px] bg-gradient-to-r from-[#1d4ed8] via-[#1356c4] to-[#00866a] text-white p-5 sm:p-6 shadow-[0_12px_28px_-10px_rgba(0,134,106,0.38)]">
          <div className="relative z-10 flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center shrink-0">
              <IdCard className="w-7 h-7 text-white" />
            </div>
            <div>
              <h1 className="text-lg sm:text-[24px] font-bold leading-tight">E-KTA Anggota</h1>
              <p className="text-xs sm:text-[13px] text-white/85 mt-0.5">
                Kartu identitas resmi &amp; QR absensi akun Anda
              </p>
            </div>
          </div>
        </section>

        <section className="aksara-card p-8 flex flex-col items-center text-center max-w-lg mx-auto w-full mt-4">
          <Mascot
            variant="kta"
            alt="Maskot E-KTA AKSARA"
            className="w-36 h-36 drop-shadow-sm"
          />
          <h2 className="mt-4 text-xl font-bold text-slate-900">Masuk untuk Membuka E-KTA</h2>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed max-w-sm">
            Data E-KTA resmi (nama, foto, NIA, jabatan, dan QR absensi) diambil langsung dari akun <b>AKSARA</b> Anda.
          </p>
          <button
            onClick={() => onOpenModal('auth')}
            className="mt-5 inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#1847c6] hover:bg-[#1e40af] text-white text-sm font-semibold shadow-sm transition-colors"
          >
            <LogIn className="w-4 h-4" />
            <span>Masuk Akun AKSARA</span>
          </button>
        </section>
      </div>
    );
  }

  const qrValue = JSON.stringify({
    app: 'AKSARA-OSIS',
    nia: profile.nia,
    name: profile.name,
    role: profile.role,
    period: profile.period,
  });

  const handleDownload = async () => {
    if (!cardFrontRef.current) return;
    setDownloading(true);
    try {
      if (flipped) setFlipped(false);
      await new Promise((r) => setTimeout(r, 120));
      const dataUrl = await toPng(cardFrontRef.current, {
        cacheBust: true,
        pixelRatio: 3,
      });
      const link = document.createElement('a');
      link.download = `E-KTA-AKSARA-${profile.nia || 'anggota'}.png`;
      link.href = dataUrl;
      link.click();
      onNotify('E-KTA berhasil diunduh dalam format PNG HD!');
    } catch {
      onNotify('Gagal mengunduh E-KTA. Coba ulangi beberapa saat lagi.', 'error');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="px-4 py-4 md:px-6 md:py-6 lg:px-8 lg:py-7 flex flex-col gap-5 animate-aksara-in">
      {/* Blue-Teal Hero Header */}
      <section className="relative overflow-hidden rounded-[26px] bg-gradient-to-r from-[#1d4ed8] via-[#1356c4] to-[#00866a] text-white p-5 sm:p-6 shadow-[0_12px_28px_-10px_rgba(0,134,106,0.38)]">
        <div className="pointer-events-none absolute -right-10 -top-12 w-44 h-44 rounded-full bg-white/10" />
        <div className="relative z-10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center shrink-0">
              <IdCard className="w-7 h-7 text-white" />
            </div>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-[24px] font-bold leading-tight tracking-tight">
                E-KTA Anggota
              </h1>
              <p className="text-xs sm:text-[13px] text-white/85 mt-0.5 leading-snug">
                Kartu identitas resmi &amp; QR absensi akun Anda
              </p>
            </div>
          </div>

          <button
            onClick={() => onOpenModal('edit-profil')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/20 hover:bg-white/30 border border-white/40 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <Pencil className="w-3.5 h-3.5" />
            <span>Edit</span>
          </button>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 flex flex-col gap-4">
          {/* Interactive 3D Flippable E-KTA Card */}
          <div
            className="perspective-1200 w-full max-w-[540px] mx-auto cursor-pointer select-none"
            onClick={() => setFlipped((f) => !f)}
            role="button"
            tabIndex={0}
            aria-label="Ketuk untuk membalik kartu E-KTA"
            onKeyDown={(e) => e.key === 'Enter' && setFlipped((f) => !f)}
          >
            <div
              className={`relative grid w-full transition-transform duration-500 transform-style-3d ${
                flipped ? 'rotate-y-180' : ''
              }`}
            >
              {/* FRONT FACE */}
              <div
                ref={cardFrontRef}
                className="backface-hidden col-start-1 row-start-1 rounded-[24px] overflow-hidden p-4 sm:p-6 min-h-[248px] sm:min-h-[296px] flex flex-col justify-between gap-3 text-white shadow-[0_18px_36px_-12px_rgba(15,23,42,0.35)]"
                style={{
                  background:
                    'linear-gradient(135deg, #1640a8 0%, #1d4ed8 46%, #007d87 100%)',
                  boxShadow:
                    '0 0 0 2.5px rgba(250, 204, 21, 0.85) inset, 0 18px 36px -12px rgba(15,23,42,0.35)',
                }}
              >
                <div className="pointer-events-none absolute -left-16 -bottom-16 w-60 h-60 rounded-full bg-white/10" />
                <div className="pointer-events-none absolute -right-12 -top-12 w-48 h-48 rounded-full bg-cyan-300/15" />
                <Mascot
                  variant="kta"
                  aria-hidden
                  className="pointer-events-none absolute right-14 bottom-2 w-32 h-32 sm:w-44 sm:h-44 opacity-[0.16]"
                />

                <div className="relative z-10 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
                    <AksaraLogo size={32} className="bg-white border-0 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-[11px] sm:text-xs font-extrabold tracking-wide leading-tight truncate">
                        AKSARA • E-KTA OSIS
                      </p>
                      <p className="text-[9px] sm:text-[10px] text-white/80 tracking-wider leading-tight truncate">
                        KARTU TANDA ANGGOTA
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full bg-white/20 backdrop-blur-sm border border-white/25 text-[8.5px] sm:text-[10px] font-bold tracking-wide shrink-0 max-w-[44%] truncate">
                    <BadgeCheck className="w-3 h-3 text-cyan-200 shrink-0" />
                    <span className="truncate">{profile.role.toUpperCase()}</span>
                  </span>
                </div>

                <div className="relative z-10 flex items-center justify-between gap-2.5 sm:gap-3 my-auto py-1">
                  <div className="flex items-center gap-2.5 sm:gap-4 min-w-0 flex-1">
                    <div className="w-14 h-14 sm:w-20 sm:h-20 rounded-full p-0.5 bg-gradient-to-tr from-amber-300 to-yellow-100 shadow-lg shrink-0">
                      <AvatarCircle
                        src={profile.photoURL}
                        name={profile.name}
                        className="w-full h-full"
                        textClassName="text-base sm:text-lg"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h2 className="text-sm sm:text-xl font-bold leading-snug break-words line-clamp-2">
                        {profile.name}
                      </h2>
                      <p className="text-[10.5px] sm:text-xs text-white/85 mt-0.5 truncate">
                        {profile.role}
                      </p>
                      <span className="mt-1.5 inline-block px-2 py-0.5 sm:px-2.5 rounded-full bg-white/20 backdrop-blur-sm text-[9px] sm:text-[10px] font-semibold max-w-full truncate">
                        Status OSIS: {profile.status}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col items-center gap-1 shrink-0">
                    <div className="p-1.5 rounded-xl bg-white shadow-md">
                      <QRCodeCanvas
                        value={qrValue}
                        size={60}
                        level="M"
                        bgColor="#ffffff"
                        fgColor="#0f172a"
                      />
                    </div>
                    <span className="text-[8.5px] sm:text-[9px] font-semibold tracking-wider text-white/90">
                      QR ABSEN
                    </span>
                  </div>
                </div>

                <div className="relative z-10 rounded-xl bg-slate-950/25 backdrop-blur-sm border border-white/15 px-3 py-2 grid grid-cols-3 gap-2 text-[10px] sm:text-[11px]">
                  <div className="min-w-0">
                    <p className="text-white/65 text-[8.5px] sm:text-[9px] font-semibold">NIA</p>
                    <p className="font-bold tabular-nums truncate">{profile.nia}</p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-white/65 text-[8.5px] sm:text-[9px] font-semibold">NIP</p>
                    <p className="font-bold tabular-nums truncate">{profile.nip || '-'}</p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-white/65 text-[8.5px] sm:text-[9px] font-semibold">PERIODE</p>
                    <p className="font-bold tabular-nums truncate">{profile.period}</p>
                  </div>
                </div>
              </div>

              {/* BACK FACE */}
              <div
                className="backface-hidden rotate-y-180 col-start-1 row-start-1 rounded-[24px] overflow-hidden p-4 sm:p-6 min-h-[248px] sm:min-h-[296px] flex flex-col justify-between gap-3 text-white shadow-[0_18px_36px_-12px_rgba(15,23,42,0.35)]"
                style={{
                  background:
                    'linear-gradient(135deg, #0f172a 0%, #1e3a8a 55%, #007d87 100%)',
                  boxShadow: '0 0 0 2.5px rgba(56, 189, 248, 0.7) inset',
                }}
              >
                <div className="flex items-center justify-between gap-2 border-b border-white/15 pb-2.5">
                  <div className="min-w-0">
                    <p className="text-[11px] sm:text-xs font-extrabold tracking-wide leading-tight">
                      FILIAL SMP NEGERI 2 CILELES
                    </p>
                    <p className="text-[9.5px] sm:text-[10px] text-cyan-200 mt-0.5">
                      Organisasi Siswa Intra Sekolah • Kabinet AKSARA
                    </p>
                  </div>
                  <AksaraLogo size={32} className="bg-white border-0 shrink-0" />
                </div>

                <div className="text-[10.5px] sm:text-xs text-white/90 leading-relaxed space-y-1 my-auto">
                  <p className="font-bold text-amber-300 text-[11px] sm:text-xs mb-1">
                    Ketentuan Kartu Tanda Anggota
                  </p>
                  <p>1. Kartu ini merupakan identitas resmi anggota OSIS AKSARA.</p>
                  <p>2. Tunjukkan QR Code saat absensi kegiatan, rapat, atau kepanitiaan.</p>
                  <p>3. Kartu tidak boleh dipindahtangankan kepada pihak lain.</p>
                  {profile.motto && (
                    <p className="italic text-cyan-100 pt-1 break-words">
                      &ldquo;{profile.motto}&rdquo;
                    </p>
                  )}
                </div>

                <div className="pt-2 border-t border-white/15 flex items-center justify-between gap-2 text-[9.5px] sm:text-[10px] text-white/80">
                  <span className="truncate">Periode Kabinet {profile.period}</span>
                  <span className="font-bold text-white tabular-nums shrink-0">{profile.nia}</span>
                </div>
              </div>
            </div>
          </div>

          <button
            onClick={() => setFlipped((f) => !f)}
            className="mx-auto inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors"
          >
            <RotateCw className="w-4 h-4" />
            <span>Ketuk kartu untuk membalik ({flipped ? 'Depan' : 'Belakang'})</span>
          </button>

          <div className="grid grid-cols-2 gap-3 max-w-[540px] w-full mx-auto">
            <button
              onClick={() => onOpenModal('qr-modal')}
              className="h-12 rounded-2xl bg-white border border-slate-200 hover:bg-slate-50 text-[#1d4ed8] text-sm font-semibold flex items-center justify-center gap-2 shadow-sm transition-colors"
            >
              <QrCode className="w-5 h-5" />
              <span>QR Absen</span>
            </button>
            <button
              onClick={handleDownload}
              disabled={downloading}
              className="h-12 rounded-2xl bg-[#00866a] hover:bg-[#00735b] text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-sm transition-colors disabled:opacity-60"
            >
              <Download className="w-5 h-5" />
              <span>{downloading ? 'Mengunduh...' : 'Unduh E-KTA'}</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 flex flex-col gap-4">
          <section className="rounded-[24px] p-5 bg-gradient-to-r from-[#eaf8fc] via-[#f4fbfe] to-[#ecf9f8] border border-cyan-200/70 flex items-center gap-4">
            <div className="w-20 h-20 sm:w-24 sm:h-24 shrink-0 flex items-center justify-center">
              <Mascot
                variant="kta"
                alt="Identitas Resmi Anggota"
                className="w-full h-full drop-shadow-sm"
              />
            </div>
            <div className="min-w-0 flex-1">
              <span className="inline-block px-3.5 py-1 rounded-full bg-[#ccf1f5] text-[#00748a] text-xs font-bold">
                Identitas Resmi Anggota
              </span>
              <p className="mt-2 text-[13px] sm:text-[14px] text-slate-700 leading-snug">
                Tunjukkan QR Code di E-KTA untuk absensi saat bertugas sebagai panitia.
              </p>
            </div>
          </section>

          <section className="aksara-card-sm p-5 sm:p-6">
            <h3 className="text-sm sm:text-[17px] font-bold text-[#1d4ed8]">Informasi E-KTA Akun Anda</h3>
            <p className="mt-2.5 text-[14px] text-slate-700 leading-relaxed">
              E-KTA ini hanya menampilkan identitas resmi akun{' '}
              <span className="font-semibold text-slate-900">{profile.name}</span> dan dapat
              diunduh dalam format PNG HD (depan) untuk dicetak maupun absensi QR acara OSIS.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
};
