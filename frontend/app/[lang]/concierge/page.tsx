import Link from "next/link";
import { getDictionary } from "../../dictionaries";
import { pageMetadata } from "../../../services/seo";
import { ConciergeForm } from "../../../components/concierge/ConciergeForm";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: requestedLang } = await params;
  const lang = requestedLang === "en" ? "en" : "fa";
  return pageMetadata(
    lang,
    "/concierge",
    lang === "fa" ? "سرویس اختصاصی و کانسیرژ | آری‌واچ" : "Bespoke Concierge | Ariwatch",
    lang === "fa"
      ? "استعلام موجودی ساعت‌های اورجینال لوکس، درخواست ویدیوی واقعی و ثبت سفارش اختصاصی مدل‌های خاص در آری‌واچ."
      : "Request live availability, video walkthroughs, or bespoke sourcing for authentic luxury timepieces at AriWatch.",
  );
}

export default async function ConciergePage({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string }>;
  searchParams: Promise<{ model?: string | string[] }>;
}) {
  const { lang: requestedLang } = await params;
  const rawModel = (await searchParams)?.model;
  const initialModel = typeof rawModel === "string" ? rawModel.slice(0, 200) : "";
  const lang = requestedLang === "en" ? "en" : "fa";
  const dict = await getDictionary(lang);
  const isFa = lang === "fa";

  const steps = isFa
    ? [
        ["۰۱", "ثبت مدل یا رفرنس", "نام ساعت، شماره رفرنس یا نیاز خود را در فرم ثبت کنید."],
        ["۰۲", "استعلام اصالت و قیمت روز", "متخصص ما موجودی، مدارک، ویدیوی واقعی و قیمت نهایی را بررسی می‌کند."],
        ["۰۳", "هماهنگی پرداخت و تحویل بیمه‌شده", "پس از تایید شما، زمان تحویل امن در تهران یا سراسر ایران تنظیم می‌شود."],
      ]
    : [
        ["01", "Share Your Reference", "Submit the watch name, reference number, or sourcing criteria."],
        ["02", "Verify Availability & Papers", "A specialist confirms live stock, documentation, video, and final pricing."],
        ["03", "Secure Insured Handover", "Once approved, we arrange secure settlement and insured delivery."],
      ];

  return (
    <div className="w-full min-h-screen bg-ariwatch-cream pt-20 md:pt-32 pb-16 md:pb-24">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 md:px-12 flex flex-col lg:flex-row gap-10 lg:gap-16">
        <div className="w-full lg:w-1/3 pt-2 md:pt-8">
          <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-serif text-ariwatch-black uppercase tracking-widest mb-5 md:mb-6">
            {dict.concierge.title}
          </h1>
          <p className="text-ariwatch-gray text-sm md:text-base leading-relaxed mb-8">
            {dict.concierge.subtitle}
          </p>

          <div className="border-y border-gray-200 py-6 mb-8 space-y-4">
            <h2 className="text-[11px] font-bold tracking-widest text-ariwatch-black uppercase">
              {isFa ? "روند کار سرویس اختصاصی" : "HOW CONCIERGE WORKS"}
            </h2>
            {steps.map(([num, title, desc]) => (
              <div key={num} className="flex gap-3 text-sm">
                <span className="text-xs font-bold text-ariwatch-red shrink-0 pt-0.5">{num}</span>
                <div>
                  <p className="font-bold text-ariwatch-black text-xs mb-1">{title}</p>
                  <p className="text-xs text-gray-600 leading-6">{desc}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-col gap-5 text-sm">
            <div className="flex flex-col gap-1.5">
              <span className="text-[10px] font-bold tracking-widest text-ariwatch-red uppercase">WhatsApp</span>
              <span className="font-medium text-ariwatch-black tracking-wider" dir="ltr">+971 50 123 4567</span>
            </div>
            <div className="flex flex-col gap-1.5">
              <span className="text-[10px] font-bold tracking-widest text-ariwatch-red uppercase">Email</span>
              <span className="font-medium text-ariwatch-black tracking-wider" dir="ltr">concierge@ariwatch.com</span>
            </div>
            <Link href={`/${lang}/support`} className="text-xs font-bold underline text-ariwatch-black w-fit pt-1">
              {isFa ? "مطالعه راهنمای خرید و شرایط تحویل" : "View buying guide & delivery terms"}
            </Link>
          </div>
        </div>

        <div className="w-full lg:w-2/3 bg-white p-5 sm:p-8 md:p-16 border border-gray-100 shadow-sm">
          <ConciergeForm lang={lang} dict={dict} isFa={isFa} initialModel={initialModel} />
        </div>
      </div>
    </div>
  );
}
