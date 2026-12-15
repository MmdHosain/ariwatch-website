"use client";

import { fieldClass, SectionCommonProps, SectionHeader } from './sectionTypes';

export function SeoSection({
  draft,
  lang,
  onChange,
  status,
}: SectionCommonProps & { status?: 'ok' | 'warning' | 'error' }) {
  const isFa = lang === 'fa';
  const locale = isFa ? 'fa-IR' : 'en-US';
  const fallbackTitle = draft.name ? `${draft.name} | Ariwatch` : 'Ariwatch';

  return (
    <div className="space-y-6">
      <SectionHeader
        title={isFa ? 'تنظیمات سئو و اشتراک‌گذاری' : 'SEO & link sharing'}
        subtitle={isFa ? 'عنوان و توضیحات نمایشی در نتایج گوگل، تلگرام و واتساپ.' : 'Customize how this watch appears in Google search and shared links.'}
        status={status}
        isFa={isFa}
      />

      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label htmlFor="watch-meta-title" className="text-xs font-bold text-ariwatch-black">
            {isFa ? 'عنوان سئو (Meta Title)' : 'SEO Meta Title'}
          </label>
          <span className="text-[11px] text-gray-500">
            {draft.metaTitle.trim().length.toLocaleString(locale)} / ۱۶۰
          </span>
        </div>
        <input
          id="watch-meta-title"
          name="metaTitle"
          maxLength={160}
          value={draft.metaTitle}
          onChange={onChange}
          placeholder={fallbackTitle}
          className={fieldClass}
        />
        <p className="text-xs text-gray-500 mt-1.5">
          {isFa
            ? 'در صورت خالی بودن، به صورت خودکار «نام محصول | Ariwatch» استفاده می‌شود. طول مناسب: ۵۰ تا ۶۰ کاراکتر.'
            : 'If blank, “Product name | Ariwatch” is used. Recommended length: 50–60 characters.'}
        </p>
      </div>

      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label htmlFor="watch-meta-desc" className="text-xs font-bold text-ariwatch-black">
            {isFa ? 'توضیحات سئو (Meta Description)' : 'SEO Meta Description'}
          </label>
          <span className="text-[11px] text-gray-500">
            {draft.metaDescription.trim().length.toLocaleString(locale)} / ۳۲۰
          </span>
        </div>
        <textarea
          id="watch-meta-desc"
          rows={3}
          name="metaDescription"
          maxLength={320}
          value={draft.metaDescription}
          onChange={onChange}
          placeholder={
            draft.description.slice(0, 150) ||
            (isFa ? 'خلاصه جذاب برای نتایج جستجوی گوگل…' : 'Concise summary for Google search results…')
          }
          className={`${fieldClass} resize-y`}
        />
        <p className="text-xs text-gray-500 mt-1.5">
          {isFa
            ? 'برای نتیجه بهتر در گوگل و پیش‌نمایش اشتراک‌گذاری، ۱۲۰ تا ۱۶۰ کاراکتر توصیه می‌شود.'
            : 'Recommended 120–160 characters for Google snippets and link previews.'}
        </p>
      </div>
    </div>
  );
}
