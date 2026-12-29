import { StoreNotice } from "../../../components/layout/StoreNotice";
import { pageMetadata } from "../../../services/seo";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: requestedLang } = await params;
  const lang = requestedLang === "en" ? "en" : "fa";
  return pageMetadata(
    lang,
    "/terms",
    lang === "fa" ? "شرایط استفاده و قوانین خرید | آری‌واچ" : "Terms of Use | Ariwatch",
    lang === "fa"
      ? "شرایط خرید آنلاین تا ۱۰۰ میلیون تومان، سفارش استعلامی کانسیرژ، ارسال بیمه‌شده و مهلت بررسی ۷ روزه در آری‌واچ."
      : "Terms covering category transparency, online checkout limits, concierge sourcing, insured delivery, and 7-day review.",
  );
}

export default async function TermsPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: requestedLang } = await params;
  const lang = requestedLang === "en" ? "en" : "fa";
  return <StoreNotice lang={lang} kind="terms" />;
}
