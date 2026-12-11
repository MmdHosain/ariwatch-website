"use client";

import { Watch } from '../../../../types';
import { PreviewImage } from './PreviewShared';

export function SeoPreview({
  watch,
  lang,
  isFa,
}: {
  watch: Watch;
  lang: string;
  isFa: boolean;
}) {
  const title =
    watch.metaTitle?.trim() ||
    (watch.name ? `${watch.name} | Ariwatch` : 'Ariwatch');
  const desc =
    watch.metaDescription?.trim() ||
    `${watch.name || 'Watch'}. ${watch.features || watch.description || ''}`.trim().slice(0, 160);
  const slugPath = `ariwatch.ir › ${lang} › watches › ${watch.id === 'preview-watch' ? 'new' : watch.id.slice(0, 8)}`;

  return (
    <div className="space-y-4">
      <div className="bg-white border border-gray-200 rounded p-4 space-y-1.5">
        <p className="text-[11px] text-gray-400 font-medium mb-2">
          {isFa ? 'پیش‌نمایش در نتایج جستجوی گوگل' : 'Google search result snippet'}
        </p>
        <p className="text-[11px] text-gray-600" dir="ltr">{slugPath}</p>
        <h4 className="text-base font-medium text-[#1a0dab] leading-snug line-clamp-1">{title}</h4>
        <p className="text-xs text-gray-600 leading-relaxed line-clamp-2">
          {desc || (isFa ? 'توضیحات متا یا معرفی محصول در اینجا نمایش داده می‌شود.' : 'Meta description appears here.')}
        </p>
      </div>

      <div className="bg-white border border-gray-200 rounded overflow-hidden">
        <p className="text-[11px] text-gray-400 font-medium px-4 pt-3 pb-2">
          {isFa ? 'پیش‌نمایش اشتراک‌گذاری لینک (تلگرام / واتساپ)' : 'Social & OpenGraph link card'}
        </p>
        <div className="border-t border-gray-100">
          <div className="aspect-[16/9] bg-gray-100 flex items-center justify-center overflow-hidden">
            <PreviewImage
              imageUrl={watch.imageUrl}
              alt={title}
              isFa={isFa}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="p-3.5 bg-gray-50 border-t border-gray-100">
            <p className="text-[10px] text-gray-500 uppercase" dir="ltr">ariwatch.ir</p>
            <p className="text-xs font-bold text-ariwatch-black mt-0.5 line-clamp-1">{title}</p>
            <p className="text-[11px] text-gray-600 mt-1 line-clamp-2">{desc}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
