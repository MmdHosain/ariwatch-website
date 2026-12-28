import { DemandDashboard } from '../../../../components/admin/demand/DemandDashboard';

export default async function Page({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  return <DemandDashboard lang={lang === 'en' ? 'en' : 'fa'} />;
}
