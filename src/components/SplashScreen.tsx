import React from 'react';
import { AksaraLogo, AksaraWordmark } from './AksaraLogo';

interface SplashScreenProps {
  visible: boolean;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ visible }) => {
  if (!visible) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#f4f8fc] transition-opacity duration-300"
      role="status"
      aria-label="Memuat aplikasi AKSARA"
    >
      <div className="flex flex-col items-center animate-aksara-in">
        <AksaraLogo size={116} className="mb-6 bg-white/90 border-[#9cc2f8] border-2" />
        <AksaraWordmark size="lg" />
        <p className="mt-3 text-[15px] font-medium text-[#00866a]">
          Aspirasi, Karya, dan Suara Siswa
        </p>
      </div>
    </div>
  );
};
