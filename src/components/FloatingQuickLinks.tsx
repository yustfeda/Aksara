import React, { useEffect, useMemo, useState } from 'react';
import {
  Link2,
  Globe,
  Bookmark,
  Megaphone,
  Calendar,
  Wallet,
  ExternalLink,
} from 'lucide-react';
import type {
  AksaraFloatingLink,
  FloatingLinkColor,
  FloatingLinkIcon,
} from '../types/aksara';

export const LINK_COLOR_MAP: Record<
  FloatingLinkColor,
  { bg: string; hover: string; shadow: string; softBg: string; softText: string; label: string }
> = {
  blue: {
    bg: 'bg-[#1d4ed8]',
    hover: 'hover:bg-[#1e40af]',
    shadow: 'shadow-[0_8px_20px_-6px_rgba(29,78,216,0.55)]',
    softBg: 'bg-blue-50',
    softText: 'text-[#1d4ed8]',
    label: 'Biru',
  },
  emerald: {
    bg: 'bg-[#057a55]',
    hover: 'hover:bg-[#046c4e]',
    shadow: 'shadow-[0_8px_20px_-6px_rgba(5,122,85,0.55)]',
    softBg: 'bg-emerald-50',
    softText: 'text-[#057a55]',
    label: 'Hijau',
  },
  violet: {
    bg: 'bg-[#7c3aed]',
    hover: 'hover:bg-[#6d28d9]',
    shadow: 'shadow-[0_8px_20px_-6px_rgba(124,58,237,0.55)]',
    softBg: 'bg-violet-50',
    softText: 'text-[#7c3aed]',
    label: 'Ungu',
  },
  amber: {
    bg: 'bg-[#d97706]',
    hover: 'hover:bg-[#b45309]',
    shadow: 'shadow-[0_8px_20px_-6px_rgba(217,119,6,0.55)]',
    softBg: 'bg-amber-50',
    softText: 'text-amber-700',
    label: 'Oranye',
  },
  rose: {
    bg: 'bg-[#e11d48]',
    hover: 'hover:bg-[#be123c]',
    shadow: 'shadow-[0_8px_20px_-6px_rgba(225,29,72,0.55)]',
    softBg: 'bg-rose-50',
    softText: 'text-rose-600',
    label: 'Merah',
  },
  teal: {
    bg: 'bg-[#0d9488]',
    hover: 'hover:bg-[#0f766e]',
    shadow: 'shadow-[0_8px_20px_-6px_rgba(13,148,136,0.55)]',
    softBg: 'bg-teal-50',
    softText: 'text-teal-700',
    label: 'Teal',
  },
};

export const FloatingLinkIconGlyph: React.FC<{
  icon: FloatingLinkIcon;
  className?: string;
}> = ({ icon, className = 'w-4 h-4' }) => {
  switch (icon) {
    case 'globe':
      return <Globe className={className} />;
    case 'sparkles':
      return <Bookmark className={className} />;
    case 'megaphone':
      return <Megaphone className={className} />;
    case 'calendar':
      return <Calendar className={className} />;
    case 'wallet':
      return <Wallet className={className} />;
    default:
      return <Link2 className={className} />;
  }
};

interface FloatingQuickLinksProps {
  links: AksaraFloatingLink[];
}

/**
 * Floating quick-link icon (v1) anchored at right-lower side.
 * Shows one active icon briefly (4.5s), then PAUSES hidden for 5 seconds before showing the next icon.
 */
export const FloatingQuickLinks: React.FC<FloatingQuickLinksProps> = ({ links }) => {
  const activeFloating = useMemo(
    () =>
      links.filter(
        (l) => l.active && (l.placement === 'floating' || l.placement === 'both')
      ),
    [links]
  );

  const [index, setIndex] = useState(0);
  const [visible, setVisible] = useState(true);
  const [pulseKey, setPulseKey] = useState(0);

  useEffect(() => {
    if (activeFloating.length === 0) return;

    let timer: number | undefined;
    if (visible) {
      // Display briefly (4.5s), then hide for the 5-second pause
      timer = window.setTimeout(() => {
        setVisible(false);
      }, 4500);
    } else {
      // 5-second pause (jeda tiap 5 detik) before appearing again with next icon
      timer = window.setTimeout(() => {
        setIndex((prev) => (prev + 1) % activeFloating.length);
        setPulseKey((k) => k + 1);
        setVisible(true);
      }, 5000);
    }

    return () => {
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [activeFloating.length, visible]);

  if (activeFloating.length === 0 || !visible) return null;

  const current = activeFloating[index % activeFloating.length];
  const style = LINK_COLOR_MAP[current.color] || LINK_COLOR_MAP.blue;

  return (
    <div
      key={pulseKey}
      className="fixed bottom-20 right-3 lg:bottom-6 lg:right-6 z-30 animate-aksara-in"
    >
      <a
        href={current.url}
        target="_blank"
        rel="noopener noreferrer"
        title={current.title}
        className={`group flex items-center gap-2 pl-2.5 pr-3 py-2 rounded-full text-white text-[11px] sm:text-xs font-semibold ${style.bg} ${style.hover} ${style.shadow} border border-white/30 transition-all hover:scale-105 max-w-[180px] sm:max-w-[220px]`}
      >
        <span className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center shrink-0">
          <FloatingLinkIconGlyph icon={current.icon} className="w-3.5 h-3.5" />
        </span>
        <span className="truncate">{current.title}</span>
        <ExternalLink className="w-3 h-3 opacity-80 shrink-0" />
      </a>
    </div>
  );
};
