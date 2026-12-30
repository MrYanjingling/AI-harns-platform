import { useCallback, useEffect, useState } from 'react'

import type { DatasourceType } from '@/api/datasource-api'
import {
  ADMIN_AUTH_EXPIRED_EVENT,
  fetchCurrentAdmin,
  getAdminToken,
  getStoredAdminUser,
  getSystemInfo,
  logoutAdmin,
  type AdminUser,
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
  const [storageDriver, setStorageDriver] = useState<string>('')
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
    let active = true
    void Promise.all([fetchCurrentAdmin(), getSystemInfo()])
      .then(([user, info]) => {
        if (!active) return
        setAdminUser(user)
        setPublicUrl(info.publicUrl || '')
        setStorageDriver(info.storageDriver || '')
      })
      .catch(() => {
        // 401 handled by ADMIN_AUTH_EXPIRED_EVENT
      })
    return () => {
      active = false
    }
  }, [navigate, pathname, publishCode, signedIn])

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
        <LicenseExpiryGuard />
        {activeMenu === 'overview' ? (
          <RuntimeOverviewPage
            publicUrl={publicUrl}
            storageDriver={storageDriver}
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
          <AboutPage />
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
