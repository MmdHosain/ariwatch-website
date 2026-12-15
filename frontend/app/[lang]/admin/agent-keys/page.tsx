import { AdminAgentKeys } from '../../../../components/admin/AdminAgentKeys';

export default async function AgentKeysPage({ params }: { params: Promise<{ lang: string }> }) {
  return <AdminAgentKeys lang={(await params).lang} />;
}
