import { StoreNotice } from "../../../components/layout/StoreNotice";
import { pageMetadata } from "../../../services/seo";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: requestedLang } = await params;
  const lang = requestedLang === "en" ? "en" : "fa";
  return pageMetadata(
    lang,
    "/privacy",
    lang === "fa" ? "سیاست حفظ حریم خصوصی | آری‌واچ" : "Privacy Notice | Ariwatch",
    lang === "fa"
      ? "نحوه پردازش و نگهداری امن اطلاعات حساب کاربری، سفارش‌ها، درخواست‌های کانسیرژ و پرداخت‌ها در آری‌واچ."
      : "How AriWatch handles account sign-in data, order records, concierge inquiries, and secure Zarinpal payments.",
  );
}

export default async function PrivacyPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: requestedLang } = await params;
  const lang = requestedLang === "en" ? "en" : "fa";
  return <StoreNotice lang={lang} kind="privacy" />;
}
