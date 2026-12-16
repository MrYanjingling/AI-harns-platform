const DB_NAME = 'twin-studio-blobs'
const STORE_NAME = 'files'
const DB_VERSION = 1

const liveUrlCache = new Map<string, string>()

function openBlobDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = window.indexedDB.open(DB_NAME, DB_VERSION)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME)
      }
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error ?? new Error('无法打开 IndexedDB'))
  })
}

/** 将本地上传的模型/图片二进制持久化至浏览器 IndexedDB，并返回可立即使用的 Blob URL */
export async function saveBlobFile(blobKey: string, file: Blob): Promise<string> {
  const url = URL.createObjectURL(file)
  liveUrlCache.set(blobKey, url)
  try {
    const db = await openBlobDb()
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite')
      tx.objectStore(STORE_NAME).put(file, blobKey)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error ?? new Error('IndexedDB 写入失败'))
    })
    db.close()
  } catch {
    // 隐私模式或无 IndexedDB 时仍可使用当前会话内的 ObjectURL
  }
  return url
}

/** 刷新页面后按 blobKey 从 IndexedDB 恢复可用的 ObjectURL */
export async function resolveBlobUrl(blobKey: string): Promise<string | null> {
  const cached = liveUrlCache.get(blobKey)
  if (cached) return cached
  try {
    const db = await openBlobDb()
    const blob = await new Promise<Blob | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly')
      const req = tx.objectStore(STORE_NAME).get(blobKey)
      req.onsuccess = () => resolve(req.result as Blob | undefined)
      req.onerror = () => reject(req.error ?? new Error('IndexedDB 读取失败'))
    })
    db.close()
    if (!blob) return null
    const url = URL.createObjectURL(blob)
    liveUrlCache.set(blobKey, url)
    return url
  } catch {
    return null
  }
}

export async function deleteBlobFile(blobKey: string): Promise<void> {
  const cached = liveUrlCache.get(blobKey)
  if (cached) {
    URL.revokeObjectURL(cached)
    liveUrlCache.delete(blobKey)
  }
  try {
    const db = await openBlobDb()
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite')
      tx.objectStore(STORE_NAME).delete(blobKey)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error ?? new Error('IndexedDB 删除失败'))
    })
    db.close()
  } catch {
    // 忽略删除异常
  }
}
