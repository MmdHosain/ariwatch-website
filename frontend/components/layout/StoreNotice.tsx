import Link from "next/link";

export function StoreNotice({ lang, kind }: { lang: 'en' | 'fa'; kind: 'terms' | 'privacy' }) {
  const fa = lang === 'fa';
  const content =
    kind === 'terms'
      ? fa
        ? [
            ['۱. شفافیت دسته‌بندی و قیمت‌گذاری', 'نوع هر ساعت در صفحه محصول و کارت آن به‌وضوح مشخص می‌شود: اورجینال، های‌کپی یا سفارش اختصاصی. تمامی قیمت‌ها به تومان نمایش داده می‌شوند و برای ساعت‌های اورجینال بر اساس نرخ‌های مرجع بین‌المللی و رندسازی تمیز محاسبه می‌گردند.'],
            ['۲. سفارش‌های آنلاین تا سقف ۱۰۰ میلیون تومان', 'با توجه به سقف تراکنش درگاه‌های بانکی (شاپرک/زرین‌پال)، ساعت‌های تا ۱۰۰٬۰۰۰٬۰۰۰ تومان به‌صورت آنلاین پرداخت می‌شوند. سفارش تنها پس از تایید نهایی تراکنش توسط درگاه پرداخت، قطعی و ثبت می‌گردد.'],
            ['۳. سفارش‌های استعلامی بالای ۱۰۰ میلیون تومان و کانسیرژ', 'برای ساعت‌های اورجینال ارزشمند بالای ۱۰۰ میلیون تومان و همچنین سفارش‌های اختصاصی، ثبت نهایی پس از استعلام موجودی روز، تایید اصالت مدارک و هماهنگی روش پرداخت مطمئن با مشاور اختصاصی آری‌واچ انجام می‌شود.'],
            ['۴. ارسال بیمه‌شده و تحویل امن', 'زمان تحویل دقیق در تهران (پیک امن) و سراسر کشور (پست ویژه بیمه‌شده با پوشش کامل ارزش کالا) بلافاصله پس از تایید سفارش هماهنگ می‌شود.'],
            ['۵. مهلت بررسی ۷ روزه ساعت‌های اورجینال', 'ساعت‌های اورجینال دارای ۷ روز مهلت بررسی اصالت و سلامت هستند؛ مشروط بر اینکه ساعت کاملاً استفاده‌نشده باقی بماند و برچسب‌های محافظ، لینک‌های بند، جعبه اصلی و مدارک آن دست‌نخورده باشند.'],
            ['۶. پیگیری و پشتیبانی', 'با ورود از طریق شماره موبایل می‌توانید وضعیت سفارش‌های خود را در بخش «سفارش‌های من» ببینید. برای هرگونه پرسش یا درخواست بررسی، از صفحه سرویس اختصاصی (کانسیرژ) پیام ارسال کنید.'],
          ]
        : [
            ['1. Category Transparency & Pricing', 'Every product clearly states its tier—Original, High Copy, or Custom Order. All prices are shown in Iranian toman; original watches reflect live international reference rates converted transparently and rounded cleanly.'],
            ['2. Online Orders up to 100M Toman', 'In accordance with Iranian banking gateway (Shaparak/Zarinpal) caps, items priced at or below 100,000,000 toman are paid directly online. Orders are marked paid only after gateway verification completes.'],
            ['3. High-Value Concierge Orders Above 100M Toman', 'High-value original watches above 100M toman and custom sourcing requests are finalized directly through our private concierge after verifying live availability, papers, and secure settlement.'],
            ['4. Insured Delivery', 'Exact delivery timing via dedicated courier in Tehran or fully insured express shipping nationwide is coordinated immediately upon order confirmation.'],
            ['5. 7-Day Originality Review Period', 'Original timepieces carry a 7-day unworn review period, provided all protective seals, bracelet links, original boxes, warranty cards, and booklets remain fully intact.'],
            ['6. Tracking & Support', 'Sign in with your mobile number to monitor orders in your account. For availability, sizing, or post-purchase assistance, reach our team through the Concierge page.'],
          ]
      : fa
        ? [
            ['۱. اطلاعات حساب کاربری', 'برای ورود به حساب، شماره موبایل و کد یک‌بارمصرف پردازش می‌شود. اطلاعات نشست برای شناسایی ایمن کاربر و دسترسی به سوابق سفارش نگهداری می‌گردد.'],
            ['۲. اطلاعات سفارش، استعلام و کانسیرژ', 'نام، نشانی تحویل، شهر، کد پستی و اطلاعات تماس تنها برای پردازش سفارش، ارسال بیمه‌شده و پاسخ‌گویی به درخواست‌های کانسیرژ و خبرنامه ذخیره می‌شوند.'],
            ['۳. امنیت پرداخت', 'اطلاعات کارت بانکی مستقیماً در صفحه امن زرین‌پال وارد می‌شود. آری‌واچ هیچ‌گاه شماره کارت یا رمز بانکی شما را دریافت یا ذخیره نمی‌کند و تنها شماره پیگیری و وضعیت تراکنش ثبت می‌شود.'],
            ['۴. ذخیره‌سازی در مرورگر', 'سبد خرید، علاقه‌مندی‌ها، لیست مقایسه و نشست ورود در مرورگر ذخیره می‌شوند. خروج از حساب، نشست مرورگر را پاک کرده و دسترسی آن را روی سرور لغو می‌کند.'],
            ['۵. نگهداری داده و درخواست اصلاح یا حذف', 'اطلاعات شما در اختیار اشخاص ثالث برای تبلیغات قرار نمی‌گیرد. برای درخواست اصلاح یا حذف اطلاعات حساب، استعلام یا عضویت خبرنامه، می‌توانید از طریق فرم کانسیرژ پیام ارسال کنید.'],
          ]
        : [
            ['1. Account Information', 'Your mobile number and one-time verification code are processed strictly for sign-in. Session tokens authenticate access to your order history securely.'],
            ['2. Orders, Inquiries & Concierge Data', 'Name, shipping address, city, postal code, and contact details are stored solely to fulfill orders, coordinate insured shipping, and reply to concierge or newsletter requests.'],
            ['3. Payment Security', 'Card details are entered directly on Zarinpal’s hosted checkout. AriWatch never receives or stores your card number or PIN—only the transaction reference and payment status.'],
            ['4. Browser Storage', 'Your cart, wishlist, comparison list, and sign-in session are stored in your browser. Signing out clears local session data and revokes server access.'],
            ['5. Data Retention & Requests', 'Customer data is never sold for third-party advertising. Use the Concierge form to request updates or deletion of your account, inquiry, or newsletter records.'],
          ];

  return (
    <article className="max-w-3xl mx-auto px-4 sm:px-6 pt-20 md:pt-36 pb-16 md:pb-24">
      <p className="text-xs font-bold tracking-widest text-ariwatch-red uppercase mb-4">
        {fa ? 'مستندات و شفافیت آری‌واچ' : 'ARIWATCH POLICIES'}
      </p>
      <h1 className="text-2xl sm:text-3xl md:text-5xl font-serif mb-8 md:mb-12">
        {kind === 'terms'
          ? fa ? 'شرایط استفاده و قوانین خرید' : 'Terms of Use'
          : fa ? 'سیاست حفظ حریم خصوصی' : 'Privacy Notice'}
      </h1>
      <div className="space-y-8 border-t border-gray-100 pt-8">
        {content.map(([title, description]) => (
          <section key={title} className="border-b border-gray-100 pb-7">
            <h2 className="text-lg font-bold mb-3 text-ariwatch-black">{title}</h2>
            <p className="text-gray-600 leading-8 text-sm md:text-base">{description}</p>
          </section>
        ))}
      </div>
      <div className="mt-10 flex flex-wrap gap-3">
        <Link href={`/${lang}/concierge`} className="bg-ariwatch-black text-white px-7 py-3 text-xs font-bold">
          {fa ? 'تماس با کانسیرژ' : 'CONTACT CONCIERGE'}
        </Link>
        <Link href={`/${lang}/support`} className="border border-ariwatch-black px-7 py-3 text-xs font-bold">
          {fa ? 'راهنمای خرید' : 'BUYING GUIDE'}
        </Link>
      </div>
    </article>
  );
}
