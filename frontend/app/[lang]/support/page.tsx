import { getDictionary } from '../../dictionaries';
import { pageMetadata } from '../../../services/seo';
import { GuideHeroNav } from '../../../components/guide/GuideHeroNav';
import { GuideCoreSections } from '../../../components/guide/GuideCoreSections';
import { GuideCareAndFaq } from '../../../components/guide/GuideCareAndFaq';

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: requestedLang } = await params;
  const lang = requestedLang === 'en' ? 'en' : 'fa';
  return pageMetadata(
    lang,
    '/support',
    lang === 'fa' ? 'راهنمای خرید و پشتیبانی | آری‌واچ' : 'Buying Guide & Support | Ariwatch',
    lang === 'fa'
      ? 'راهنمای کامل تشخیص ساعت اورجینال از های‌کپی، جدول سایز مچ، شرایط پرداخت آنلاین و کانسیرژ، ارسال بیمه‌شده و سوالات متداول.'
      : 'Complete guide to authenticity tiers, wrist sizing, Zarinpal vs concierge ordering, insured delivery, returns, and watch care.',
  );
}

export default async function SupportPage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang: requestedLang } = await params;
  const lang = requestedLang === 'en' ? 'en' : 'fa';
  const dict = await getDictionary(lang);

  return (
    <div className="w-full min-h-screen bg-white pt-20 md:pt-32 pb-16 md:pb-24">
      <div className="max-w-[1100px] mx-auto px-4 sm:px-6 md:px-12">
        <GuideHeroNav guide={dict.guide} />
        <GuideCoreSections guide={dict.guide} />
        <GuideCareAndFaq guide={dict.guide} lang={lang} />
      </div>
    </div>
  );
}
