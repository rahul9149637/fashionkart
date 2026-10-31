/**
 * ProductImage — a drop-in <img> replacement that:
 * 1. Shows a skeleton loader while loading
 * 2. Falls back to a category-appropriate Unsplash image on error
 * 3. Never shows a broken image icon
 */
import React, { useState } from 'react';

// Per-category fallback images (reliable Unsplash CDN)
const FALLBACKS: Record<string, string> = {
  Sneakers:      'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&q=80',
  Footwear:      'https://images.unsplash.com/photo-1603487742131-4160ec999306?w=800&q=80',
  'Ethnic Wear': 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?w=800&q=80',
  'Casual Wear': 'https://images.unsplash.com/photo-1551537482-f2075a1d41f2?w=800&q=80',
  Men:           'https://images.unsplash.com/photo-1529391759892-0499dc5e24f7?w=800&q=80',
  Women:         'https://images.unsplash.com/photo-1558769132-cb1aea458c5e?w=800&q=80',
  Accessories:   'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&q=80',
  default:       'https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=800&q=80',
};

interface ProductImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src: string;
  alt: string;
  category?: string;
}

export const ProductImage: React.FC<ProductImageProps> = ({
  src,
  alt,
  category = 'default',
  className = '',
  ...rest
}) => {
  const [loaded, setLoaded] = useState(false);
  const [errored, setErrored] = useState(false);

  const fallback = FALLBACKS[category] ?? FALLBACKS.default;
  const imgSrc = errored ? fallback : (src || fallback);

  const handleError = () => {
    if (!errored) setErrored(true);
  };

  return (
    <div className={`relative overflow-hidden ${!loaded ? 'bg-slate-100' : ''}`} style={{ width: '100%', height: '100%' }}>
      {/* Skeleton shimmer while loading */}
      {!loaded && (
        <div className="absolute inset-0 bg-gradient-to-r from-slate-100 via-slate-200 to-slate-100 animate-pulse" />
      )}
      <img
        {...rest}
        src={imgSrc}
        alt={alt}
        referrerPolicy="no-referrer"
        className={`${className} ${loaded ? 'opacity-100' : 'opacity-0'} transition-opacity duration-300`}
        onLoad={() => setLoaded(true)}
        onError={handleError}
        style={{ ...rest.style, width: '100%', height: '100%', objectFit: 'cover' }}
      />
    </div>
  );
};
