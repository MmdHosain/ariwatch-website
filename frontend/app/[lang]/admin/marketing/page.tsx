import { MarketingDashboard } from '../../../../components/admin/marketing/MarketingDashboard';

export default async function Page({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  return <MarketingDashboard lang={lang === 'en' ? 'en' : 'fa'} />;
}
