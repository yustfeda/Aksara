import React from 'react';
import { AKSARA_ASSETS } from '../assets/assets';

export type MascotVariant =
  | 'quran'
  | 'confused'
  | 'welcome'
  | 'kta'
  | 'wave'
  | 'info';

const MASCOT_MAP: Record<MascotVariant, { src: string; defaultAlt: string; clipClass: string }> = {
  quran: {
    src: AKSARA_ASSETS.owlQuran,
    defaultAlt: "Maskot AKSARA membaca Al-Qur'an",
    clipClass: '',
  },
  confused: {
    src: AKSARA_ASSETS.owlConfused,
    defaultAlt: 'Maskot AKSARA bertanya',
    // Trim right-edge neighbor sprite sliver beyond the transparent gap (13.42%)
    clipClass: '[clip-path:inset(0_13.5%_0_0)]',
  },
  welcome: {
    src: AKSARA_ASSETS.owlWelcome,
    defaultAlt: 'Maskot AKSARA selamat datang',
    // Trim bottom-edge neighbor sprite tuft at y=963 (4.5% from bottom)
    clipClass: '[clip-path:inset(0_0_4.5%_0)]',
  },
  kta: {
    src: AKSARA_ASSETS.owlKta,
    defaultAlt: 'Maskot AKSARA menunjukkan E-KTA',
    clipClass: '',
  },
  wave: {
    src: AKSARA_ASSETS.owlWave,
    defaultAlt: 'Maskot AKSARA melambaikan tangan',
    clipClass: '',
  },
  info: {
    src: AKSARA_ASSETS.owlInfo,
    defaultAlt: 'Maskot AKSARA membawa papan informasi',
    clipClass: '',
  },
};

interface MascotProps {
  variant: MascotVariant;
  alt?: string;
  className?: string;
  'aria-hidden'?: boolean;
}

export const Mascot: React.FC<MascotProps> = React.memo(
  ({ variant, alt, className = 'w-20 h-20', 'aria-hidden': ariaHidden }) => {
    const config = MASCOT_MAP[variant];
    return (
      <img
        src={config.src}
        alt={ariaHidden ? '' : alt ?? config.defaultAlt}
        aria-hidden={ariaHidden}
        decoding="async"
        draggable={false}
        className={`object-contain select-none ${config.clipClass} ${className}`}
      />
    );
  }
);

Mascot.displayName = 'Mascot';
