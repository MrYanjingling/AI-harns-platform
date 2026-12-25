import type { SceneDocument } from '@twin-studio/schema'

export type AssetDesignOrigin = 'platform' | 'designer'

export interface AssetDesignSession {
  editingAssetId: string
  savedMainDocument: SceneDocument
  origin: AssetDesignOrigin
  designDocument?: SceneDocument
}

const ASSET_DESIGN_SESSION_KEY = 'twin-studio:asset-design-session:v1'

export function loadAssetDesignSession(): AssetDesignSession | null {
  try {
    const raw = window.sessionStorage.getItem(ASSET_DESIGN_SESSION_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<AssetDesignSession> | null
    if (!parsed || typeof parsed.editingAssetId !== 'string' || !parsed.editingAssetId) return null
    if (!parsed.savedMainDocument || typeof parsed.savedMainDocument !== 'object') return null
    const designDocument =
      parsed.designDocument && typeof parsed.designDocument === 'object' ? parsed.designDocument : undefined
    return {
      editingAssetId: parsed.editingAssetId,
      savedMainDocument: parsed.savedMainDocument as SceneDocument,
      origin: parsed.origin === 'designer' ? 'designer' : 'platform',
      designDocument: designDocument as SceneDocument | undefined,
    }
  } catch {
    return null
  }
}

export function saveAssetDesignSession(session: AssetDesignSession): void {
  try {
    window.sessionStorage.setItem(ASSET_DESIGN_SESSION_KEY, JSON.stringify(session))
  } catch {
    try {
      window.sessionStorage.setItem(
        ASSET_DESIGN_SESSION_KEY,
        JSON.stringify({ ...session, designDocument: undefined }),
      )
    } catch {
      // ignore storage quota errors
    }
  }
}

export function updateAssetDesignSessionDocument(document: SceneDocument): void {
  const existing = loadAssetDesignSession()
  if (!existing) return
  saveAssetDesignSession({ ...existing, designDocument: document })
}

export function updateAssetDesignSessionAssetId(editingAssetId: string): void {
  const existing = loadAssetDesignSession()
  if (!existing) return
  saveAssetDesignSession({ ...existing, editingAssetId })
}

export function clearAssetDesignSession(): void {
  try {
    window.sessionStorage.removeItem(ASSET_DESIGN_SESSION_KEY)
  } catch {
    // ignore storage errors
  }
}
