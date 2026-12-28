# ورک‌فلو استخراج، تطبیق ارز و انتشار محصولات اورجینال

این مستند نحوه استفاده از ابزار خودکار `scripts/catalog-sourcing/` را برای استخراج مشخصات و قیمت رسمی ساعت‌های اورجینال، تطبیق با نرخ لحظه‌ای ارز، مقایسه قیمت با بازار جهانی و انتشار مستقیم روی AriWatch توضیح می‌دهد.

## ساختار فایل‌ها

- `scripts/catalog-sourcing/fx.cjs`: دریافت نرخ لحظه‌ای دلار، یورو و فرانک از TGJU (تبدیل ریال به تومان) و بنچمارک تتر از Wallex (`USDTTMN`).
- `scripts/catalog-sourcing/extractors/prestigetime.cjs`: استخراج قیمت رسمی (`Retail MSRP`)، قیمت دیلر جهانی (`offers.price`)، لینک محصول و تصویر استودیویی با بررسی magic bytes (JPEG/PNG/WebP).
- `scripts/catalog-sourcing/pricing.cjs`: تبدیل ارز به تومان، اعمال حاشیه سود اختیاری (`--margin`)، رندسازی (`--round`)، ساخت SKU و تولید مشاهدات مقایسه قیمت.
- `scripts/catalog-sourcing/bundle.cjs`: تولید `workbook.xlsx` (دقیقاً مطابق قالب ایمپورت گروهی AriWatch)، `images.zip` (مسطح و امن)، `report.md` و `report.json`.
- `scripts/catalog-sourcing/publisher.cjs`: انتشار و به‌روزرسانی **idempotent** بر اساس SKU در حالت `bulk` یا `rest` و ثبت مشاهدات در `/api/admin/prices`.
- `scripts/catalog-sourcing/run.cjs`: رابط خط فرمان اصلی.
- `scripts/catalog-sourcing/seeds/omega-10.json`: لیست ۱۰ مدل منتخب اورجینال امگا.

## نحوه اجرا

### ۱. ساخت بسته و گزارش مقایسه (بدون انتشار)

```powershell
node scripts/catalog-sourcing/run.cjs --seed scripts/catalog-sourcing/seeds/omega-10.json --out scripts/catalog-sourcing/output/omega-10
```

خروجی‌ها در `scripts/catalog-sourcing/output/omega-10/` ذخیره می‌شوند (در `.gitignore` قرار دارد):
- `workbook.xlsx`
- `images.zip`
- `report.md`
- `report.json`
- `images/` (پیش‌نمایش تصاویر دانلودشده)

### ۲. انتشار مستقیم روی سایت زنده (`https://ariwatch.ir`)

ابتدا در پنل ادمین (`https://ariwatch.ir/fa/admin/agent-keys`) یک کلید محدود `staff_catalog` با پیشوند `aw_agent_` بسازید، سپس:

```powershell
$env:ARIWATCH_AGENT_KEY="aw_agent_YOUR_KEY_HERE"
node scripts/catalog-sourcing/run.cjs --seed scripts/catalog-sourcing/seeds/omega-10.json --publish --api-url https://ariwatch.ir
```

> نکته: پیش‌فرض `--api-url` روی `https://ariwatch.ir` (پروکسی هم‌دامنه `/api/*`) تنظیم شده تا درخواست‌های `POST` و `multipart/form-data` بدون محدودیت CDN به بک‌اند برسند.

## آپشن‌های CLI

| پرچم | پیش‌فرض | توضیح |
| :--- | :--- | :--- |
| `--seed <path>` | اجباری | مسیر فایل JSON ورودی ساعت‌ها |
| `--out <dir>` | `scripts/catalog-sourcing/output/<name>` | پوشه خروجی فایل‌ها |
| `--publish` | خاموش | انتشار مستقیم روی API |
| `--api-url <url>` | `https://ariwatch.ir` | آدرس پایه سایت یا API |
| `--agent-key <token>` | `ARIWATCH_AGENT_KEY` | کلید ایجنت با دسترسی `staff_catalog` |
| `--mode <bulk\|rest>` | `bulk` | روش انتشار (`bulk` با اکسل+زیپ، یا `rest` مستقیم) |
| `--margin <percent>` | `0` | درصد مارکاپ/حاشیه سود روی قیمت رسمی |
| `--round <toman>` | `100000` | گرد کردن قیمت نهایی به نزدیک‌ترین مضرب تومان |
| `--usd-rate <toman>` | خودکار | تعیین دستی نرخ دلار به تومان |
