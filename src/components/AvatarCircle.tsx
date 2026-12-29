import React, { useEffect, useState } from 'react';

interface AvatarCircleProps {
  src?: string;
  name: string;
  className?: string;
  textClassName?: string;
}

export const AvatarCircle: React.FC<AvatarCircleProps> = React.memo(({
  src,
  name,
  className = 'w-10 h-10',
  textClassName = 'text-sm',
}) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const initials = (name || 'A')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={name}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`${className} rounded-full object-cover shrink-0`}
      />
    );
  }

  return (
    <div
      aria-label={name}
      className={`${className} rounded-full bg-gradient-to-br from-[#1d4ed8] to-[#00866a] text-white font-bold flex items-center justify-center shrink-0 select-none ${textClassName}`}
    >
      {initials || 'A'}
    </div>
  );
});

AvatarCircle.displayName = 'AvatarCircle';
