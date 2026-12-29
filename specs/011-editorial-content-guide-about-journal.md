# 011 — گسترش بخش‌های متنی سایت، مجله ساعت، راهنمای خرید و درباره ما

- **وضعیت:** Implemented
- **تاریخ:** 2026-12-29

## ۱. هدف (Overview)
صفحات متنی و محتوایی آری‌واچ شامل مجله ساعت (`/[lang]/blog`)، راهنمای خرید (`/[lang]/support`)، صفحات درباره ما (`/[lang]/story` و ۴ فصل آن)، قوانین و حریم خصوصی (`/[lang]/terms` و `/[lang]/privacy`) و توضیحات سرویس کانسیرژ (`/[lang]/concierge`) نیازمند محتوای جامع، دوزبانه (فارسی و انگلیسی)، همسو با واقعیت‌های عملیاتی فروشگاه (سقف پرداخت آنلاین ۱۰۰ میلیون تومان و سفارش استعلامی بالای ۱۰۰ میلیون، ارسال بیمه‌شده و مهلت بررسی ۷ روزه) و سئو هستند. همچنین جدول مقالات در پروداکشن خالی بود و باید با ۱۲ مقاله تخصصی (۶ فارسی + ۶ انگلیسی) متصل به محصولات اورجینال منتشرشده، به‌صورت idempotent پر شود.

## ۲. نیازمندی‌ها و جریان کاربر (User Flow)
- **مجله ساعت (`/[lang]/blog` و `/[lang]/blog/[slug]`):** کاربر مقالات تخصصی ساعت‌سازی را با تیترهای ساختاریافته (`##`)، لیست‌های بولت‌دار، زمان تقریبی مطالعه و کارت محصولات واقعی (با رعایت منطق استعلام کانسیرژ برای ساعت‌های بالای ۱۰۰ میلیون تومان و بدون نمایش عدد خام موجودی) می‌خواند.
- **راهنمای خرید (`/[lang]/support`):** کاربر با منوی لنگر سریع بین ۶ بخش حرکت می‌کند: تفاوت اصالت اورجینال/های‌کپی/سفارش اختصاصی، جدول سایز بر اساس دور مچ، مسیر پرداخت آنلاین vs کانسیرژ و ارسال بیمه‌شده، پروتکل بررسی و مهلت ۷ روزه، اصول نگهداری ساعت مکانیکی، و ۱۰ پرسش متداول کامل.
- **درباره ما (`/[lang]/story` و ۴ زیرصفحه):** مانیفست برند، ۴ ستون استاندارد، مسیر ۴ مرحله‌ای از استعلام تا تحویل بیمه‌شده، معرفی شرکت آرش آریا راد، و ۴ فصل اختصاصی با تصاویر متمایز و پیوند بین فصول.
- **کانسیرژ و قوانین:** افزودن راهنمای ۳ مرحله‌ای در صفحه کانسیرژ، متادیتای سئو برای همه صفحات، تکمیل شرایط استفاده و حریم خصوصی، و ثبت همه مسیرها در `sitemap.ts`.

## ۳. قرارداد API و Backend
- **Seed خودکار و idempotent هنگام بالا آمدن سرور (`initDb`):**
  - فایل‌ها: `backend/src/infrastructure/database/editorial/{types,articlesFa1,articlesFa2,articlesEn1,articlesEn2,seedEditorialBlog}.ts`
  - در `postgres.ts` درون تراکنش `initDb()` (تحت `pg_advisory_xact_lock`) فراخوانی `await seedEditorialBlog(tx)`.
  - رفتار idempotent: برای هر مقاله کلید یکتای `(lang, slug)` بررسی می‌شود؛ در صورت وجود از روی آن عبور می‌شود تا ویرایش‌های ادمین هرگز بازنویسی نشوند.
  - اتصال محصول: بلوک‌های `{ type: 'sku', sku }` فقط در صورت وجود ساعت `published` با آن SKU به `{ type: 'product', watchId }` تبدیل می‌شوند و در غیر این صورت به‌آرامی حذف می‌شوند.
- **نکات امنیتی / .env:** هیچ تغییر اسکیمای دیتابیس یا کلید جدیدی نیاز نیست؛ همه مقالات توسط `articleInput()` اعتبارسنجی می‌شوند.

## ۴. تغییرات Frontend
- **Blog UI:** `components/blog/ArticleBlocks.tsx`، به‌روزرسانی `components/blog/BlogProduct.tsx`، `app/[lang]/blog/page.tsx` و `app/[lang]/blog/[slug]/page.tsx`.
- **Guide/Support UI & Dict:** `dictionaries/{fa,en}/guide.json`، `components/guide/{GuideHeroNav,GuideCoreSections,GuideCareAndFaq}.tsx`، `app/[lang]/support/page.tsx`، لینک‌های لنگر در `megaMenuSecondaryData.ts` و `FooterLinks.tsx`، به‌روزرسانی `support.faq1A` در `dictionaries/{fa,en}/pages.json`.
- **About/Story UI & Dict:** `dictionaries/{fa,en}/storyContent.json`، `components/story/{StoryOverviewSections,StoryArticleView}.tsx`، `app/[lang]/story/page.tsx` و ۴ زیرصفحه آن.
- **Supporting Pages & SEO:** `components/layout/StoreNotice.tsx`، `app/[lang]/{terms,privacy,concierge}/page.tsx`، `dictionaries/{fa,en}/common.json`، `app/sitemap.ts`.

## ۵. معیارهای پذیرش (Acceptance Criteria)
- [x] ۱۲ مقاله تخصصی (۶ فارسی + ۶ انگلیسی) در `seedEditorialBlog` با اعتبارسنجی کامل `articleInput()` تعریف و به‌صورت idempotent هنگام `initDb` درج می‌شوند.
- [x] `BlogProduct` برای ساعت‌های بالای ۱۰۰ میلیون تومان دکمه «استعلام موجودی و ثبت سفارش» با لینک `/concierge?model=` نمایش می‌دهد و عدد خام موجودی را نمایش نمی‌دهد.
- [x] صفحه `ArticleBlocks` تیترهای `## `، لیست‌های `- ` و بلوک‌های محصول را به‌صورت خوانا رندر می‌کند.
- [x] صفحه `/[lang]/support` شامل ۶ بخش کامل و ۱۰ پرسش متداول دوزبانه با لنگرهای فعال منو و فوتر است.
- [x] صفحات `/[lang]/story` و ۴ زیرصفحه آن با محتوای کامل، تصاویر متمایز و متادیتای سئو پیاده‌سازی شده‌اند.
- [x] صفحات `terms`، `privacy` و `concierge` متادیتای سئو و متن کامل و هماهنگ با سیاست‌های واقعی فروشگاه دارند و در `sitemap.ts` ثبت شده‌اند.
- [x] هیچ فایلی از مرز ۲۰۰ خط و قواعد معماری Clean Architecture عبور نمی‌کند.

## ۶. تایید و تست (Verification)
- [x] `node scripts/check-file-sizes.cjs`
- [x] `backend`: `pnpm build` و `pnpm test` (شامل `editorial-seed.test.cjs`)
- [x] `frontend`: `pnpm typecheck`، `pnpm test` و `pnpm build`
