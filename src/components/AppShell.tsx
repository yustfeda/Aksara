import React from 'react';
import {
  Home,
  Calendar,
  Megaphone,
  BookOpen,
  IdCard,
  Briefcase,
  Network,
  ClipboardCheck,
  CalendarClock,
  UserCheck,
  LogIn,
} from 'lucide-react';
import type { MemberProfile, NavTab, QuickModalType } from '../types/aksara';
import { AksaraLogo, AksaraWordmark } from './AksaraLogo';
import { AvatarCircle } from './AvatarCircle';

interface AppShellProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onOpenModal: (modal: QuickModalType) => void;
  profile: MemberProfile | null;
  isSignedIn: boolean;
  eventBadge?: number;
  infoBadge?: number;
  prokerBadge?: number;
  children: React.ReactNode;
}

const NAV_ITEMS: {
  id: NavTab;
  label: string;
  icon: React.FC<{ className?: string }>;
  activeBg: string;
  activeShadow: string;
  inactiveBg: string;
  inactiveText: string;
  activeText: string;
}[] = [
  {
    id: 'beranda',
    label: 'Beranda',
    icon: Home,
    activeBg: 'bg-[#1847c6]',
    activeShadow: 'shadow-[0_10px_22px_-4px_rgba(24,71,198,0.48)]',
    inactiveBg: 'bg-[#e6eeff]',
    inactiveText: 'text-[#1847c6]',
    activeText: 'text-[#1847c6]',
  },
  {
    id: 'event',
    label: 'Event',
    icon: Calendar,
    activeBg: 'bg-[#d9480f]',
    activeShadow: 'shadow-[0_10px_22px_-4px_rgba(217,72,15,0.48)]',
    inactiveBg: 'bg-[#ffefe4]',
    inactiveText: 'text-[#d9480f]',
    activeText: 'text-[#d9480f]',
  },
  {
    id: 'info',
    label: 'Info & Kas',
    icon: Megaphone,
    activeBg: 'bg-[#7c3aed]',
    activeShadow: 'shadow-[0_10px_22px_-4px_rgba(124,58,237,0.48)]',
    inactiveBg: 'bg-[#f1eaff]',
    inactiveText: 'text-[#7c3aed]',
    activeText: 'text-[#7c3aed]',
  },
  {
    id: 'quran',
    label: "Al-Qur'an",
    icon: BookOpen,
    activeBg: 'bg-[#057a55]',
    activeShadow: 'shadow-[0_10px_22px_-4px_rgba(5,122,85,0.48)]',
    inactiveBg: 'bg-[#e0f5ec]',
    inactiveText: 'text-[#057a55]',
    activeText: 'text-[#057a55]',
  },
  {
    id: 'ekta',
    label: 'E-KTA',
    icon: IdCard,
    activeBg: 'bg-[#008891]',
    activeShadow: 'shadow-[0_10px_22px_-4px_rgba(0,136,145,0.48)]',
    inactiveBg: 'bg-[#dff5f7]',
    inactiveText: 'text-[#008891]',
    activeText: 'text-[#008891]',
  },
];

export const AppShell: React.FC<AppShellProps> = ({
  activeTab,
  onSelectTab,
  onOpenModal,
  profile,
  isSignedIn,
  eventBadge = 0,
  infoBadge = 0,
  prokerBadge = 0,
  children,
}) => {
  const showMobileTopHeader = activeTab === 'beranda';
  const getNavBadge = (id: NavTab) => {
    if (id === 'event') return eventBadge;
    if (id === 'info') return infoBadge;
    return 0;
  };

  return (
    <div className="min-h-screen bg-[#f4f8fc] flex flex-col lg:flex-row">
      {/* Desktop / Windows Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-72 lg:fixed lg:inset-y-0 lg:left-0 bg-white border-r border-slate-200/80 z-40 px-5 py-6 justify-between">
        <div className="flex flex-col gap-7 overflow-y-auto no-scrollbar">
          {/* Brand */}
          <button
            onClick={() => onSelectTab('beranda')}
            className="flex items-center gap-3 text-left group focus:outline-none"
          >
            <AksaraLogo size={44} className="transition-transform group-hover:scale-105" />
            <div className="min-w-0">
              <AksaraWordmark size="md" />
              <p className="text-[12px] font-medium text-[#00866a] truncate mt-0.5">
                Aspirasi, Karya, dan Suara
              </p>
            </div>
          </button>

          {/* Main Navigation */}
          <div className="flex flex-col gap-1.5">
            <p className="px-3 text-[11px] font-semibold text-slate-400 mb-1">
              Navigasi Utama
            </p>
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              const badge = getNavBadge(item.id);
              return (
                <button
                  key={item.id}
                  onClick={() => onSelectTab(item.id)}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-2xl text-sm font-semibold transition-all duration-150 ${
                    active
                      ? `${item.activeBg} text-white ${item.activeShadow}`
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <span
                    className={`relative w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      active ? 'bg-white/20 text-white' : `${item.inactiveBg} ${item.inactiveText}`
                    }`}
                  >
                    <Icon className="w-[18px] h-[18px]" />
                    {badge > 0 && (
                      <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-rose-600 text-white text-[9.5px] font-extrabold leading-none flex items-center justify-center ring-2 ring-white tabular-nums">
                        {badge > 99 ? '99+' : badge}
                      </span>
                    )}
                  </span>
                  <span className="whitespace-nowrap flex-1 text-left">{item.label}</span>
                  {badge > 0 && !active && (
                    <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 text-[10px] font-bold tabular-nums">
                      {badge > 99 ? '99+' : badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Quick Organization Links */}
          <div className="flex flex-col gap-1 pt-2 border-t border-slate-100">
            <p className="px-3 text-[11px] font-semibold text-slate-400 mb-1">
              Layanan OSIS
            </p>
            <button
              onClick={() => onOpenModal('proker')}
              className="flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors"
            >
              <Briefcase className="w-4 h-4 text-teal-600" />
              <span className="flex-1 text-left">Program Kerja</span>
              {prokerBadge > 0 && (
                <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-extrabold flex items-center justify-center tabular-nums">
                  {prokerBadge > 99 ? '99+' : prokerBadge}
                </span>
              )}
            </button>
            <button
              onClick={() => onSelectTab('piket')}
              className={`flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium transition-colors ${
                activeTab === 'piket'
                  ? 'bg-emerald-50 text-emerald-700 font-semibold'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <CalendarClock className="w-4 h-4 text-emerald-600" />
              <span>Piket Proker</span>
            </button>
            <button
              onClick={() => onOpenModal('kalender')}
              className="flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors"
            >
              <Calendar className="w-4 h-4 text-blue-600" />
              <span>Kalender OSIS</span>
            </button>
            <button
              onClick={() => onSelectTab('struktur')}
              className={`flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium transition-colors ${
                activeTab === 'struktur'
                  ? 'bg-violet-50 text-violet-700 font-semibold'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <Network className="w-4 h-4 text-violet-600" />
              <span>Struktur OSIS</span>
            </button>
            <button
              onClick={() => onOpenModal('absen')}
              className="flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors"
            >
              <ClipboardCheck className="w-4 h-4 text-indigo-600" />
              <span>Rekap Absen</span>
            </button>
          </div>
        </div>

        {/* Profile Footer */}
        <div className="pt-4 border-t border-slate-100 flex flex-col gap-2">
          {isSignedIn && profile ? (
            <button
              onClick={() => onSelectTab('profil')}
              className={`flex items-center gap-3 p-2.5 rounded-2xl transition-colors text-left ${
                activeTab === 'profil'
                  ? 'bg-blue-50 ring-1 ring-blue-200'
                  : 'hover:bg-slate-50'
              }`}
            >
              <AvatarCircle
                src={profile.photoURL}
                name={profile.name}
                className="w-10 h-10 border border-slate-200"
              />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-slate-900 truncate">{profile.name}</p>
                <p className="text-xs text-slate-500 truncate">{profile.role}</p>
              </div>
              <UserCheck className="w-4 h-4 text-teal-600 shrink-0" />
            </button>
          ) : (
            <button
              onClick={() => onOpenModal('auth')}
              className="w-full py-2.5 px-3 rounded-2xl bg-[#1847c6] hover:bg-[#1e40af] text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors shadow-sm"
            >
              <LogIn className="w-4 h-4" />
              <span>Masuk Akun AKSARA</span>
            </button>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-72 flex flex-col min-h-screen">
        {/* Mobile & Tablet Top Header */}
        {showMobileTopHeader && (
          <header className="lg:hidden sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-100/90 px-4 py-3 flex items-center justify-between gap-3">
            <button
              onClick={() => onSelectTab('beranda')}
              className="flex items-center gap-3 min-w-0 text-left"
            >
              <AksaraLogo size={38} />
              <div className="min-w-0">
                <AksaraWordmark size="md" />
                <p className="text-[10.5px] sm:text-xs font-medium text-[#00866a] truncate leading-tight mt-0.5">
                  Aspirasi, Karya, dan Suara
                </p>
              </div>
            </button>
            {isSignedIn && profile ? (
              <button
                onClick={() => onSelectTab('profil')}
                aria-label="Buka profil anggota"
                className="rounded-full border-2 border-slate-200/80 shadow-sm shrink-0 hover:scale-105 transition-transform"
              >
                <AvatarCircle src={profile.photoURL} name={profile.name} className="w-10 h-10" />
              </button>
            ) : (
              <button
                onClick={() => onOpenModal('auth')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#1847c6] text-white text-xs font-semibold shadow-sm shrink-0"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Masuk</span>
              </button>
            )}
          </header>
        )}

        {/* Active View Content */}
        <main className="flex-1 w-full max-w-6xl mx-auto pb-28 lg:pb-12">
          {children}
        </main>
      </div>

      {/* Mobile & Tablet Floating Bottom Navigation Bar */}
      <nav
        aria-label="Navigasi bawah AKSARA"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200/70 aksara-bottom-shadow pb-safe"
      >
        <div className="max-w-xl mx-auto grid grid-cols-5 items-end px-2 pt-1.5 pb-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive =
              activeTab === item.id ||
              ((activeTab === 'profil' || activeTab === 'struktur' || activeTab === 'piket') &&
                item.id === 'beranda');
            const badge =
              item.id === 'beranda' ? prokerBadge : getNavBadge(item.id);
            return (
              <button
                key={item.id}
                onClick={() => onSelectTab(item.id)}
                className="flex flex-col items-center justify-end gap-1 min-h-[50px] focus:outline-none group"
              >
                <div
                  className={`relative flex items-center justify-center transition-all duration-200 ${
                    isActive
                      ? `${item.activeBg} text-white w-12 h-8 sm:w-14 sm:h-9 rounded-full -translate-y-2.5 sm:-translate-y-3 border-[3px] border-white ${item.activeShadow}`
                      : `${item.inactiveBg} ${item.inactiveText} w-11 h-7 sm:w-12 sm:h-8 rounded-full group-hover:scale-105`
                  }`}
                >
                  <Icon className="w-[16px] h-[16px] sm:w-[18px] sm:h-[18px]" />
                  {badge > 0 && (
                    <span className="absolute -top-1.5 -right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-rose-600 text-white text-[9px] font-extrabold leading-none flex items-center justify-center ring-2 ring-white tabular-nums">
                      {badge > 99 ? '99+' : badge}
                    </span>
                  )}
                </div>
                <span
                  className={`text-[9.5px] sm:text-[11px] leading-none whitespace-nowrap transition-colors ${
                    isActive
                      ? `${item.activeText} font-semibold -mt-1 sm:-mt-1.5`
                      : `${item.inactiveText} font-medium opacity-85`
                  }`}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
