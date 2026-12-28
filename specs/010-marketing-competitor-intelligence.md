# 010 — مرکز هوش بازاریابی چندمنبعی، تحلیل رقبا و رشد محصولات اورجینال

- **وضعیت:** Implemented
- **تاریخ:** 2026-12-28

## ۱. هدف (Overview)
در ادامه Spec 009 (کشف تقاضای داخلی مشتریان)، برای بهبود بازاریابی ساعت‌های **اورجینال** نیاز به یک سیستم جامع هوش بازاریابی چندمنبعی داریم که علاوه بر تقاضای مشتریان داخلی، موارد زیر را نیز پوشش دهد:
1. **تحلیل رقبا:** مقایسه جایگاه قیمتی ما در برابر رقبا (`pricePositioning`: گران‌تر، رقابتی، مزیت قیمتی)، شناسایی **شکاف محصولی با رقبا** (`assortmentGaps`: مدل‌هایی که رقبا می‌فروشند و ما نداریم) و کارت امتیاز هر رقیب/منبع (`scorecards`).
2. **ورود سیگنال از منابع متعدد:** فروشگاه‌های رقیب، مارکت‌پلیس‌ها، ترندهای جست‌وجوی گوگل (`Google Suggest Iran + Global`)، بازخورد شبکه‌های اجتماعی و دیلرهای جهانی (`competitor_signals`).
3. **تحلیل کانال‌ها و کمپین‌های UTM:** عملکرد منابع ورودی (`channels`) و کمپین‌ها (`campaigns`) روی مشاهده ساعت‌های اورجینال و افزودن به سبد خرید.
4. **تشخیص نشت تبدیل و برندگان آماده تبلیغ:** شناسایی ساعت‌های اورجینال پربازدید با نرخ تبدیل پایین (به‌همراه علت: قیمت بالاتر از رقیب، ناموجودی، سئو ناقص، توضیحات کوتاه، نبود تصویر) و محصولات دارای مزیت برای پروموشن.
5. **تحلیل شکاف محتوا و سئو:** پیشنهاد موضوعات مقاله/اینستاگرام بر اساس ترکیب تقاضای مشتری و شکاف رقبا (فیلتر کردن موضوعات پوشش‌داده‌شده در مجله) + ممیزی سئوی محصولات اورجینال.
6. **برنامه اقدام هفتگی بازاریابی** و دستور `/marketing` در تلگرام ادمین + ابزار CLI چندمنبعی `scripts/catalog-sourcing/market-intel.cjs`.

## ۲. نیازمندی‌ها و جریان کاربر (User Flow)
- تیم بازاریابی/کاتالوگ می‌تواند سیگنال‌های رقبا و ترندهای بازار را به‌صورت دستی از پنل ادمین ثبت کند یا از طریق اسکریپت `market-intel.cjs` از گوگل (ایران و جهانی)، دیلرهای جهانی و اسنپ‌شات رقبای ایرانی به‌صورت گروهی ارسال کند.
- در صفحه `/[lang]/admin/marketing`، چهار تب («تحلیل رقبا و قیمت»، «کانال‌ها، کمپین‌ها و نشت تبدیل»، «محتوا، سئو و آمادگی تبلیغ»، و «ثبت و مدیریت سیگنال‌ها») همراه با برنامه اقدام هفتگی و دکمه دانلود گزارش مدیریتی Markdown در دسترس است.
- روی هر مدل غایب رقیب، دکمه «+ ساخت پیش‌نویس اورجینال» با یک کلیک محصول پیش‌نویس (`category: 'original'`, `status: 'draft'`) می‌سازد.

## ۳. قرارداد API و Backend
### جدول دیتابیس (مهاجرت `0006_marketing_competitor_signals`)
- `competitor_signals`: ستون‌های `source_name`، `source_type`، `signal_kind`، `brand`، `model_name`، `reference_code`، `normalized_key`، `price_toman`، `price_usd`، `in_stock`، `popularity_score`، `url`، `notes`، `observed_at`، `created_at`، `updated_at` با کلید یکتای `(source_name, normalized_key, signal_kind)`.

### Endpoints (تماماً نیازمند دسترسی `catalog`)
- **`GET /api/admin/marketing/report?days=30`** (`Cache-Control: no-store`, `days` بین `1..365`)
- **`GET /api/admin/marketing/signals`**
- **`POST /api/admin/marketing/signals`** (`201`) — upsert تک‌سیگنال
- **`POST /api/admin/marketing/signals/bulk`** (`201`) — upsert تراکنشی تا ۲۰۰ سیگنال
- **`DELETE /api/admin/marketing/signals/:id`** (`204`)
- **تلگرام ادمین:** دستور `/marketing`
- **ابزارهای MCP (نسخه `1.2.0`، هم Remote HTTP `/mcp` و `/api/mcp` و هم Stdio `mcp/index.mjs`):**
  - `get_demand_report`، `update_demand_request`، `create_original_draft_from_demand`
  - `get_marketing_report`، `list_competitor_signals`، `upsert_competitor_signals`، `delete_competitor_signal`
  - بارگذاری خودکار `ARIWATCH_AGENT_KEY` و `ARIWATCH_API_URL` از `.env` ریشه در ابزارهای محلی (`mcp/api.mjs`، `run.cjs`، `market-intel.cjs`).

## ۴. تغییرات Frontend و ابزارها
- `frontend/app/[lang]/admin/marketing/page.tsx` و کامپوننت‌های `frontend/components/admin/marketing/*`
- `frontend/services/marketing.ts` و `frontend/services/marketingExport.ts`
- `frontend/components/admin/AdminNavigation.tsx`
- `scripts/catalog-sourcing/market-intel.cjs` و به‌روزرسانی `.agents/skills/original-watch-sourcing/SKILL.md`

## ۵. معیارهای پذیرش (Acceptance Criteria)
- [x] ثبت و به‌روزرسانی idempotent (تکی و گروهی) سیگنال‌های چندمنبعی با اعتبارسنجی دقیق URL و مقادیر.
- [x] کنترل دسترسی کامل روی تمام اندپوینت‌های `/api/admin/marketing/*` (۴۰۱ بدون ورود، ۴۰۳ برای `user` و `staff_orders`، ۲۰۰/۲۰۱/۲۰۴ برای `admin` و `staff_catalog`).
- [x] تحلیل دقیق جایگاه قیمتی، شکاف محصولی با رقبا و کارت امتیاز رقبا.
- [x] تحلیل کانال‌ها/کمپین‌های UTM، تشخیص نشت تبدیل، انتخاب برندگان تبلیغ، شکاف محتوا/سئو و برنامه اقدام اولویت‌بندی‌شده.
- [x] ساخت پیش‌نویس اورجینال یک‌کلیکی روی شکاف‌های محصولی رقبا و خروجی گزارش Markdown مدیریتی.
- [x] عملکرد صحیح دستور `/marketing` در ربات تلگرام و ابزار چندمنبعی `market-intel.cjs`.
- [x] پشتیبانی کامل هر ۷ ابزار تقاضا و هوش بازاریابی در MCP ریموت و محلی (مجموع ۱۵ ابزار).
- [x] رعایت سقف ۲۰۰ خط در تمام ماژول‌ها و مرزهای Clean Architecture.

## ۶. تایید و تست (Verification)
- [x] `node scripts/check-file-sizes.cjs`
- [x] `backend`: `pnpm build` و `pnpm test` (۴۹/۴۹ تست پاس)
- [x] `frontend`: `pnpm typecheck`، `pnpm test` (۳۰/۳۰ تست پاس) و `pnpm build`
