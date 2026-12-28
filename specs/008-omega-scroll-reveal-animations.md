# 008 — انیمیشن ظاهر شدن تدریجی بخش‌ها هنگام اسکرول به سبک امگا

- **وضعیت:** Implemented
- **تاریخ:** 2026-12-28

## ۱. هدف (Overview)
در حال حاضر کل بخش‌های فروشگاه بدون حرکت ورودی و یک‌جا روی صفحه نمایش داده می‌شوند. این ویژگی سیستم سبک و روان **Scroll Reveal** را به سبک وب‌سایت OMEGA پیاده‌سازی می‌کند تا با اسکرول کاربر، متن‌ها، تصاویر و کارت‌های هر بخش با یک انیمیشن نرم و لوکس ظاهر شوند؛ بدون اینکه LCP هیرو، SSR یا عملکرد سایت افت کند.

## ۲. نیازمندی‌ها و جریان کاربر (User Flow)
- اسلاید اول هیرو (`Hero Slide 1`) بدون هیچ تأخیری نمایش داده می‌شود (حفظ سرعت بارگذاری و LCP).
- در اسلایدهای بعدی هیرو (اسلاید ۲ به بعد)، متن با جابه‌جایی نرم عمودی و fade هنگام فعال شدن اسلاید ظاهر می‌شود.
- با اسکرول به سمت پایین صفحه، عناصر دارای `data-reveal` فقط **یک بار** و با منحنی `cubic-bezier(0.22, 1, 0.36, 1)` ظاهر می‌شوند:
  - `data-reveal="up"`: ظهور نرم از پایین به بالا (`translate3d(0, 24px, 0)`) برای تیترها، متن‌ها و کارت‌ها.
  - `data-reveal="fade"`: ظهور آرام فقط با `opacity` (مناسب کانتینرهای افقی یا CTA).
  - `data-reveal="media"`: ظهور نرم فریم تصویر/ویدیو با کمی بزرگ‌نمایی اولیه (`scale(1.03)`) که آرام می‌نشیند.
- کارت‌های کنار هم در شبکه‌ها با `data-reveal-delay="1..4"` به‌صورت پلکانی (stagger) ظاهر می‌شوند.
- عناصر داینامیک جدید (مثل `SaleOffers` پس از هیدریشن یا `ProductGrid` پس از فیلتر) با `MutationObserver` به‌صورت خودکار شناسایی می‌شوند.
- هنگام رسیدن به انتهای صفحه، تمام عناصر باقی‌مانده اجباری `visible` می‌شوند تا هیچ بخشی مخفی نماند.
- در مسیرهای `/admin` و همچنین در صورت فعال بودن `prefers-reduced-motion: reduce` مرورگر، انیمیشن‌ها غیرفعال هستند و همه عناصر بلافاصله دیده می‌شوند.

## ۳. قرارداد API و Backend
- نیازی به تغییر Backend یا Endpoint جدید نیست.

## ۴. تغییرات Frontend
- `frontend/app/globals.css`: افزودن قوانین GPU-accelerated برای `[data-reveal]` و `[data-reveal-delay]` و احترام به `prefers-reduced-motion`.
- `frontend/components/ui/ScrollRevealObserver.tsx`: ناظر سراسری کلاینتی مبتنی بر `IntersectionObserver`، `MutationObserver` و fallback انتهای صفحه.
- `frontend/app/[lang]/layout.tsx`: نصب `<ScrollRevealObserver />` در لایه اصلی.
- `frontend/components/home/hero/AriWatchHero.tsx`: ترنزیشن نرم متن اسلاید دوم به بعد.
- افزودن `data-reveal` در `BuyingPathsSection`، `SaleOffers`، `page.tsx` (بخش انتخاب کلکسیونرها)، `EditorialSlider`، `CategorisedLookbook`، `LookbookRightCol`، `CategorySpotlight`، `HighCopyShowcase`، `CustomOrderBanner`، `BrandStoryTeaser`، `InstagramPosts` و `ProductGrid`.

## ۵. معیارهای پذیرش (Acceptance Criteria)
- [x] اسلاید اول هیرو بدون هیچ تأخیر و مخفی‌سازی نمایش داده شود.
- [x] هنگام اسکرول، عناصر پایین‌تر از viewport به‌صورت نرم و فقط یک بار ظاهر شوند.
- [x] هیچ ویژگی `data-reveal` روی کانتینر `position: sticky` یا والد آن قرار نگیرد تا اسکرول sticky مختل نشود.
- [x] هیچ ویژگی `data-reveal` روی `<img>` دارای `group-hover:scale-*` قرار نگیرد تا انیمیشن هاور دست‌نخورده بماند.
- [x] پشتیبانی کامل از `prefers-reduced-motion` و عدم اجرا در مسیرهای `/admin`.
- [x] تمام ماژول‌ها زیر ۲۰۰ خط باقی بمانند.

## ۶. تایید و تست (Verification)
- [x] `node scripts/check-file-sizes.cjs`
- [x] `frontend`: `pnpm typecheck`
- [x] `frontend`: `pnpm test`
- [x] `frontend`: `pnpm build`
