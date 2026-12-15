import { useState } from 'react';
import { BookOpen } from 'lucide-react';

interface EditorialImageProps {
  src?: string;
  alt: string;
  className?: string;
  aspectClass?: string;
  categoryLabel?: string;
}

export function EditorialImage({
  src,
  alt,
  className = '',
  aspectClass = 'aspect-[4/3]',
  categoryLabel,
}: EditorialImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`relative overflow-hidden bg-[#F4F3EF] border border-[#E5E5E3] flex flex-col items-center justify-center p-6 text-center ${aspectClass} ${className}`}
        role="img"
        aria-label={alt}
      >
        <div
          className="absolute inset-0 opacity-40 pointer-events-none"
          style={{
            backgroundImage:
              'radial-gradient(circle at 20% 25%, rgba(30, 58, 138, 0.08), transparent 55%), radial-gradient(circle at 80% 80%, rgba(15, 15, 14, 0.06), transparent 55%)',
          }}
        />
        <BookOpen className="w-6 h-6 text-[#6B6A66] mb-2 relative z-10" strokeWidth={1.5} />
        <p className="font-serif text-sm text-[#292826] line-clamp-2 max-w-[22ch] relative z-10">
          {alt}
        </p>
        {categoryLabel && (
          <span className="mt-1.5 text-[11px] tracking-wider uppercase text-[#6B6A66] relative z-10">
            {categoryLabel}
          </span>
        )}
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-[#F4F3EF] ${aspectClass} ${className}`}>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.02]"
      />
    </div>
  );
}
