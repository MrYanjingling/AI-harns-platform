import { MediaFilePickerField } from '@/components/FileLibraryPickerModal'

export function AudioPickerField({
  label,
  value,
  onChange,
}: {
  label: string
  value: string
  locale?: string
  onChange: (next: string) => void
}) {
  return (
    <MediaFilePickerField
      label={label}
      value={value}
      allowedTypes={['audio']}
      placeholder="输入音频地址，或点击右侧从文件库选择"
      onChange={onChange}
    />
  )
}
