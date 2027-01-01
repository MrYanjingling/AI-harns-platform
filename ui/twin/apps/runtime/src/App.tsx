import { useCallback, useEffect, useState } from 'react'

import type { DatasourceType } from '@/api/datasource-api'
import {
  ADMIN_AUTH_EXPIRED_EVENT,
  getAdminToken,
  getLicense,
  getStoredAdminUser,
  getSystemInfo,
  logoutAdmin,
  type AdminUser,
  type LicenseStatus,
  type SystemInfo,
} from '@/api/admin-api'
import { ToastHost, toast } from '@/components/Toast'
import { useI18n } from '@/providers/I18nProvider'
import { DatasetsPage } from '@/pages/DatasetsPage'
import { DatasourcesPage } from '@/pages/DatasourcesPage'
import { LicenseExpiryGuard } from '@/pages/LicenseExpiryGuard'
import { AboutPage } from '@/pages/AboutPage'
import { LoginPage } from '@/pages/LoginPage'
import { RuntimeAdminLayout, type RuntimeAdminMenu } from '@/pages/RuntimeAdminLayout'
import { RuntimeOverviewPage } from '@/pages/RuntimeOverviewPage'
import { RuntimeViewerPage } from '@/pages/RuntimeViewerPage'
import { SceneManagePage } from '@/pages/SceneManagePage'
import { UsersPage } from '@/pages/UsersPage'

function matchRuntimePublishCode(pathname: string): string | null {
  const match = /^\/runtime\/([^/?#]+)\/?$/.exec(pathname)
  return match && match[1] ? decodeURIComponent(match[1]) : null
}

function stripLegacyAdminPrefix(pathname: string): string {
  if (pathname === '/admin' || pathname === '/admin/') return '/'
  if (pathname.startsWith('/admin/')) return pathname.slice('/admin'.length) || '/'
  return pathname
}

function menuFromPathname(pathname: string): RuntimeAdminMenu {
  if (pathname.startsWith('/scenes/scada')) return 'scada'
  if (pathname.startsWith('/scenes/scene3d')) return 'scene3d'
  if (pathname.startsWith('/scenes')) return 'dashboard'
  if (pathname.startsWith('/datasources')) return 'datasources'
  if (pathname.startsWith('/datasets')) return 'datasets'
  if (pathname.startsWith('/users')) return 'users'
  if (pathname.startsWith('/about') || pathname.startsWith('/license')) return 'about'
  return 'overview'
}

function pathForMenu(menu: RuntimeAdminMenu): string {
  switch (menu) {
    case 'dashboard':
      return '/scenes/dashboard'
    case 'scada':
      return '/scenes/scada'
    case 'scene3d':
      return '/scenes/scene3d'
    case 'datasources':
      return '/datasources'
    case 'datasets':
      return '/datasets'
    case 'users':
      return '/users'
    case 'about':
      return '/about'
    default:
      return '/'
  }
}

export function App() {
  const { t } = useI18n()
  const [pathname, setPathname] = useState<string>(() => stripLegacyAdminPrefix(window.location.pathname))
  const [signedIn, setSignedIn] = useState<boolean>(() => Boolean(getAdminToken()))
  const [adminUser, setAdminUser] = useState<AdminUser | null>(() => getStoredAdminUser())
  const [publicUrl, setPublicUrl] = useState<string>('')
  const [systemInfo, setSystemInfo] = useState<SystemInfo | null>(null)
  const [systemLoading, setSystemLoading] = useState(false)
  const [systemError, setSystemError] = useState('')
  const [license, setLicense] = useState<LicenseStatus | null>(null)
  const [licenseLoading, setLicenseLoading] = useState(false)
  const [licenseError, setLicenseError] = useState('')
  const [datasetFilterDsId, setDatasetFilterDsId] = useState<string>('')
  const [createDatasetFor, setCreateDatasetFor] = useState<{ id: string; type: DatasourceType } | null>(null)

  const navigate = useCallback((to: string, replace = false) => {
    if (window.location.pathname === to) return
    if (replace) {
      window.history.replaceState(null, '', to)
    } else {
      window.history.pushState(null, '', to)
    }
    setPathname(to)
  }, [])

  useEffect(() => {
    const onPopState = () => setPathname(window.location.pathname)
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  const publishCode = matchRuntimePublishCode(pathname)

  // Visitor route `/runtime/:publishCode` is 100% isolated from admin login state.
  useEffect(() => {
    if (publishCode !== null) return
    const onExpired = () => {
      setSignedIn(false)
      setAdminUser(null)
      navigate('/login', true)
    }
    window.addEventListener(ADMIN_AUTH_EXPIRED_EVENT, onExpired)
    return () => window.removeEventListener(ADMIN_AUTH_EXPIRED_EVENT, onExpired)
  }, [navigate, publishCode])

  useEffect(() => {
    if (publishCode !== null) return
    if (!signedIn) {
      if (pathname !== '/login') {
        navigate('/login', true)
      }
      return
    }
    if (pathname === '/login') {
      navigate('/', true)
    }
  }, [navigate, pathname, publishCode, signedIn])

  useEffect(() => {
    if (publishCode !== null || !signedIn) {
      setLicense(null)
      setLicenseLoading(false)
      setLicenseError('')
      setSystemInfo(null)
      setSystemLoading(false)
      setSystemError('')
      setPublicUrl('')
      return
    }
    let active = true
    setLicenseLoading(true)
    setLicenseError('')
    void getLicense()
      .then((res) => {
        if (active) setLicense(res)
      })
      .catch(() => {
        if (active) setLicenseError('license.toast.loadFailed')
      })
      .finally(() => {
        if (active) setLicenseLoading(false)
      })
    setSystemLoading(true)
    setSystemError('')
    void getSystemInfo()
      .then((info) => {
        if (!active) return
        setSystemInfo(info)
        setPublicUrl(info.publicUrl || '')
      })
      .catch(() => {
        if (active) setSystemError('about.toast.systemLoadFailed')
      })
      .finally(() => {
        if (active) setSystemLoading(false)
      })
    return () => {
      active = false
    }
  }, [publishCode, signedIn])

  const reloadSystemInfo = useCallback(async () => {
    setSystemLoading(true)
    setSystemError('')
    try {
      const info = await getSystemInfo()
      setSystemInfo(info)
      setPublicUrl(info.publicUrl || '')
    } catch {
      setSystemError('about.toast.systemLoadFailed')
    } finally {
      setSystemLoading(false)
    }
  }, [])

  const reloadLicense = useCallback(async () => {
    setLicenseLoading(true)
    setLicenseError('')
    try {
      setLicense(await getLicense())
    } catch {
      setLicenseError('license.toast.loadFailed')
    } finally {
      setLicenseLoading(false)
    }
  }, [])

  if (publishCode !== null) {
    return <RuntimeViewerPage publishCode={publishCode} />
  }

  if (!signedIn) {
    return (
      <>
        <ToastHost />
        <LoginPage
          onLoginSuccess={(user) => {
            setSignedIn(true)
            setAdminUser(user)
            navigate('/', true)
          }}
        />
      </>
    )
  }

  const activeMenu = menuFromPathname(pathname)

  return (
    <>
      <ToastHost />
      <RuntimeAdminLayout
        activeMenu={activeMenu}
        onSelectMenu={(menu) => {
          if (menu !== 'datasets') {
            setDatasetFilterDsId('')
            setCreateDatasetFor(null)
          }
          navigate(pathForMenu(menu))
        }}
        user={adminUser}
        onLogout={() => {
          void logoutAdmin().then(() => {
            setSignedIn(false)
            setAdminUser(null)
            navigate('/login', true)
            toast.info(t('layout.loggedOut'))
          })
        }}
      >
        <LicenseExpiryGuard license={license} />
        {activeMenu === 'overview' ? (
          <RuntimeOverviewPage
            license={license}
            onOpenScenes={() => navigate('/scenes/dashboard')}
          />
        ) : activeMenu === 'datasources' ? (
          <DatasourcesPage
            onOpenDatasets={(dsId) => {
              setCreateDatasetFor(null)
              setDatasetFilterDsId(dsId)
              navigate('/datasets')
            }}
            onCreateDataset={(dsId, dsType) => {
              setDatasetFilterDsId(dsId)
              setCreateDatasetFor({ id: dsId, type: dsType })
              navigate('/datasets')
            }}
          />
        ) : activeMenu === 'datasets' ? (
          <DatasetsPage
            initialDatasourceId={datasetFilterDsId}
            initialCreateDatasource={createDatasetFor}
            onInitialCreateConsumed={() => setCreateDatasetFor(null)}
          />
        ) : activeMenu === 'users' ? (
          <UsersPage />
        ) : activeMenu === 'about' ? (
          <AboutPage
            license={license}
            licenseLoading={licenseLoading}
            licenseError={licenseError ? t(licenseError) : ''}
            onReloadLicense={() => void reloadLicense()}
            onLicenseImported={setLicense}
            systemInfo={systemInfo}
            systemLoading={systemLoading}
            systemError={systemError ? t(systemError) : ''}
            onReloadSystem={() => void reloadSystemInfo()}
          />
        ) : (
          <SceneManagePage
            category={
              activeMenu === 'scada' ? 'scada' : activeMenu === 'scene3d' ? 'scene3d' : 'dashboard'
            }
            publicUrl={publicUrl}
            onOpenDatasources={() => navigate('/datasources')}
          />
        )}
      </RuntimeAdminLayout>
    </>
  )
}
