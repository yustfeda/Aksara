import React, { useState } from 'react';
import {
  Mail,
  Lock,
  User,
  AtSign,
  Eye,
  EyeOff,
  Loader2,
  ShieldCheck,
  BookOpen,
  IdCard,
  ArrowLeft,
} from 'lucide-react';
import { Mascot } from './Mascot';
import { AksaraLogo, AksaraWordmark } from './AksaraLogo';

interface AuthGatePageProps {
  onLogin: (identifier: string, password: string) => Promise<void>;
  onRegister?: (
    email: string,
    password: string,
    name: string,
    extra?: { username?: string; kelas?: string; nia?: string; nip?: string; role?: string; regCode?: string }
  ) => Promise<void>;
  onResetPassword: (identifier: string) => Promise<void>;
  adminMode?: boolean;
  onBackHome?: () => void;
}

function translateAuthError(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes('invalid-credential') || msg.includes('wrong-password'))
    return 'Username/email atau kata sandi salah. Pastikan akun sudah terdaftar di aplikasi AKSARA.';
  if (msg.includes('user-not-found'))
    return 'Akun belum terdaftar. Silakan daftar terlebih dahulu pada tab Daftar Baru.';
  if (msg.includes('email-already-in-use'))
    return 'Email ini sudah terdaftar. Silakan masuk menggunakan tab Masuk.';
  if (msg.includes('weak-password'))
    return 'Kata sandi minimal 6 karakter.';
  if (msg.includes('invalid-email'))
    return 'Format email tidak valid.';
  if (msg.includes('too-many-requests'))
    return 'Terlalu banyak percobaan. Tunggu beberapa saat lalu coba lagi.';
  return msg || 'Terjadi kesalahan saat masuk. Coba ulangi.';
}

export const AuthGatePage: React.FC<AuthGatePageProps> = ({
  onLogin,
  onRegister,
  onResetPassword,
  adminMode = false,
  onBackHome,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [identifier, setIdentifier] = useState('');
  const [username, setUsername] = useState('');
  const [name, setName] = useState('');
  const [kelas, setKelas] = useState('');
  const [regCode, setRegCode] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMsg(null);
    setLoading(true);
    try {
      if (mode === 'login' || adminMode) {
        await onLogin(identifier, password);
      } else if (onRegister) {
        await onRegister(email, password, name, { username, kelas, regCode });
      }
    } catch (err) {
      setError(translateAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleForgot = async () => {
    const target = mode === 'login' ? identifier.trim() : email.trim();
    if (!target) {
      setError('Masukkan username, NIA, atau email Anda terlebih dahulu.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      await onResetPassword(target);
      setInfoMsg('Link reset kata sandi telah dikirim ke email terdaftar.');
    } catch (err) {
      setError(translateAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#eef4ff] via-[#f6faff] to-[#e6f7f2] flex items-center justify-center p-4 sm:p-6 lg:p-10">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
        {/* Left Brand Showcase */}
        <section className="hidden lg:flex lg:col-span-6 flex-col justify-between rounded-[32px] bg-gradient-to-br from-[#1640a8] via-[#1356c4] to-[#00866a] text-white p-9 shadow-[0_24px_50px_-16px_rgba(22,64,168,0.45)] relative overflow-hidden">
          <div className="pointer-events-none absolute -right-14 -top-14 w-64 h-64 rounded-full bg-white/10" />
          <div className="pointer-events-none absolute -left-16 -bottom-16 w-64 h-64 rounded-full bg-emerald-300/15" />

          <div className="relative z-10 flex items-center gap-3.5">
            <AksaraLogo size={50} className="bg-white border-0" />
            <div>
              <p className="text-2xl font-extrabold tracking-tight leading-none">AKSARA</p>
              <p className="text-xs text-white/85 mt-1">Aspirasi, Karya, dan Suara Siswa</p>
            </div>
          </div>

          <div className="relative z-10 my-6 flex flex-col items-center text-center">
            <Mascot
              variant="welcome"
              alt="Selamat Datang AKSARA"
              className="w-52 h-52 drop-shadow-2xl"
            />
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight leading-tight">
              {adminMode ? 'Panel Admin OSIS Digital' : 'Portal Resmi OSIS Digital'}
            </h1>
            <p className="mt-2 text-sm text-white/85 max-w-sm leading-relaxed">
              {adminMode ? (
                <>
                  Masuk menggunakan akun <b>Admin</b> atau pengurus yang ditunjuk untuk mengelola AKSARA.
                </>
              ) : (
                <>
                  Masuk menggunakan <b>username</b>, <b>NIA</b>, atau <b>email</b> yang terdaftar di aplikasi AKSARA.
                </>
              )}
            </p>
          </div>

          <div className="relative z-10 grid grid-cols-3 gap-3 text-xs font-medium">
            <div className="p-3 rounded-2xl bg-white/12 backdrop-blur-sm flex flex-col items-center text-center gap-1.5">
              <ShieldCheck className="w-5 h-5 text-cyan-200" />
              <span>Akun Resmi OSIS</span>
            </div>
            <div className="p-3 rounded-2xl bg-white/12 backdrop-blur-sm flex flex-col items-center text-center gap-1.5">
              <BookOpen className="w-5 h-5 text-emerald-200" />
              <span>Al-Qur&apos;an 114 Surah</span>
            </div>
            <div className="p-3 rounded-2xl bg-white/12 backdrop-blur-sm flex flex-col items-center text-center gap-1.5">
              <IdCard className="w-5 h-5 text-amber-200" />
              <span>E-KTA &amp; QR</span>
            </div>
          </div>
        </section>

        {/* Right Auth Card */}
        <section className="lg:col-span-6 aksara-card p-6 sm:p-8 flex flex-col justify-center animate-aksara-in">
          {/* Mobile Header with Exact Mascot */}
          <div className="lg:hidden flex flex-col items-center text-center mb-5">
            <div className="flex items-center gap-2.5 mb-2">
              <AksaraLogo size={42} />
              <AksaraWordmark size="md" />
            </div>
            <Mascot
              variant="welcome"
              alt="Selamat Datang AKSARA"
              className="w-28 h-28"
            />
            <p className="text-xs font-medium text-[#00866a] mt-1">
              {adminMode
                ? 'Masuk khusus Admin & pengurus berwenang'
                : 'Masuk dengan username, NIA, atau email terdaftar'}
            </p>
          </div>

          <div className="hidden lg:block mb-5">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#00866a] bg-[#e0f5ec] px-3 py-1 rounded-full mb-2">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{adminMode ? 'Panel Admin AKSARA' : 'Akun Resmi AKSARA'}</span>
            </span>
            <h2 className="text-2xl font-extrabold text-slate-900">
              {adminMode
                ? 'Masuk Panel Admin'
                : mode === 'login'
                  ? 'Masuk ke Akun Anda'
                  : 'Daftar Anggota Baru'}
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              {adminMode
                ? 'Masukkan email Admin atau username pengurus yang terdaftar.'
                : mode === 'login'
                  ? 'Masukkan username dan kata sandi akun Anda.'
                  : 'Buat akun baru lengkap dengan username unik Anda.'}
            </p>
          </div>

          {/* Mode Toggle Tabs (hidden on admin login route) */}
          {!adminMode && (
            <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-2xl mb-5">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                  setInfoMsg(null);
                }}
                className={`py-2.5 rounded-xl text-sm font-bold transition-all ${
                  mode === 'login'
                    ? 'bg-white text-[#1847c6] shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Masuk
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError(null);
                  setInfoMsg(null);
                }}
                className={`py-2.5 rounded-xl text-sm font-bold transition-all ${
                  mode === 'register'
                    ? 'bg-white text-[#057a55] shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Daftar Baru
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
            {mode === 'login' ? (
              <div className="relative">
                <AtSign className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="username"
                  autoComplete="username"
                  className="w-full h-12 pl-11 pr-4 rounded-2xl border border-slate-200 bg-slate-50/50 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:bg-white"
                />
              </div>
            ) : (
              <>
                <div className="relative">
                  <User className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Nama Lengkap"
                    className="w-full h-12 pl-11 pr-4 rounded-2xl border border-slate-200 bg-slate-50/50 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:bg-white"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="relative">
                    <AtSign className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={username}
                      onChange={(e) => setUsername(e.target.value.replace(/\s+/g, ''))}
                      placeholder="username"
                      className="w-full h-12 pl-11 pr-4 rounded-2xl border border-slate-200 bg-slate-50/50 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:bg-white"
                    />
                  </div>
                  <input
                    type="text"
                    value={kelas}
                    onChange={(e) => setKelas(e.target.value)}
                    placeholder="Kelas / Jabatan"
                    className="w-full h-12 px-4 rounded-2xl border border-slate-200 bg-slate-50/50 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:bg-white"
                  />
                </div>
                <div className="relative">
                  <Mail className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email aktif"
                    autoComplete="email"
                    className="w-full h-12 pl-11 pr-4 rounded-2xl border border-slate-200 bg-slate-50/50 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:bg-white"
                  />
                </div>
                <div>
                  <input
                    type="text"
                    required
                    value={regCode}
                    onChange={(e) => setRegCode(e.target.value.toUpperCase())}
                    placeholder="Kode Registrasi OSIS (Wajib dari Admin)"
                    className="w-full h-12 px-4 rounded-2xl border border-slate-200 bg-slate-50/50 text-sm uppercase tracking-wider focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:bg-white"
                  />
                  <p className="mt-1 px-1 text-[11px] text-slate-500">
                    Wajib diisi sesuai kode resmi dari Admin OSIS.
                  </p>
                </div>
              </>
            )}

            <div className="relative">
              <Lock className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={showPass ? 'text' : 'password'}
                required
                minLength={!adminMode && mode === 'register' ? 6 : undefined}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Kata Sandi"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                className="w-full h-12 pl-11 pr-12 rounded-2xl border border-slate-200 bg-slate-50/50 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:bg-white"
              />
              <button
                type="button"
                onClick={() => setShowPass((s) => !s)}
                aria-label={showPass ? 'Sembunyikan sandi' : 'Lihat sandi'}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
              >
                {showPass ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>

            {mode === 'login' && (
              <div className="flex justify-end -mt-1">
                <button
                  type="button"
                  onClick={handleForgot}
                  className="text-xs font-semibold text-[#1847c6] hover:underline"
                >
                  Lupa kata sandi?
                </button>
              </div>
            )}

            {error && (
              <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-700 leading-relaxed">
                {error}
              </div>
            )}

            {infoMsg && (
              <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-700 leading-relaxed">
                {infoMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className={`mt-1 h-12 rounded-2xl text-white text-sm font-bold shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-60 ${
                mode === 'login'
                  ? 'bg-[#1847c6] hover:bg-[#1e40af]'
                  : 'bg-[#057a55] hover:bg-[#046c4e]'
              }`}
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>
                {adminMode
                  ? 'Masuk Panel Admin'
                  : mode === 'login'
                    ? 'Masuk ke AKSARA'
                    : 'Daftar & Masuk'}
              </span>
            </button>
          </form>

          {adminMode && onBackHome && (
            <button
              type="button"
              onClick={onBackHome}
              className="mt-5 w-full flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Kembali ke Halaman Utama</span>
            </button>
          )}
        </section>
      </div>
    </div>
  );
};
