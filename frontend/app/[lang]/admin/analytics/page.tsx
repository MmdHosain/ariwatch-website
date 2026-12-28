import { AnalyticsDashboard } from '../../../../components/admin/analytics/AnalyticsDashboard';

export default async function Page({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  return <AnalyticsDashboard lang={lang === 'en' ? 'en' : 'fa'} />;
}
