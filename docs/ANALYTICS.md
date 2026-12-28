# راه‌اندازی و راهنمای مانیتورینگ بازدید آری‌واچ (Analytics & Monitoring)

آری‌واچ به صورت پیش‌فرض دارای **سه لایه مانیتورینگ** است:

## ۱. آنالیتیکس اختصاصی داخلی + تلگرام (فعال به صورت پیش‌فرض)
- بدون نیاز به هیچ سرویس خارجی و مقاوم در برابر فیلترینگ و کندی اینترنت.
- داده‌ها در جدول `analytics_events` (بدون ذخیره IP خام؛ فقط هش روزانه SHA-256) ثبت می‌شوند.
- صفحات `/admin`، `/api` و ربات‌ها/کراولرها نادیده گرفته می‌شوند.
- **داشبورد ادمین:** `https://ariwatch.ir/fa/admin/analytics` (دسترسی: `admin` و `staff_orders`).
  - نمایش کاربران آنلاین ۵ دقیقه اخیر، روند بازدید روزانه، قیف تبدیل، پربازدیدترین ساعت‌ها/صفحات، منابع ورودی، دستگاه/مرورگر و جدول بازدیدهای اخیر.
- **دستور تلگرام:** اگر ربات تلگرام فعال باشد، دستور `/stats` خلاصه وضعیت لحظه‌ای و ۲۴ ساعت گذشته را می‌فرستد.

## ۲. Umami سلف‌هاست روی VPS
سرویس‌های `umami-db` و `umami` در [deploy/docker-compose.vps.yml](../deploy/docker-compose.vps.yml) تحت پروفایل اختیاری `umami` تعریف شده‌اند تا دیپلوی CI فعلی بدون تنظیم اسرار Umami دچار خطا نشود.

مراحل فعال‌سازی روی VPS:
1. این متغیرها را به `/srv/ariwatch/.env` اضافه کنید:
   ```env
   COMPOSE_PROFILES=umami
   UMAMI_DB_USER=umami
   UMAMI_DB_PASSWORD=<یک رمز عبور تصادفی قوی>
   UMAMI_DB_NAME=umami
   UMAMI_APP_SECRET=<رشته تصادفی حداقل ۳۲ کاراکتر>
   ```
2. در DNS و reverse proxy (Caddy/Nginx روی شبکه `proxy`) ساب‌دامنه زیر را متصل کنید:
   - `analytics.ariwatch.ir` -> `ariwatch-umami:3000`
3. استک را بالا بیاورید:
   ```bash
   docker compose -p ariwatch -f docker-compose.vps.yml --profile umami up -d
   ```
4. وارد داشبورد Umami شوید (ورود اولیه پیش‌فرض `admin` / `umami` — **فوراً رمز عبور را تغییر دهید**)، یک Website برای `ariwatch.ir` بسازید و مقادیر زیر را در پنل ادمین آری‌واچ (`/fa/admin/analytics` → بخش «مدیریت هر سه سیستم مانیتورینگ») یا در `.env` ثبت کنید:
   - `UMAMI_WEBSITE_ID`: شناسه UUID وب‌سایت
   - `UMAMI_SCRIPT_URL`: `https://analytics.ariwatch.ir/script.js`
   - `Umami Dashboard URL`: `https://analytics.ariwatch.ir`

### اجرای لوکال Umami
```bash
docker compose --profile umami up -d umami-db umami
```
سپس روی `http://localhost:3002` در دسترس است.

## ۳. Google Analytics 4 (GA4) و Microsoft Clarity
برای تحلیل‌های پیشرفته، **ضبط ویدیوی رفتار کاربر (Session Replay)** و **نقشه حرارتی (Heatmap)** می‌توانید شناسه‌ها را بدون بیلد مجدد Docker مستقیماً در `/fa/admin/analytics` وارد و ذخیره کنید (یا در `.env` قرار دهید):
- **GA4 Measurement ID:** با فرمت `G-XXXXXXXXXX`
- **Microsoft Clarity Project ID:** شناسه ۶ تا ۲۴ کاراکتری حروف/عدد
> توجه: در صورت فعال بودن در پنل ادمین، مقادیر پنل بر متغیر محیطی اولویت دارند. همه شناسه‌ها برای جلوگیری از XSS با Regex سخت‌گیرانه در بک‌اند و فرانت‌اند اعتبارسنجی می‌شوند.
