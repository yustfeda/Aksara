import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Search,
  Bookmark,
  ArrowLeft,
  Volume2,
  Square,
  Loader2,
} from 'lucide-react';
import { AKSARA_ASSETS } from '../assets/assets';
import { Mascot } from './Mascot';
import { ALL_SURAHS, FALLBACK_AYAT } from '../data/surahs';
import type { SurahAyat, SurahSummary } from '../types/aksara';

interface QuranPageProps {
  favoriteSurahs: number[];
  onToggleFavorite: (nomor: number) => void;
  selectedSurahNumber: number | null;
  onSelectSurahNumber: (nomor: number | null) => void;
}

type QuranFilter = 'semua' | 'favorit' | 'mekah' | 'madinah';

export const QuranPage: React.FC<QuranPageProps> = ({
  favoriteSurahs,
  onToggleFavorite,
  selectedSurahNumber,
  onSelectSurahNumber,
}) => {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<QuranFilter>('semua');
  const [verses, setVerses] = useState<SurahAyat[]>([]);
  const [loadingVerses, setLoadingVerses] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [playingAudio, setPlayingAudio] = useState(false);
  const [surahAudioUrl, setSurahAudioUrl] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const activeSurah: SurahSummary | null = useMemo(
    () => ALL_SURAHS.find((s) => s.nomor === selectedSurahNumber) || null,
    [selectedSurahNumber]
  );

  // Fetch verses when opening a Surah
  useEffect(() => {
    if (!selectedSurahNumber) {
      setVerses([]);
      setSurahAudioUrl(null);
      if (audioRef.current) {
        audioRef.current.pause();
        setPlayingAudio(false);
      }
      return;
    }

    let cancelled = false;
    setLoadingVerses(true);
    setLoadError(null);

    const cacheKey = `aksara_surah_${selectedSurahNumber}`;
    try {
      const cached = localStorage.getItem(cacheKey);
      if (cached) {
        const parsed = JSON.parse(cached) as { ayat: SurahAyat[]; audio?: string };
        setVerses(parsed.ayat);
        setSurahAudioUrl(parsed.audio || null);
        setLoadingVerses(false);
        return;
      }
    } catch {
      // ignore storage errors
    }

    fetch(`https://equran.id/api/v2/surat/${selectedSurahNumber}`)
      .then((res) => {
        if (!res.ok) throw new Error('Gagal memuat surah');
        return res.json();
      })
      .then((json) => {
        if (cancelled) return;
        const ayatList: SurahAyat[] = json?.data?.ayat || [];
        const fullAudio: string | undefined =
          json?.data?.audioFull?.['05'] || json?.data?.audioFull?.['01'];
        if (ayatList.length > 0) {
          setVerses(ayatList);
          setSurahAudioUrl(fullAudio || null);
          try {
            localStorage.setItem(
              cacheKey,
              JSON.stringify({ ayat: ayatList, audio: fullAudio })
            );
          } catch {
            // quota full or blocked
          }
        } else {
          throw new Error('Ayat kosong');
        }
      })
      .catch(() => {
        if (cancelled) return;
        if (FALLBACK_AYAT[selectedSurahNumber]) {
          setVerses(FALLBACK_AYAT[selectedSurahNumber]);
        } else {
          setLoadError('Koneksi ke server Al-Qur’an sedang tidak tersedia. Coba beberapa saat lagi.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingVerses(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedSurahNumber]);

  const togglePlayAudio = () => {
    if (!surahAudioUrl) return;
    if (!audioRef.current) {
      audioRef.current = new Audio(surahAudioUrl);
      audioRef.current.onended = () => setPlayingAudio(false);
    }
    if (playingAudio) {
      audioRef.current.pause();
      setPlayingAudio(false);
    } else {
      audioRef.current.play().catch(() => setPlayingAudio(false));
      setPlayingAudio(true);
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ALL_SURAHS.filter((s) => {
      if (filter === 'favorit' && !favoriteSurahs.includes(s.nomor)) return false;
      if (filter === 'mekah' && s.tempatTurun !== 'Mekah') return false;
      if (filter === 'madinah' && s.tempatTurun !== 'Madinah') return false;
      if (!q) return true;
      return (
        s.namaLatin.toLowerCase().includes(q) ||
        s.arti.toLowerCase().includes(q) ||
        String(s.nomor) === q ||
        s.nama.includes(search.trim())
      );
    });
  }, [favoriteSurahs, filter, search]);

  // Surah Reader View
  if (activeSurah) {
    const isFav = favoriteSurahs.includes(activeSurah.nomor);
    return (
      <div className="px-4 py-4 md:px-6 md:py-6 lg:px-8 lg:py-7 flex flex-col gap-4 animate-aksara-in">
        {/* Reader Header */}
        <section className="relative overflow-hidden rounded-[26px] bg-gradient-to-r from-[#057a55] via-[#047857] to-[#0f766e] text-white p-5 sm:p-6 shadow-md">
          <div className="flex items-center justify-between gap-3">
            <button
              onClick={() => onSelectSurahNumber(null)}
              className="w-10 h-10 rounded-xl bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors shrink-0"
              aria-label="Kembali ke daftar surah"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="text-center flex-1 min-w-0">
              <p className="font-arabic text-2xl leading-none">{activeSurah.nama}</p>
              <h1 className="text-xl sm:text-2xl font-bold mt-1">{activeSurah.namaLatin}</h1>
              <p className="text-xs text-white/85 mt-0.5">
                {activeSurah.arti} • {activeSurah.jumlahAyat} Ayat • {activeSurah.tempatTurun}
              </p>
            </div>
            <button
              onClick={() => onToggleFavorite(activeSurah.nomor)}
              className="w-10 h-10 rounded-xl bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors shrink-0"
              aria-label={isFav ? 'Hapus dari favorit' : 'Simpan ke favorit'}
            >
              <Bookmark className={`w-5 h-5 ${isFav ? 'fill-amber-300 text-amber-300' : 'text-white'}`} />
            </button>
          </div>

          {surahAudioUrl && (
            <div className="mt-4 flex justify-center">
              <button
                onClick={togglePlayAudio}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/20 hover:bg-white/30 text-xs font-semibold transition-colors"
              >
                {playingAudio ? (
                  <>
                    <Square className="w-3.5 h-3.5 fill-current" />
                    <span>Hentikan Murottal</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-4 h-4" />
                    <span>Putar Audio Murottal</span>
                  </>
                )}
              </button>
            </div>
          )}
        </section>

        {/* Bismillah header for non-At-Taubah/non-Al-Fatihah */}
        {activeSurah.nomor !== 1 && activeSurah.nomor !== 9 && (
          <div className="aksara-card-sm py-5 px-4 text-center">
            <p className="font-arabic text-2xl sm:text-3xl text-slate-900" dir="rtl">
              بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ
            </p>
          </div>
        )}

        {loadingVerses ? (
          <div className="py-16 flex flex-col items-center justify-center gap-3 text-slate-500">
            <Loader2 className="w-7 h-7 animate-spin text-[#057a55]" />
            <p className="text-sm font-medium">Memuat ayat Surah {activeSurah.namaLatin}...</p>
          </div>
        ) : loadError ? (
          <div className="aksara-card-sm p-6 text-center text-sm text-rose-600">{loadError}</div>
        ) : (
          <div className="flex flex-col gap-3">
            {verses.map((ayat) => (
              <article key={ayat.nomorAyat} className="aksara-card-sm p-5 flex flex-col gap-3">
                <div className="flex items-start justify-between gap-4">
                  <span className="w-9 h-9 rounded-full bg-[#e0f5ec] text-[#057a55] text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
                    {ayat.nomorAyat}
                  </span>
                  <p
                    dir="rtl"
                    className="font-arabic flex-1 text-right text-xl sm:text-[28px] text-slate-900 leading-[2.2]"
                  >
                    {ayat.teksArab}
                  </p>
                </div>
                <div className="pt-2 border-t border-slate-100 flex flex-col gap-1">
                  <p className="text-xs sm:text-sm italic text-[#057a55] font-medium leading-relaxed">
                    {ayat.teksLatin}
                  </p>
                  <p className="text-sm text-slate-700 leading-relaxed">{ayat.teksIndonesia}</p>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    );
  }

  // Main Surah List View (exact match to Screenshot_20261225-102803)
  return (
    <div className="px-4 py-4 md:px-6 md:py-6 lg:px-8 lg:py-7 flex flex-col gap-4 animate-aksara-in">
      {/* Teal Hero Banner */}
      <section className="relative overflow-hidden rounded-[26px] bg-gradient-to-r from-[#057a55] via-[#078962] to-[#0f9b8e] text-white p-5 sm:p-6 shadow-[0_12px_28px_-10px_rgba(5,122,85,0.4)]">
        <div className="pointer-events-none absolute -right-10 -top-12 w-44 h-44 rounded-full bg-white/10" />
        <div className="relative z-10 flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center shrink-0">
            <BookOpen className="w-7 h-7 text-white" />
          </div>
          <div className="min-w-0">
            <span className="inline-block px-3 py-0.5 rounded-full bg-white/20 text-[11px] font-semibold mb-1.5 tabular-nums">
              {favoriteSurahs.length} Surah Favorit
            </span>
            <h1 className="text-lg sm:text-[24px] font-bold leading-tight tracking-tight">
              Al-Qur&apos;an Digital
            </h1>
            <p className="text-xs sm:text-[13px] text-white/85 mt-1 leading-snug">
              114 Surah &amp; 6.236 Ayat lengkap tersedia langsung di aplikasi
            </p>
          </div>
        </div>
      </section>

      {/* Mushaf Banner + Owl Card side-by-side on desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <section className="relative overflow-hidden rounded-[24px] lg:col-span-7 min-h-[150px] flex items-center shadow-sm">
          <img
            src={AKSARA_ASSETS.quranBanner}
            alt="Mushaf Lengkap 114 Surah"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0e5a49]/85 via-[#0e5a49]/55 to-transparent" />
          <div className="relative z-10 p-5 sm:p-6 max-w-md text-white">
            <span className="inline-block px-3.5 py-1 rounded-full bg-white/95 text-[#057a55] text-xs font-bold shadow-sm">
              Mushaf Lengkap 114 Surah
            </span>
            <h2 className="mt-3 text-lg sm:text-xl font-bold leading-snug">
              Ketuk Surah Untuk Membaca Ayat
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-white/90">
              Teks Arab, Transliterasi Latin &amp; Terjemahan Indonesia
            </p>
          </div>
        </section>

        <section className="lg:col-span-5 rounded-[24px] p-4 sm:p-5 bg-gradient-to-r from-[#f1fbf7] via-white to-[#eefaf5] border border-emerald-200/80 shadow-sm flex items-center gap-4">
          <div className="w-20 h-20 sm:w-24 sm:h-24 shrink-0 flex items-center justify-center">
            <Mascot
              variant="quran"
              alt="Tenang dan Penuh Berkah"
              className="w-full h-full drop-shadow-sm"
            />
          </div>
          <div className="min-w-0 flex-1">
            <span className="inline-block px-3.5 py-1 rounded-full bg-[#dcf5ea] text-[#057a55] text-xs font-bold">
              Tenang &amp; Penuh Berkah
            </span>
            <p className="mt-2 text-[13px] sm:text-[14px] text-slate-700 leading-snug">
              Luangkan sejenak membaca ayat suci agar hati lebih tenang &amp; fokus.
            </p>
          </div>
        </section>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari nama surah, arti, atau nomor (1–114)..."
          className="w-full h-12 sm:h-13 pl-12 pr-4 rounded-2xl bg-white border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-400 shadow-sm"
        />
      </div>

      {/* Filter Chips with Orange Favorite Count Badge */}
      <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar pt-2 pb-1">
        {(
          [
            { id: 'semua', label: 'Semua' },
            { id: 'favorit', label: 'Favorit', badge: favoriteSurahs.length },
            { id: 'mekah', label: 'Mekah' },
            { id: 'madinah', label: 'Madinah' },
          ] as { id: QuranFilter; label: string; badge?: number }[]
        ).map((f) => {
          const active = filter === f.id;
          return (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className={`relative px-4 py-2 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-all ${
                active
                  ? 'bg-[#dcfce7] text-[#057a55] border border-[#bbf7d0]'
                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              {f.label}
              {typeof f.badge === 'number' && f.badge > 0 && (
                <span className="absolute -top-2 -right-1.5 min-w-[20px] h-5 px-1 rounded-full bg-amber-500 text-white text-[10px] font-bold flex items-center justify-center border-2 border-[#f4f8fc] tabular-nums">
                  {f.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Surah List (Responsive 1 col mobile, 2 cols tablet, 3 cols desktop) */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
        {filtered.map((s) => {
          const isFav = favoriteSurahs.includes(s.nomor);
          return (
            <div
              key={s.nomor}
              className="aksara-card-sm p-4 flex items-center gap-3.5 hover:border-emerald-200 transition-all"
            >
              <button
                onClick={() => onSelectSurahNumber(s.nomor)}
                className="flex items-center gap-3.5 flex-1 min-w-0 text-left"
              >
                <span className="w-11 h-11 rounded-full bg-[#dff5f0] text-[#057a55] text-sm font-bold flex items-center justify-center shrink-0 tabular-nums">
                  {s.nomor}
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="text-[15px] font-bold text-slate-900 truncate">{s.namaLatin}</h3>
                  <p className="text-[12px] text-slate-500 truncate mt-0.5">
                    {s.arti} • {s.jumlahAyat} Ayat • {s.tempatTurun}
                  </p>
                </div>
                <span className="font-arabic text-xl text-[#1d4ed8] shrink-0 leading-none">
                  {s.nama}
                </span>
              </button>

              <button
                onClick={() => onToggleFavorite(s.nomor)}
                aria-label={isFav ? `Hapus ${s.namaLatin} dari favorit` : `Tambahkan ${s.namaLatin} ke favorit`}
                className="p-2 rounded-xl hover:bg-amber-50 transition-colors shrink-0"
              >
                <Bookmark
                  className={`w-5 h-5 ${
                    isFav ? 'fill-amber-500 text-amber-500' : 'text-slate-400 hover:text-amber-500'
                  }`}
                />
              </button>
            </div>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="py-12 flex flex-col items-center text-center gap-2 text-slate-500">
          <Mascot
            variant="confused"
            alt="Surah tidak ditemukan"
            className="w-24 h-24 drop-shadow-sm"
          />
          <p className="text-sm font-semibold text-slate-800">
            {filter === 'favorit' ? 'Belum ada surah favorit' : 'Surah tidak ditemukan'}
          </p>
          <p className="text-xs max-w-xs">
            {filter === 'favorit'
              ? 'Ketuk ikon penanda pada surah untuk menyimpannya di daftar favorit.'
              : 'Coba ubah kata kunci pencarian atau pilih filter lainnya.'}
          </p>
        </div>
      )}
    </div>
  );
};
