import ResourceManager from '../../components/ResourceManager';
// Konfigurasi dasar + konfigurasi fitur baru Rilis 5.0 digabung di sini:
// resourceConfigs.tsx (modul lama) dan resourceConfigs.new.tsx (ulasan,
// komentar, barang hilang, alumni, ekskul, BK). EXTRA menang atas BASE
// bila kuncinya sama.
import { RESOURCE_CONFIGS as BASE } from '../../admin/resourceConfigs';
import { RESOURCE_CONFIGS as EXTRA } from '../../admin/resourceConfigs.new';
import { Card, EmptyState } from '../../components/ui';

const CONFIGS = { ...BASE, ...EXTRA };

export default function ResourcePage({ resource }: { resource: string }) {
  const config = CONFIGS[resource];
  if (!config) {
    return (
      <Card className="p-8">
        <EmptyState icon="alert" title="Resource tidak dikenal" description="Modul ini belum dikonfigurasi pada Admin Control Center." />
      </Card>
    );
  }
  return <ResourceManager key={resource} config={config} />;
}
