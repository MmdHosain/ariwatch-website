"use client";

import { fieldClass, labelClass, SectionCommonProps, SectionHeader } from './sectionTypes';

export function BasicsSection({
  draft,
  lang,
  dict,
  onChange,
  setField,
  status,
}: SectionCommonProps & { status?: 'ok' | 'warning' | 'error' }) {
  const isFa = lang === 'fa';
  const locale = isFa ? 'fa-IR' : 'en-US';
  const categories = [
    {
      id: 'original',
      title: isFa ? 'اصل (Original)' : 'Original',
      hint: isFa ? 'نمایش به عنوان ساعت اورجینال با امکان خرید مستقیم' : 'Listed as authentic original with direct checkout',
    },
    {
      id: 'highcopy',
      title: isFa ? 'های‌کپی (High Copy)' : 'High copy',
      hint: isFa ? 'نمایش در بخش های‌کپی با برچسب شفافیت دسته‌بندی' : 'Listed under High Copy with transparent category badge',
    },
    {
      id: 'custom',
      title: isFa ? 'سفارش اختصاصی (Custom)' : 'Custom order',
      hint: isFa ? 'دکمه «درخواست این مدل» به جای افزودن به سبد خرید' : 'Shows “Request this model” CTA instead of Add to Cart',
    },
  ];

  return (
    <div className="space-y-6">
      <SectionHeader
        title={isFa ? 'اطلاعات پایه محصول' : 'Product basics'}
        subtitle={isFa ? 'نام، دسته‌بندی، وضعیت انتشار و معرفی ساعت برای مشتریان.' : 'Name, collection tier, visibility, and customer story.'}
        status={status}
        isFa={isFa}
      />

      <div>
        <label htmlFor="watch-name" className={labelClass}>
          {dict.admin.name} <span className="text-ariwatch-red">*</span>
        </label>
        <input
          id="watch-name"
          maxLength={255}
          type="text"
          name="name"
          value={draft.name}
          onChange={onChange}
          placeholder={isFa ? 'مثلاً رولکس دیت‌جاست ۴۱ صفحه آبی' : 'e.g. Rolex Datejust 41 Blue Dial'}
          className={fieldClass}
        />
      </div>

      <div>
        <span className={labelClass}>{dict.admin.category}</span>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {categories.map((cat) => {
            const selected = draft.category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setField('category', cat.id)}
                className={`text-start border rounded-lg p-3.5 transition ${
                  selected
                    ? 'border-ariwatch-black bg-gray-50 ring-1 ring-ariwatch-black'
                    : 'border-gray-200 bg-white hover:border-gray-300'
                }`}
              >
                <p className="text-xs font-bold text-ariwatch-black">{cat.title}</p>
                <p className="text-[11px] text-gray-500 mt-1 leading-relaxed">{cat.hint}</p>
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <span className={labelClass}>{isFa ? 'وضعیت انتشار در سایت' : 'Storefront visibility'}</span>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setField('status', 'published')}
            className={`text-start border rounded-lg p-3.5 transition ${
              draft.status === 'published'
                ? 'border-emerald-700 bg-emerald-50/60 ring-1 ring-emerald-700'
                : 'border-gray-200 bg-white hover:border-gray-300'
            }`}
          >
            <p className="text-xs font-bold text-ariwatch-black">
              {isFa ? 'منتشرشده (نمایش به مشتریان)' : 'Published (visible to customers)'}
            </p>
            <p className="text-[11px] text-gray-500 mt-1">
              {isFa ? 'نیازمند نام، تصویر، قیمت پایه و توضیحات است.' : 'Requires name, image, price, and description.'}
            </p>
          </button>
          <button
            type="button"
            onClick={() => setField('status', 'draft')}
            className={`text-start border rounded-lg p-3.5 transition ${
              draft.status === 'draft'
                ? 'border-amber-600 bg-amber-50/70 ring-1 ring-amber-600'
                : 'border-gray-200 bg-white hover:border-gray-300'
            }`}
          >
            <p className="text-xs font-bold text-ariwatch-black">
              {isFa ? 'پیش‌نویس (مخفی از فروشگاه)' : 'Draft (hidden from store)'}
            </p>
            <p className="text-[11px] text-gray-500 mt-1">
              {isFa ? 'برای تکمیل تدریجی؛ قیمت و تصویر در این حالت اختیاری است.' : 'Work in progress; price and image are optional.'}
            </p>
          </button>
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label htmlFor="watch-description" className="text-xs font-bold text-ariwatch-black">
            {isFa ? 'توضیحات محصول' : 'Description'} <span className="text-ariwatch-red">*</span>
          </label>
          <span className="text-[11px] text-gray-400">
            {draft.description.trim().length.toLocaleString(locale)} / ۵۰۰۰
          </span>
        </div>
        <textarea
          id="watch-description"
          maxLength={5000}
          rows={4}
          name="description"
          value={draft.description}
          onChange={onChange}
          placeholder={
            isFa
              ? 'توضیح درباره طراحی، متریال بدنه، موتور و حس کلی ساعت برای مشتری…'
              : 'Describe the design, case material, movement, and highlights for customers…'
          }
          className={`${fieldClass} resize-y`}
        />
      </div>

      <div>
        <label htmlFor="watch-features" className={labelClass}>
          {isFa ? 'ویژگی‌های کلیدی (نمایش در صفحه محصول و مقایسه)' : 'Key features (shown on PDP & comparison)'}
        </label>
        <textarea
          id="watch-features"
          rows={3}
          maxLength={5000}
          name="features"
          value={draft.features}
          onChange={onChange}
          placeholder={
            isFa
              ? 'مثال: قطر قاب ۴۱ میلی‌متر · شیشه یاقوت کبود · ضدآب تا ۱۰۰ متر · موتور اتوماتیک'
              : 'e.g. 41mm case · Sapphire crystal · 100m water resistance · Automatic movement'
          }
          className={`${fieldClass} resize-y`}
        />
      </div>
    </div>
  );
}
