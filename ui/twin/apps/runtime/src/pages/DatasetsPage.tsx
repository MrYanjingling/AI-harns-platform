import { DatasetManager } from '@/components/DatasetManager'
import type { DatasourceType } from '@/api/datasource-api'

export function DatasetsPage({
  initialDatasourceId = '',
  initialCreateDatasource = null,
  onInitialCreateConsumed,
}: {
  initialDatasourceId?: string
  initialCreateDatasource?: { id: string; type: DatasourceType } | null
  onInitialCreateConsumed?: () => void
}) {
  return (
    <DatasetManager
      initialDatasourceId={initialDatasourceId}
      initialCreateDatasource={initialCreateDatasource}
      onInitialCreateConsumed={onInitialCreateConsumed}
    />
  )
}
