# 009 — سیستم هوشمند کشف تقاضا و تکمیل کاتالوگ ساعت‌های اورجینال

- **وضعیت:** Implemented
- **تاریخ:** 2026-12-28

## ۱. هدف (Overview)
برای تکمیل هدفمند کاتالوگ ساعت‌های **اورجینال** (`category = 'original'`)، نیاز به سازوکاری داریم که نشان دهد مشتریان دقیقاً به دنبال چه برندها و مدل‌هایی هستند که اکنون در سایت موجود نیستند یا موجودی آن‌ها تمام/کم شده است. این سیستم ۵ سیگنال داخلی را با بنچمارک بازار ساعت‌های اورجینال ایران و جهان ترکیب می‌کند:
1. جست‌وجوهای بدون نتیجه اورجینال در کاتالوگ (`watch_search_events`) — حتی زمانی که فقط محصول غیراورجینال تطبیق پیدا کند.
2. فرم مستقیم «درخواست تامین ساعت اورجینال» در صفحه نتایج خالی و بنر کاتالوگ (`watch_demand_requests`).
3. درخواست‌های کانسیرژ (`concierge_requests`).
4. علاقه‌مندی، درخواست اطلاع از موجودی (`stock_alerts`) و آمار بازدید/سبد خرید ساعت‌های اورجینال ناموجود یا کم‌موجود.
5. لیست اولیه ۲۰ ساعت اورجینال پرتقاضای بازار (سوئیسی اقتصادی، ژاپنی محبوب و لوکس سوئیسی) که با کاتالوگ زنده تطبیق داده شده و با سیگنال واقعی مشتریان تقویت می‌شود.

همچنین امکان **ساخت مستقیم پیش‌نویس محصول اورجینال با یک کلیک** از روی هر ردیف گزارش و خروجی Markdown / JSON Seed منطبق با ورک‌فلو Spec 005 (`scripts/catalog-sourcing/run.cjs`) فراهم می‌شود.

## ۲. نیازمندی‌ها و جریان کاربر (User Flow)
- **جریان مشتری (Storefront):**
  - مشتری عبارتی را در کاتالوگ جست‌وجو می‌کند؛ پس از تثبیت نتایج، رویداد جست‌وجو با تعداد کل نتایج و تعداد نتایج اورجینال (بدون ذخیره IP خام، با هش روزانه SHA-256) ثبت می‌شود.
  - در صورت نبود نتیجه (یا از طریق بنر بازشونده در کاتالوگ)، فرم «درخواست تامین ساعت اورجینال» با نام جست‌وجوشده به‌صورت پیش‌فرض نمایش داده می‌شود.
- **جریان ادمین / تیم کاتالوگ (`/[lang]/admin/demand`):**
  - مشاهده ۴ شاخص کلیدی و ۴ تب: «مدل‌های غایب (تقاضای مشتری)»، «فرصت‌های بازار (لیست اولیه)»، «تامین مجدد و شکاف برندها»، و «مدیریت درخواست‌های مستقیم».
  - کلیک روی «ساخت پیش‌نویس اورجینال» برای ایجاد فوری محصول `category: 'original'` و `status: 'draft'` و لینک خودکار درخواست‌های مرتبط به آن.
  - خروجی گزارش Markdown (`.md`) و فایل Seed (`.json`) برای استفاده مستقیم در `scripts/catalog-sourcing/run.cjs`.

## ۳. قرارداد API و Backend
### جداول دیتابیس (مهاجرت `0005_watch_demand`)
- `watch_search_events`: ثبت `raw_query`، `normalized_query`، `detected_brand`، `detected_reference`، `category_filter`، `result_count`، `original_result_count`، `visitor_hash`، `lang`، `created_at`.
- `watch_demand_requests`: ثبت `brand`، `model_query`، `reference_code`، `normalized_key`، `budget_toman`، `customer_name`، `contact`، `notes`، `source`، `status`، `linked_watch_id` (FK به `watches` با `ON DELETE SET NULL`)، `admin_notes`، `lang`، `visitor_hash`، `created_at`، `updated_at`.

### Endpoints
- **`POST /api/demand/search`** (عمومی، Rate Limit: `60/min`)
  - **Request:** `{ query, categoryFilter?, resultCount, originalResultCount, lang?, visitorId? }`
  - **Response:** `202 { ok: true, recorded: boolean }`
  - **نکته امنیتی:** ربات‌ها و عبارت‌های کوتاه‌تر از ۲ کاراکتر نادیده گرفته می‌شوند؛ جست‌وجوی تکراری یک بازدیدکننده در ۱۰ دقیقه اخیر ثبت مجدد نمی‌شود؛ IP خام ذخیره نمی‌شود.
- **`POST /api/demand/requests`** (عمومی، Rate Limit: `10/min`)
  - **Request:** `{ brand?, modelQuery, referenceCode?, budgetToman?, customerName?, contact?, notes?, source?, lang?, visitorId? }`
  - **Response:** `201 { success: true, id, brand, modelQuery, referenceCode }`
- **`GET /api/admin/demand/report?days=30`** (دسترسی `catalog`، `Cache-Control: no-store`)
  - **Response:** `200 { summary, missingWatches, marketOpportunities, restockPriorities, brandGaps, requests, range }`
- **`PATCH /api/admin/demand/requests/:id`** (دسترسی `catalog`)
  - **Request:** `{ status?, adminNotes?, linkedWatchId? }`
  - **Response:** `200` رکورد به‌روزشده
- **`POST /api/admin/demand/create-draft`** (دسترسی `catalog`)
  - **Request:** `{ brand, modelQuery, referenceCode?, description?, features?, approxUsdMsrp?, requestIds?, normalizedKey? }`
  - **Response:** `201 { watch, linkedRequestCount }`

## ۴. تغییرات Frontend
- سرویس‌ها: `frontend/services/demand.ts` و `frontend/services/demandExport.ts`.
- فروشگاه: `frontend/components/watches/OriginalRequestWidget.tsx`، ویرایش `CatalogBrowser.tsx` و `ProductGrid.tsx`.
- پنل ادمین: `frontend/app/[lang]/admin/demand/page.tsx`، کامپوننت‌های `frontend/components/admin/demand/*` و افزودن لینک منو در `AdminNavigation.tsx`.

## ۵. معیارهای پذیرش (Acceptance Criteria)
- [x] ثبت جست‌وجوهای بدون نتیجه اورجینال (حتی اگر غیراورجینال تطبیق یابد) با فیلتر ربات و deduplication ده دقیقه‌ای و بدون ذخیره IP خام.
- [x] امکان ثبت فرم درخواست تامین ساعت اورجینال از نتایج خالی و بنر کاتالوگ.
- [x] کنترل دسترسی روی تمام اندپوینت‌های `/api/admin/demand/*` (۴۰۱ بدون ورود، ۴۰۳ برای `user` و `staff_orders`، ۲۰۰/۲۰۱ برای `admin` و `staff_catalog`).
- [x] تجمیع دقیق ۵ سیگنال + ۲۰ بنچمارک بازار اورجینال، شکاف برندها و اولویت تامین مجدد اورجینال.
- [x] ساخت پیش‌نویس اورجینال با یک کلیک (`category: 'original'`, `status: 'draft'`) و لینک خودکار درخواست‌های مرتبط و مدیریت برخورد SKU.
- [x] داشبورد ادمین `/[lang]/admin/demand` با ۴ تب، ساخت پیش‌نویس یک‌کلیکی و خروجی Markdown و Sourcing Seed JSON.
- [x] رعایت سقف ۲۰۰ خط در تمام ماژول‌ها و مرزهای Clean Architecture.

## ۶. تایید و تست (Verification)
- [x] `node scripts/check-file-sizes.cjs`
- [x] `backend`: `pnpm build` و `pnpm test` (۴۸/۴۸ تست پاس)
- [x] `frontend`: `pnpm typecheck`، `pnpm test` (۲۹/۲۹ تست پاس) و `pnpm build`
