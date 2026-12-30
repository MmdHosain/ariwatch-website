# 013 — صفحات اختصاصی سئوشده برندها و اصلاح لینک‌های بن‌بست مگامنو

- **وضعیت:** Implemented
- **تاریخ:** 2026-12-30

## ۱. هدف (Overview)
در حال حاضر ۴ تا از ۵ کارت اصلی تب اورجینال در مگامنو (`daytona`, `nautilus`, `royal`, `lange`) و همچنین لینک‌های `patek`, `audemars`, `men`, `women` به صفحه خالی (۰ محصول) می‌رسند. همچنین برای کلیدواژه‌های خریدی فارسی و انگلیسی هر برند هیچ صفحه اختصاصی قابل ایندکس در گوگل و `sitemap.xml` وجود ندارد.

این ویژگی همزمان:
1. تمام لینک‌های بن‌بست مگامنو را با برندها و مدل‌های واقعی موجود در کاتالوگ جایگزین می‌کند.
2. صفحات اختصاصی سئوشده `/[lang]/brands` و `/[lang]/brands/[slug]` را برای ۱۵ برند فعال کاتالوگ می‌سازد و در `sitemap.xml` ثبت می‌کند.

## ۲. نیازمندی‌ها و جریان کاربر (User Flow)
- کاربر از طریق مگامنو (یا لینک مستقیم/گوگل) وارد صفحه لیست برندها (`/[lang]/brands`) یا صفحه اختصاصی یک برند (`/[lang]/brands/omega`, `/fa/brands/rolex`, ...) می‌شود.
- صفحه برند شامل breadcrumb، تیتر H1 و معرفی کوتاه برند، نوار لینک داخلی به سایر برندها، گرید محصولات همان برند، فرم درخواست تامین مدل‌های خارج از کاتالوگ (`OriginalRequestWidget`) و دکمه کانسیرژ است.
- در مگامنو هیچ کلیکی روی کارت‌ها یا لینک‌های تب `watches` و `original` به صفحه خالی نمی‌رسد.

## ۳. قرارداد داده و سئو
- `frontend/services/catalog/brandsData.ts`: فهرست ۱۵ برند واقعی کاتالوگ (`omega`, `rolex`, `cartier`, `longines`, `tudor`, `breitling`, `iwc`, `tag-heuer`, `rado`, `tissot`, `hamilton`, `seiko`, `citizen`, `orient`, `casio`) با عنوان/توضیحات متا و معرفی فارسی و انگلیسی.
- `frontend/services/catalog/brands.ts`: توابع `getBrandBySlug`، `matchesBrand` (پشتیبانی از SKU و نام‌های فارسی/انگلیسی همراه با نرمال‌سازی نیم‌فاصله و کاراکترهای عربی و تطابق کامل کلمه برای نام‌های کوتاه مثل `iwc`)، `filterWatchesByBrand` و `getBrandsWithCounts`.
- `frontend/services/seo.ts`: افزودن `brandMetadata` و `brandJsonLd` (ساختار `CollectionPage` + `ItemList`).
- `frontend/app/sitemap.ts`: افزودن `/brands` و تمام `/brands/[slug]` برای `en` و `fa` با اولویت `0.85`.

## ۴. تغییرات Frontend
- جدید: `frontend/services/catalog/brandsData.ts`
- جدید: `frontend/services/catalog/brands.ts`
- جدید: `frontend/app/[lang]/brands/page.tsx`
- جدید: `frontend/app/[lang]/brands/[slug]/page.tsx`
- جدید: `frontend/tests/brands.test.cjs`
- ویرایش: `frontend/services/seo.ts`
- ویرایش: `frontend/app/sitemap.ts`
- ویرایش: `frontend/components/layout/header/megaMenuData.ts`
- ویرایش: `frontend/components/layout/header/megaMenuSecondaryData.ts`
- ویرایش: `frontend/components/layout/header/MegaMenu.tsx`

## ۵. معیارهای پذیرش (Acceptance Criteria)
- [x] تمام ۱۵ برند واقعی کاتالوگ در `BRAND_CATALOG` با متادیتای کامل فارسی و انگلیسی تعریف شده باشند.
- [x] تطابق برندها (`matchesBrand`) روی SKU و نام فارسی/انگلیسی (با نیم‌فاصله و کاراکترهای عربی) بدون خطای اشتباه کار کند.
- [x] صفحات `/[lang]/brands` و `/[lang]/brands/[slug]` با metadata، breadcrumb، لینک‌های داخلی برندها، `ProductGrid`، فرم `OriginalRequestWidget` و JSON-LD (`CollectionPage` + `ItemList`) رندر شوند.
- [x] `sitemap.xml` شامل `/brands` و تمام صفحات برندها در هر دو زبان باشد.
- [x] لینک‌های بن‌بست مگامنو (`daytona`, `nautilus`, `royal`, `lange`, `patek`, `audemars`, `men`, `women`) از تب‌های `watches` و `original` حذف و با لینک‌های واقعی و `/brands/...` جایگزین شده باشند.
- [x] رعایت سقف ۲۰۰ خط در تمام ماژول‌ها.

## ۶. تایید و تست (Verification)
- [x] `node scripts/check-file-sizes.cjs`
- [x] `frontend`: `pnpm typecheck`، `pnpm test` و `pnpm build`
