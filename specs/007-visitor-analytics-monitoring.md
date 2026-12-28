# 007 — سیستم جامع مانیتورینگ بازدید و آنالیتیکس سه‌لایه

- **وضعیت:** Implemented
- **تاریخ:** 2026-12-28

## ۱. هدف (Overview)
در حال حاضر هیچ سیستم مانیتورینگ بازدیدکنندگان روی سایت پیاده‌سازی نشده است. این ویژگی هر سه لایه مانیتورینگ را به‌صورت یکپارچه راه‌اندازی می‌کند:
1. **آنالیتیکس اختصاصی داخلی + داشبورد ادمین (`/admin/analytics`) + دستور `/stats` تلگرام:** بدون نیاز به سرویس خارجی، مقاوم در برابر فیلترینگ/کندی و دارای آمار لحظه‌ای و قیف تبدیل.
2. **Umami سلف‌هاست (Self-Hosted):** آماده اجرا روی همان VPS با Docker Compose تحت پروفایل اختیاری `umami` تا دیپلوی CI فعلی بدون تنظیم اسرار Umami دچار خطا نشود.
3. **Google Analytics 4 (GA4) + Microsoft Clarity:** بارگذاری شرطی با اعتبارسنجی سخت‌گیرانه شناسه‌ها از طریق متغیر محیطی یا تنظیم مستقیم از داخل پنل ادمین بدون نیاز به بیلد مجدد Docker.

## ۲. نیازمندی‌ها و جریان کاربر (User Flow)
- **ثبت رویداد در فروشگاه:** هنگام بازدید صفحات عمومی (`page_view`)، صفحه محصول (`watch_view`) و افزودن به سبد (`add_to_cart`)، رویداد با `keepalive` به `/api/analytics/collect` ارسال و در صورت فعال بودن به Umami / GA4 / Clarity نیز ارسال می‌شود. صفحات `/admin` و ربات‌ها/کراولرها نادیده گرفته می‌شوند.
- **حریم خصوصی:** IP خام ذخیره نمی‌شود و شناسه بازدیدکننده به‌صورت هش روزانه SHA-256 ثبت می‌شود.
- **داشبورد ادمین (`/[lang]/admin/analytics`):** نمایش بازدیدکنندگان آنلاین (۵ دقیقه اخیر)، شاخص‌های کلیدی (بازدید صفحه، بازدیدکننده یکتا، نشست، بازدید ساعت، افزودن به سبد، سفارش پرداخت‌شده، نرخ تبدیل)، نمودار روزانه، قیف تبدیل، پربازدیدترین صفحات/ساعت‌ها، منابع ورودی، دستگاه‌ها/مرورگرها، جدول بازدیدهای اخیر و پنل تنظیمات زنده هر سه سرویس.
- **تلگرام ادمین:** دستور `/stats` خلاصه بازدید لحظه‌ای و ۲۴ ساعت گذشته و منبع برتر ورودی را ارسال می‌کند.

## ۳. قرارداد API و Backend
- **`POST /api/analytics/collect`** (عمومی، Rate Limit: `120` درخواست در دقیقه به ازای IP)
  - **Request:** `{ eventType?, path, lang?, watchId?, referrer?, sessionId?, visitorId?, utmSource?, utmMedium?, utmCampaign? }`
  - **Response:** `202 { ok: true, recorded: boolean }`
  - **نکات امنیتی:** در صورت غیرفعال بودن `analytics.internalEnabled` یا ربات بودن User-Agent یا مسیر `/admin` و `/api`، هیچ رکوردی ذخیره نمی‌شود.
- **`GET /api/admin/analytics?days=1|7|30|90` (یا `from` و `to`)** (نیاز به دسترسی `orders`)
  - **Response:** `200` شامل `realtime`، `totals`، `daily`، `topPages`، `topWatches`، `sources`، `devices`، `browsers`، `recentVisits`، `range` و `truncated` با هدر `Cache-Control: no-store`.
- **`PUT /api/admin/settings`** (نیاز به دسترسی `settings`)
  - پشتیبانی از `storefront.analytics`: `{ internalEnabled, gaMeasurementId, clarityProjectId, umamiWebsiteId, umamiScriptUrl, umamiDashboardUrl }` با اعتبارسنجی regex و URL برای جلوگیری از XSS.
- **تلگرام:** دستور `/stats` در `TelegramBot.ts`.

## ۴. تغییرات Frontend
- `frontend/types/storefront.ts`: افزودن `AnalyticsConfig` به `StorefrontConfig`.
- `frontend/app/api/[...path]/route.ts`: فوروارد هدرهای `user-agent`، `cf-ipcountry` و `x-country-code`.
- `frontend/services/analytics.ts`: مدیریت شناسه بازدیدکننده/نشست، ارسال رویداد و اعتبارسنجی شناسه‌های خارجی.
- `frontend/components/analytics/AnalyticsTracker.tsx`: ردیابی ناوبری و بارگذاری ایمن اسکریپت‌های GA4، Clarity و Umami.
- `frontend/app/[lang]/layout.tsx` و `frontend/context/CartContext.tsx`: اتصال ردیاب و رویداد `add_to_cart`.
- `frontend/components/admin/analytics/*` و `frontend/app/[lang]/admin/analytics/page.tsx`: داشبورد کامل آمار و مدیریت ارائه‌دهندگان.
- `frontend/components/admin/AdminNavigation.tsx` و `frontend/components/admin/permissions.ts`: افزودن لینک منو و مجوز دسترسی.

## ۵. تغییرات زیرساخت و مستندات
- `backend/prisma/schema.prisma` و `backend/prisma/migrations/0004_analytics_events/migration.sql` (مهاجرت idempotent).
- `deploy/docker-compose.vps.yml` و `docker-compose.yml` (افزودن `umami-db` و `umami` با `profiles: ["umami"]`).
- `.env.production.example`، `.env.example` و `docs/ANALYTICS.md`.

## ۶. معیارهای پذیرش (Acceptance Criteria)
- [x] ثبت `page_view`، `watch_view` و `add_to_cart` در جدول `analytics_events` بدون ذخیره IP خام.
- [x] نادیده گرفتن مسیرهای `/admin`، `/api` و ربات‌ها و رعایت کلید `internalEnabled`.
- [x] کنترل دسترسی `GET /api/admin/analytics` (۴۰۱ بدون ورود، ۴۰۳ برای کاربر عادی و `staff_catalog`، ۲۰۰ برای `admin` و `staff_orders`).
- [x] اعتبارسنجی سخت‌گیرانه شناسه‌های GA4، Clarity، Umami و URL اسکریپت در بک‌اند و فرانت‌اند.
- [x] نمایش داشبورد `/admin/analytics` شامل کاربران آنلاین، KPIها، نمودار روزانه، قیف تبدیل، لیست‌های برتر، بازدیدهای اخیر و پنل تنظیمات زنده.
- [x] عملکرد صحیح دستور `/stats` در ربات تلگرام.
- [x] تعریف استک Umami در Docker Compose تحت پروفایل `umami` بدون اختلال در دیپلوی فعلی.
- [x] رعایت سقف ۲۰۰ خط در تمام ماژول‌ها و مرزهای Clean Architecture.

## ۷. تایید و تست (Verification)
- [x] `node scripts/check-file-sizes.cjs`
- [x] `backend`: `pnpm build` و `pnpm test`
- [x] `frontend`: `pnpm typecheck`، `pnpm test` و `pnpm build`
