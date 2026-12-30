# 012 — دکمه‌های مشاوره مستقیم واتساپ/تلگرام در صفحه محصول و رهگیری کلیک

- **وضعیت:** Implemented
- **تاریخ:** 2026-12-30

## ۱. هدف (Overview)
برای تبدیل بازدیدکنندگان صفحات محصول (PDP) به لید واقعی در خرید ساعت‌های لوکس، دکمه‌های مشاوره مستقیم واتساپ و تلگرام با پیام از پیش پرشده (نام ساعت، مدل/رنگ انتخاب‌شده، کد رفرنس/SKU و لینک صفحه) اضافه و کلیک روی آن‌ها در آنالیتیکس داخلی ثبت و در داشبورد ادمین نمایش داده می‌شود.

> **دامنه خارج‌شده:** باکس اعتماد و شفافیت اصالت/قیمت (پیشنهاد فرعی ۲) بنا به تصمیم کاربر در این ویژگی اضافه **نمی‌شود**.

## ۲. نیازمندی‌ها و جریان کاربر (User Flow)
- کاربر در صفحه محصول (`/[lang]/watches/[id]`) زیر دکمه اصلی CTA، دکمه‌های **مشاوره فوری واتساپ** و **مشاوره در تلگرام** را (مطابق تنظیمات فعال در `storefront`) مشاهده می‌کند.
- کلیک روی هر دکمه، پیام آماده شامل نام ساعت، واریانت انتخابی (در صورت وجود)، SKU/رفرنس و لینک صفحه را به واتساپ یا تلگرام منتقل می‌کند. (لینک‌های دعوت تلگرام `+` / `joinchat/` بدون پارامتر `?text=` باز می‌شوند.)
- هم‌زمان رویداد `whatsapp_click` یا `telegram_click` همراه با `watchId` در `/api/analytics/collect` ثبت می‌شود.
- مدیر در `/[lang]/admin/analytics` آمار کلیک‌های مشاوره را در قیف تبدیل، جدول پربازدیدترین ساعت‌ها و فهرست بازدیدهای اخیر مشاهده می‌کند.

## ۳. قرارداد API و Backend
- **`POST /api/analytics/collect`** (بدون تغییر در ساختار درخواست/پاسخ، بدون نیاز به migration):
  - افزودن `'whatsapp_click'` و `'telegram_click'` به `ANALYTICS_EVENT_TYPES` در `backend/src/application/analytics/analyticsInput.ts`.
- **`GET /api/admin/analytics`**:
  - افزودن `totals.consultationClicks: number`
  - افزودن `topWatches[].consultations: number`
  - مرتب‌سازی `topWatches` بر اساس `views`، سپس `consultations`، سپس `addToCart`.
  - رویدادهای `whatsapp_click` و `telegram_click` در `recentVisits` نیز با `eventType` خود برگردانده می‌شوند.
- **نکات امنیتی و دیتابیس:** فیلد `analytics_events.event_type` از نوع `VARCHAR(32)` است و نیاز به migration جدید ندارد. URLهای واتساپ و تلگرام در فرانت‌اند با allowlist سخت‌گیرانه HTTPS و دامنه (`wa.me`, `whatsapp.com`, `t.me`, `telegram.me`) اعتبارسنجی می‌شوند.

## ۴. تغییرات Frontend
- `frontend/services/analytics.ts`: افزودن `'whatsapp_click' | 'telegram_click'` به `AnalyticsEventType`.
- `frontend/services/catalog/consultation.ts`: توابع `buildConsultationMessage`، `buildWhatsappConsultationUrl` و `buildTelegramConsultationUrl`.
- `frontend/dictionaries/fa/watches.json` و `frontend/dictionaries/en/watches.json`: کلیدهای `pdp.consultWhatsapp` و `pdp.consultTelegram`.
- `frontend/components/watches/pdp/ProductConsultActions.tsx`: رندر دکمه‌های مشاوره با ارسال رویداد آنالیتیکس.
- `frontend/components/watches/pdp/ProductInfo.tsx`: نمایش `ProductConsultActions` زیر CTA اصلی و بالای `CollectionActions`.
- `frontend/app/[lang]/watches/[id]/page.tsx`: دریافت `getStorefrontSettings()` و پاس دادن تنظیمات مشاوره و `pageBaseUrl` (بر پایه `siteUrl()`) به `ProductInfo`.
- `frontend/components/admin/analytics/AnalyticsDashboard.tsx`: افزودن برچسب‌های `whatsapp_click` و `telegram_click`.
- `frontend/components/admin/analytics/AnalyticsCharts.tsx`: نمایش گام «کلیک مشاوره» در قیف تبدیل و تعداد مشاوره در لیست پربازدیدترین ساعت‌ها.

## ۵. معیارهای پذیرش (Acceptance Criteria)
- [x] دکمه‌های واتساپ و تلگرام در صفحه محصول بر اساس تنظیمات `storefront` نمایش داده شوند.
- [x] پیام مشاوره شامل نام ساعت، واریانت انتخابی (در صورت وجود)، SKU و لینک صفحه باشد (بدون hydration mismatch).
- [x] لینک‌های نامعتبر یا غیردامنه واتساپ/تلگرام رد شوند (`null`).
- [x] هیچ باکس اعتماد/شفافیت قیمت (مورد ۲) اضافه نشده باشد.
- [x] رویدادهای `whatsapp_click` و `telegram_click` در `analytics_events` ثبت و در `GET /api/admin/analytics` تجمیع شوند.
- [x] داشبورد `/admin/analytics` کلیک‌های مشاوره را در قیف تبدیل، پربازدیدترین ساعت‌ها و بازدیدهای اخیر نمایش دهد.
- [x] رعایت سقف ۲۰۰ خط در تمام ماژول‌ها و مرزهای Clean Architecture.

## ۶. تایید و تست (Verification)
- [x] `node scripts/check-file-sizes.cjs`
- [x] `backend`: `pnpm build` و `pnpm test`
- [x] `frontend`: `pnpm typecheck`، `pnpm test` و `pnpm build`
