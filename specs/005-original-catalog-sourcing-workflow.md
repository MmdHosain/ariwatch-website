# 005 — ورک‌فلو استخراج، قیمت‌گذاری ارزی، مقایسه و انتشار محصولات اورجینال

- **وضعیت:** Implemented
- **تاریخ:** 2026-12-27

## ۱. هدف (Overview)
فروشگاه AriWatch در حال حاضر هیچ محصول اورجینالی در کاتالوگ زنده (`https://ariwatch.ir`) ندارد. این ویژگی یک ورک‌فلو قابل تکرار (CLI + Skill ایجنت + مستندات) می‌سازد که:
- اطلاعات واقعی ساعت‌های لوکس اورجینال (قیمت رسمی MSRP دلاری، قیمت فروش دیلر جهانی و تصویر استودیویی با کیفیت) را از منابع معتبر استخراج می‌کند.
- نرخ لحظه‌ای ارز آزاد (TGJU به‌عنوان منبع اصلی و Wallex `USDTTMN` به‌عنوان بنچمارک و جایگزین) را دریافت کرده و قیمت‌ها را با تبدیل و رندسازی تمیز به تومان محاسبه می‌کند.
- مقایسه‌ی قیمت فروشگاه با قیمت دیلر جهانی و بنچمارک تتر را تولید کرده و در بخش **پیگیری قیمت رقبا** (`/api/admin/prices`) ثبت می‌کند.
- بسته‌ی استاندارد `workbook.xlsx` و `images.zip` منطبق با ایمپورت گروهی AriWatch تولید می‌کند و قابلیت انتشار مستقیم (و آپدیت idempotent بر اساس SKU) روی `https://ariwatch.ir` از طریق کلید محدود `aw_agent_...` دارد.

## ۲. نیازمندی‌ها و جریان کاربر (User Flow)
- **گام ۱:** انتخاب یا ایجاد فایل Seed شامل برند، شماره رفرنس، مشخصات فنی و محتوای دوزبانه فارسی-انگلیسی (مثال: `scripts/catalog-sourcing/seeds/omega-10.json`).
- **گام ۲:** اجرای اسکریپت `node scripts/catalog-sourcing/run.cjs --seed <path> --out <dir>` برای:
  - دریافت نرخ لحظه‌ای دلار/یورو/فرانک از TGJU (تبدیل ریال به تومان) و تتر از Wallex (تومان).
  - استخراج `retailUsd`، `dealerUsd`، لینک محصول و دانلود تصویر استودیویی (با بررسی magic bytes) از PrestigeTime.
  - محاسبه‌ی قیمت فروش تومانی با فرمول `round(retailUsd × fxRate × (1 + marginPercent/100), roundTo)` (پیش‌فرض: حاشیه سود `0%`، رندسازی به نزدیک‌ترین `100,000` تومان).
  - تولید `workbook.xlsx`، `images.zip`، `report.json`، `report.md` و پیش‌نمایش تصاویر در `images/`.
- **گام ۳:** بررسی گزارش مقایسه (`report.md`) و در صورت تایید، انتشار با `--publish` و متغیر محیطی `ARIWATCH_AGENT_KEY`:
  - حالت پیش‌فرض (`--mode bulk`): ارسال `multipart/form-data` به `/api/admin/catalog/import/preview` و در صورت نبود خطا تایید با `/api/admin/catalog/import/:id/confirm`.
  - حالت جایگزین (`--mode rest`): ایجاد/به‌روزرسانی مستقیم محصولات از طریق `POST /api/watches` و `PUT /api/watches/:id`.
  - ثبت تمام مشاهدات مقایسه قیمت از طریق `POST /api/admin/prices`.

## ۳. قرارداد API و Backend

### سرویس‌های بیرونی
- **TGJU (اصلی):** `GET https://call1.tgju.org/ajax.json` — فیلدهای `current.price_dollar_rl.p`، `current.price_eur.p` و `current.price_chf.p` (به **ریال**؛ برای تبدیل به تومان بر `10` تقسیم می‌شوند).
- **Wallex (بنچمارک و Fallback):** `GET https://api.wallex.ir/v1/markets` — فیلد `result.symbols.USDTTMN.stats.lastPrice` (به **تومان**؛ بدون تقسیم).
- **PrestigeTime:**
  - جستجو: `GET https://www.prestigetime.com/items.php?search=<ref>`
  - صفحه محصول: استخراج `Retail: $...`، `offers.price` از JSON-LD و `og:image` و دانلود تصویر استودیویی (JPEG/PNG/WebP حداکثر ۵ مگابایت، بررسی magic bytes).

### قراردادهای AriWatch (پیش‌فرض `https://ariwatch.ir` از طریق پروکسی هم‌دامنه `/api/*`)
- **`POST /api/admin/catalog/import/preview`** (`Authorization: Bearer aw_agent_...`, `multipart/form-data`): فیلدهای `workbook` (`workbook.xlsx` با دقیقاً ۱۲ ستون استاندارد در شیت `Products` بدون فرمول) و `images` (`images.zip` مسطح با نام فایل ASCII).
- **`POST /api/admin/catalog/import/:id/confirm`** (`Authorization: Bearer aw_agent_...`): تایید نهایی و درج/به‌روزرسانی تراکنشی بر اساس SKU.
- **`GET /api/watches?includeDrafts=true`** / **`POST /api/watches`** / **`PUT /api/watches/:id`**: استفاده در حالت `rest` و نگاشت `sku -> watchId`.
- **`POST /api/admin/prices`** (`Authorization: Bearer aw_agent_...`):
  - **Request:** `{ watchId, source, url, priceToman }` (`url` با `https://`، `source` حداکثر ۱۲۰ کاراکتر، `priceToman` عدد صحیح مثبت تا سقف `10_000_000_000` تومان).
  - **Response:** `{ success: true }`

### نکات امنیتی / `.env`
- انتشار روی سایت زنده نیازمند کلید محدود `staff_catalog` (`aw_agent_...`) است که از پنل ادمین (`/[lang]/admin/agent-keys`) ساخته شده و از طریق متغیر محیطی `ARIWATCH_AGENT_KEY` یا فلگ `--agent-key` ارسال می‌شود.
- هیچ کلید یا توکنی در مخزن، گزارش‌ها یا فایل‌های Seed ذخیره نمی‌شود.
- پوشه‌ی خروجی باینری `scripts/catalog-sourcing/output/` در `.gitignore` قرار می‌گیرد.

## ۴. تغییرات Frontend و ابزارها
- تغییری در کد Frontend نیاز نیست؛ این ویژگی شامل ابزارهای قابل تکرار زیر است:
  - `scripts/catalog-sourcing/fx.cjs`
  - `scripts/catalog-sourcing/extractors/prestigetime.cjs`
  - `scripts/catalog-sourcing/pricing.cjs`
  - `scripts/catalog-sourcing/bundle.cjs`
  - `scripts/catalog-sourcing/publisher.cjs`
  - `scripts/catalog-sourcing/run.cjs`
  - `scripts/catalog-sourcing/seeds/omega-10.json`
  - `.agents/skills/original-watch-sourcing/SKILL.md`
  - `docs/CATALOG_SOURCING.md`
  - `backend/tests/catalog-sourcing.test.cjs`

## ۵. معیارهای پذیرش (Acceptance Criteria)
- [x] دریافت نرخ زنده دلار/یورو/فرانک از TGJU و بنچمارک تتر از Wallex با پشتیبانی از fallback و `--usd-rate`.
- [x] استخراج واقعی قیمت رسمی MSRP، قیمت دیلر، لینک محصول و تصویر معتبر (magic-byte checked) برای هر ۱۰ مدل امگا.
- [x] تولید `workbook.xlsx` و `images.zip` کاملاً سازگار با اعتبارسنجی `readCatalogRows` و `safeArchive` بک‌اند (بدون خطا).
- [x] تولید گزارش فارسی-انگلیسی `report.md` و `report.json` با مقایسه قیمت رسمی، دیلر جهانی و بنچمارک تتر.
- [x] انتشار و به‌روزرسانی idempotent (عدم ایجاد تکراری هنگام اجرا با نرخ جدید) در تست E2E روی PGlite همراه با ثبت مشاهدات در `/api/admin/prices`.
- [x] مستندسازی کامل ورک‌فلو در `docs/CATALOG_SOURCING.md` و Skill در `.agents/skills/original-watch-sourcing/SKILL.md`.
- [x] آماده بودن بسته نهایی ۱۰ ساعت امگا برای انتشار زنده روی `https://ariwatch.ir` به‌محض دریافت `ARIWATCH_AGENT_KEY`.

## ۶. تایید و تست (Verification)
- [x] `node scripts/check-file-sizes.cjs`
- [x] `backend`: `pnpm build` و `pnpm test` (۴۵/۴۵ تست قبلی + پس از رفع نام فیلد `token` در تست جدید، ۲/۲ تست `catalog-sourcing.test.cjs` پاس شد؛ مجموع ۴۶/۴۶)
- [x] `frontend`: `pnpm typecheck` و `pnpm test` (۲۷/۲۷ پاس)
- [x] اجرای واقعی `node scripts/catalog-sourcing/run.cjs --seed scripts/catalog-sourcing/seeds/omega-10.json --out scripts/catalog-sourcing/output/omega-10` و تایید خروجی با `readCatalogRows` و `safeArchive` (`VALIDATED_ROWS: 10 IMAGES: 10 ERRORS: 0`).
