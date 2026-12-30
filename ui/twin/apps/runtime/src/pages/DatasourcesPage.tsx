import { DatasourceManager } from '@/components/DatasourceManager'
import type { DatasourceType } from '@/api/datasource-api'

export function DatasourcesPage({
  onOpenDatasets,
  onCreateDataset,
}: {
  onOpenDatasets: (datasourceId: string) => void
  onCreateDataset?: (datasourceId: string, datasourceType: DatasourceType) => void
}) {
  return (
    <DatasourceManager
      onOpenDatasets={onOpenDatasets}
      onCreateDataset={onCreateDataset}
    />
  )
}
