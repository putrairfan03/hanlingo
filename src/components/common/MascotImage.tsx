import React, { useState } from 'react';

interface MascotImageProps {
  className?: string;
  alt?: string;
}

/**
 * Strictly renders `/Motion_Self.gif` directly as an <img> with `object-cover object-center`
 * so the user's chibi mascot keeps its exact original proportions and physique.
 * Never redraws as SVG, never distorts aspect ratio, and never shows an upload button.
 */
export const MascotImage: React.FC<MascotImageProps> = ({
  className = 'w-full h-full',
  alt = '小乐 (Xiaole) Mandarin Mascot',
}) => {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`${className} flex flex-col items-center justify-center bg-gradient-to-br from-[#FDE8E2] via-[#FAF3E6] to-[#E3F2EE] dark:from-[#2C2224] dark:via-[#232229] dark:to-[#1C2A28] text-center p-2 select-none`}
      >
        <span className="font-display text-2xl text-[#D6453A] dark:text-[#F87171] leading-none">小乐</span>
        <span className="mt-1 text-[10px] font-medium text-[#57534E] dark:text-[#A8A29E]">
          public/Motion_Self.gif
        </span>
      </div>
    );
  }

  const mascotSrc = `${import.meta.env.BASE_URL}Motion_Self.gif`;

  return (
    <img
      src={mascotSrc}
      alt={alt}
      onError={() => setFailed(true)}
      className={`${className} object-cover object-center select-none`}
      draggable={false}
    />
  );
};
