import { showErrorToast } from '@/components/ToastHost'

import { ApiError, uploadRemoteFile, type UploadCategory } from './resource-api'

export type { UploadCategory }

/** Uploads a file to the backend and returns its backend-provided access URL. */
export async function uploadToBackend(
  file: File | undefined,
  category: UploadCategory,
): Promise<string | null> {
  if (!file) return null
  try {
    const info = await uploadRemoteFile(file, category)
    if (!info?.url) {
      throw new ApiError(500, 50000, '上传响应缺少访问路径')
    }
    return info.url
  } catch (error) {
    showErrorToast(error, '上传失败')
    return null
  }
}
