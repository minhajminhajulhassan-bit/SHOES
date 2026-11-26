import { useState } from 'react';
import { Footprints } from 'lucide-react';

interface ShoeImageProps {
  src: string;
  alt: string;
  className?: string;
}

export function ShoeImage({ src, alt, className = 'w-full h-full object-cover' }: ShoeImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#12121D] via-[#1B1630] to-[#0B0B12] text-zinc-400 p-4">
        <Footprints className="w-8 h-8 text-violet-400 mb-2" />
        <span className="text-xs font-medium text-center text-zinc-300 line-clamp-2">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
