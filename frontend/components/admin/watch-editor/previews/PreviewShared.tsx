"use client";

import { useEffect, useState } from 'react';
import { localMediaUrl } from '../../../../services/media';
import { isValidImageReference } from '../../../../services/catalog/productHealth';

export function categoryBadgeLabel(category: string, dict: any): string {
  if (category === 'highcopy') return dict?.plp?.filters?.highCopy || 'High copy';
  if (category === 'custom') return dict?.plp?.filters?.custom || 'Custom';
  return dict?.plp?.filters?.original || 'Original';
}

export function PreviewImage({
  imageUrl,
  alt,
  isFa,
  className,
}: {
  imageUrl: string;
  alt: string;
  isFa: boolean;
  className: string;
}) {
  const [broken, setBroken] = useState(false);
  const src = isValidImageReference(imageUrl) ? localMediaUrl(imageUrl.trim()) : '';

  useEffect(() => {
    setBroken(false);
  }, [imageUrl]);

  if (!src || broken) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center text-gray-400 text-xs px-4 text-center">
        <span>{isFa ? 'تصویر ساعت' : 'Watch image'}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      onError={() => setBroken(true)}
      className={className}
    />
  );
}
