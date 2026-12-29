import React from 'react';

interface AksaraLogoProps {
  size?: number;
  className?: string;
}

export const AksaraLogo: React.FC<AksaraLogoProps> = ({ size = 40, className = '' }) => {
  return (
    <div
      className={`inline-flex items-center justify-center bg-[#f4f8ff] border border-[#9cc2f8] shadow-[0_4px_14px_-4px_rgba(37,99,235,0.2)] shrink-0 ${className}`}
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.28),
      }}
      aria-hidden="true"
    >
      <svg
        width={Math.round(size * 0.76)}
        height={Math.round(size * 0.76)}
        viewBox="0 0 100 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Teal arch */}
        <path
          d="M22 44C22 27.5 34.5 16 50 16C65.5 16 78 27.5 78 44"
          stroke="#00897b"
          strokeWidth="10"
          strokeLinecap="round"
        />
        {/* Orange open book lower chevron */}
        <path
          d="M19 64L50 85L81 64"
          stroke="#f57c00"
          strokeWidth="9.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Orange open book upper chevron */}
        <path
          d="M28 57L50 72L72 57"
          stroke="#fb8c00"
          strokeWidth="8.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Blue diagonal stylus / nib */}
        <path
          d="M65 26L42 58"
          stroke="#0038d1"
          strokeWidth="14"
          strokeLinecap="round"
        />
        <path
          d="M65 26L42 58"
          stroke="#1d4ed8"
          strokeWidth="10"
          strokeLinecap="round"
        />
        {/* White dot highlight at top of pen */}
        <circle cx="65" cy="26" r="4.2" fill="#ffffff" />
      </svg>
    </div>
  );
};

export const AksaraWordmark: React.FC<{ size?: 'sm' | 'md' | 'lg' }> = ({ size = 'md' }) => {
  const textSize =
    size === 'lg'
      ? 'text-[30px] sm:text-[38px]'
      : size === 'md'
        ? 'text-[18px] sm:text-[22px]'
        : 'text-base sm:text-lg';
  return (
    <span className={`${textSize} font-extrabold tracking-tight leading-none select-none`}>
      <span className="text-[#0038d1]">AKS</span>
      <span className="text-[#00866a]">ARA</span>
    </span>
  );
};
