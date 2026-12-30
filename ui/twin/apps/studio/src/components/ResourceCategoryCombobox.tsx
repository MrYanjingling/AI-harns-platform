import type { RemoteCategory } from '@/api/resource-api'
import { StandardSelect } from '@/components/StandardSelect'

export function CategoryCombobox({
  categories,
  categoryId,
  categoryName,
  onChange,
}: {
  categories: RemoteCategory[]
  categoryId: string
  categoryName: string
  onChange: (next: { categoryId: string; categoryName: string }) => void
}) {
  return (
    <StandardSelect
      value={categoryId}
      inputText={categoryName}
      options={categories.map((c) => ({ value: c.id, label: c.name }))}
      onChange={(nextId, nextName) => onChange({ categoryId: nextId, categoryName: nextName })}
      placeholder="搜索或直接输入新分类名称…"
      ariaLabel="所属分类"
      emptyText="暂无分类，可直接输入名称自动创建"
      searchable
      allowCreate
      createPrefix="新建分类"
    />
  )
}
