"use client";

import { useEffect, useState } from 'react';
import { localMediaUrl } from '../../../services/media';
import { isValidImageReference } from '../../../services/catalog/productHealth';
import { fieldClass, SectionCommonProps, SectionHeader } from './sectionTypes';

export function MediaSection({
  draft,
  lang,
  onChange,
  setField,
  status,
}: SectionCommonProps & { status?: 'ok' | 'warning' | 'error' }) {
  const isFa = lang === 'fa';
  const [imageBroken, setImageBroken] = useState(false);
  const validFormat = isValidImageReference(draft.imageUrl);
  const previewSrc = validFormat ? localMediaUrl(draft.imageUrl.trim()) : '';

  useEffect(() => {
    setImageBroken(false);
  }, [draft.imageUrl]);

  return (
    <div className="space-y-6">
      <SectionHeader
        title={isFa ? 'تصویر محصول' : 'Product media'}
        subtitle={isFa ? 'تصویر اصلی در کارت فروشگاه، صفحه محصول، مجله و شبکه‌های اجتماعی نمایش داده می‌شود.' : 'Primary photo shown across catalog cards, PDP, blog embeds, and link previews.'}
        status={status}
        isFa={isFa}
      />

      <div>
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <label htmlFor="watch-image" className="text-xs font-bold text-ariwatch-black">
            {isFa ? 'آدرس تصویر اصلی محصول' : 'Primary product image URL'}
            {draft.status === 'published' && <span className="text-ariwatch-red"> *</span>}
          </label>
          {draft.imageUrl && (
            <button
              type="button"
              onClick={() => setField('imageUrl', '')}
              className="text-xs text-gray-500 hover:text-ariwatch-red"
            >
              {isFa ? 'پاک کردن' : 'Clear'}
            </button>
          )}
        </div>
        <input
          id="watch-image"
          maxLength={2048}
          type="text"
          name="imageUrl"
          value={draft.imageUrl}
          onChange={onChange}
          placeholder={
            draft.status === 'draft'
              ? isFa ? 'اختیاری برای پیش‌نویس' : 'Optional for draft'
              : '/resourses/hero-santos.png یا https://...'
          }
          dir="ltr"
          aria-describedby="watch-image-help"
          className={fieldClass}
        />
        <p id="watch-image-help" className="text-xs text-gray-500 mt-2 leading-relaxed">
          {isFa
            ? 'لینک مستقیم تصویر با http/https یا مسیر فایل محلی داخل سایت (مانند /resourses/watch.jpg) وارد کنید.'
            : 'Enter a direct http(s) image link or a local asset path (such as /resourses/watch.jpg).'}
        </p>
      </div>

      <div className="border border-gray-200 rounded-lg p-4 bg-gray-50/70">
        <p className="text-xs font-bold text-gray-700 mb-3">
          {isFa ? 'بررسی سریع تصویر (نسبت ۴:۵ فروشگاه)' : 'Image check (4:5 storefront frame)'}
        </p>
        <div className="max-w-[260px] mx-auto aspect-[4/5] bg-white border border-gray-200 rounded overflow-hidden flex items-center justify-center">
          {!draft.imageUrl.trim() ? (
            <p className="text-xs text-gray-400 text-center px-4">
              {isFa ? 'هنوز آدرس تصویری وارد نشده است' : 'No image URL entered yet'}
            </p>
          ) : !validFormat ? (
            <p className="text-xs text-red-700 text-center px-4">
              {isFa ? 'فرمت آدرس تصویر معتبر نیست' : 'Invalid image path or URL format'}
            </p>
          ) : imageBroken ? (
            <p className="text-xs text-red-700 text-center px-4">
              {isFa ? 'تصویر از این آدرس بارگذاری نشد' : 'Could not load image from this URL'}
            </p>
          ) : (
            <img
              src={previewSrc}
              alt={draft.name || 'Watch preview'}
              onError={() => setImageBroken(true)}
              className="w-full h-full object-cover"
            />
          )}
        </div>
      </div>
    </div>
  );
}
