import {
  Box,
  ChevronDown,
  ChevronsLeft,
  ChevronsRight,
  Database,
  Cpu,
  Info,
  LayoutDashboard,
  LogOut,
  Monitor,
  MonitorPlay,
  Moon,
  Search,
  Settings,
  Sun,
  Table2,
  UserRound,
  Users,
  X,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

import type { AdminUser } from '@/api/admin-api'
import { TechBackdrop } from '@/components/TechBackdrop'
import { LOCALES, useI18n, type TranslateFn } from '@/providers/I18nProvider'
import { useTheme } from '@/providers/ThemeProvider'

export type RuntimeAdminMenu =
  | 'overview'
  | 'dashboard'
  | 'scada'
  | 'scene3d'
  | 'datasources'
  | 'datasets'
  | 'users'
  | 'about'

interface NavSearchEntry {
  menu: RuntimeAdminMenu
  groupKey?: string
  labelKey: string
  hintKey: string
}

const NAV_ENTRIES: NavSearchEntry[] = [
  { menu: 'overview', labelKey: 'nav.overview', hintKey: 'nav.overview.hint' },
  {
    menu: 'dashboard',
    groupKey: 'nav.scenes',
    labelKey: 'nav.dashboard',
    hintKey: 'nav.dashboard.hint',
  },
  {
    menu: 'scada',
    groupKey: 'nav.scenes',
    labelKey: 'nav.scada',
    hintKey: 'nav.scada.hint',
  },
  {
    menu: 'scene3d',
    groupKey: 'nav.scenes',
    labelKey: 'nav.scene3d',
    hintKey: 'nav.scene3d.hint',
  },
  {
    menu: 'datasources',
    groupKey: 'nav.dataGroup',
    labelKey: 'nav.datasources',
    hintKey: 'nav.datasources.hint',
  },
  {
    menu: 'datasets',
    groupKey: 'nav.dataGroup',
    labelKey: 'nav.datasets',
    hintKey: 'nav.datasets.hint',
  },
  {
    menu: 'users',
    groupKey: 'nav.systemGroup',
    labelKey: 'nav.users',
    hintKey: 'nav.users.hint',
  },
  {
    menu: 'about',
    groupKey: 'nav.systemGroup',
    labelKey: 'nav.about',
    hintKey: 'nav.about.hint',
  },
]

function breadcrumbForMenu(
  menu: RuntimeAdminMenu,
  t: TranslateFn,
): { parent?: string; item: string } {
  switch (menu) {
    case 'dashboard':
      return { parent: t('nav.scenes'), item: t('nav.dashboard') }
    case 'scada':
      return { parent: t('nav.scenes'), item: t('nav.scada') }
    case 'scene3d':
      return { parent: t('nav.scenes'), item: t('nav.scene3d') }
    case 'datasources':
      return { parent: t('nav.dataGroup'), item: t('nav.datasources') }
    case 'datasets':
      return { parent: t('nav.dataGroup'), item: t('nav.datasets') }
    case 'users':
      return { parent: t('nav.systemGroup'), item: t('nav.users') }
    case 'about':
      return { parent: t('nav.systemGroup'), item: t('nav.about') }
    default:
      return { item: t('nav.overview') }
  }
}

/**
 * 1:1 对齐 @harns/core PreferencesPopover：
 * 同时包含「外观（浅色/深色）」与「语言（简体中文/English）」单选面板。
 */
function PreferencesPopover() {
  const { t, locale, setLocale } = useI18n()
  const { theme, setTheme } = useTheme()
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const handlePointerDown = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={t('layout.preferences')}
        title={t('layout.preferences')}
        className="flex size-8 items-center justify-center rounded text-muted transition-colors hover:bg-surface-2 hover:text-fg"
      >
        <Settings className="size-4" />
      </button>

      {open ? (
        <div
          role="dialog"
          aria-label={t('layout.preferences')}
          className="animate-pop absolute top-full right-0 z-[60] mt-2 w-56 origin-top-right rounded border border-border bg-surface p-3 text-fg shadow-xl"
        >
          <p className="mb-2 text-xs font-medium text-faint">{t('layout.appearance')}</p>
          <div className="grid grid-cols-2 gap-1">
            <label className="flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-sm text-fg hover:bg-surface-2">
              <input
                type="radio"
                name="runtime-app-theme"
                checked={theme === 'light'}
                onChange={() => setTheme('light')}
                className="size-4 accent-primary"
              />
              <Sun className="size-3.5 text-muted" />
              {t('layout.theme.light')}
            </label>
            <label className="flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-sm text-fg hover:bg-surface-2">
              <input
                type="radio"
                name="runtime-app-theme"
                checked={theme === 'dark'}
                onChange={() => setTheme('dark')}
                className="size-4 accent-primary"
              />
              <Moon className="size-3.5 text-muted" />
              {t('layout.theme.dark')}
            </label>
          </div>

          <div className="my-3 border-t border-border" />

          <p className="mb-2 text-xs font-medium text-faint">{t('layout.language')}</p>
          <div className="grid grid-cols-2 gap-1">
            {LOCALES.map((item) => (
              <label
                key={item.value}
                className="flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-sm text-fg hover:bg-surface-2"
              >
                <input
                  type="radio"
                  name="runtime-app-language"
                  checked={locale === item.value}
                  onChange={() => setLocale(item.value)}
                  className="size-4 accent-primary"
                />
                {item.label}
              </label>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  )
}

function AccountMenu({
  userName,
  onLogout,
}: {
  userName: string
  onLogout: () => void
}) {
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const handlePointerDown = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={t('layout.account')}
        title={userName}
        className="flex size-7 items-center justify-center rounded-full bg-primary text-primary-fg transition-opacity hover:opacity-90"
      >
        <UserRound className="size-3.5" />
      </button>

      {open ? (
        <div
          role="menu"
          className="animate-pop absolute top-full right-0 z-[60] mt-2 w-[128px] origin-top-right rounded border border-border bg-surface py-1 text-fg shadow-xl"
        >
          <div className="flex items-center gap-1.5 border-b border-border px-2.5 py-2">
            <UserRound className="size-3.5 shrink-0" />
            <span className="min-w-0 truncate text-sm" title={userName}>
              {userName}
            </span>
          </div>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false)
              onLogout()
            }}
            className="flex w-full items-center gap-1.5 px-2.5 py-2 text-left text-sm text-danger transition-colors hover:bg-danger/5"
          >
            <LogOut className="size-3.5 shrink-0" />
            {t('layout.logout')}
          </button>
        </div>
      ) : null}
    </div>
  )
}

export function RuntimeAdminLayout({
  activeMenu,
  onSelectMenu,
  user,
  onLogout,
  children,
}: {
  activeMenu: RuntimeAdminMenu
  onSelectMenu: (menu: RuntimeAdminMenu) => void
  user: AdminUser | null
  onLogout: () => void
  children: ReactNode
}) {
  const { t, locale } = useI18n()

  const [sidebarCollapsed, setSidebarCollapsed] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(max-width: 1023px)').matches,
  )
  const [sidebarActualWidth, setSidebarActualWidth] = useState(171)
  const [sidebarResizing, setSidebarResizing] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchKeyword, setSearchKeyword] = useState('')

  const isSceneMenu =
    activeMenu === 'dashboard' || activeMenu === 'scada' || activeMenu === 'scene3d'
  const isDataMenu = activeMenu === 'datasources' || activeMenu === 'datasets'
  const isSystemMenu = activeMenu === 'users' || activeMenu === 'about'

  const [openGroup, setOpenGroup] = useState<'scene' | 'data' | 'system' | null>(() => {
    if (isSceneMenu) return 'scene'
    if (isDataMenu) return 'data'
    if (isSystemMenu) return 'system'
    return null
  })

  useEffect(() => {
    if (isSceneMenu) setOpenGroup('scene')
    else if (isDataMenu) setOpenGroup('data')
    else if (isSystemMenu) setOpenGroup('system')
  }, [isDataMenu, isSceneMenu, isSystemMenu])

  useEffect(() => {
    const query = window.matchMedia('(max-width: 1023px)')
    const handleChange = (event: MediaQueryListEvent) => {
      if (event.matches) setSidebarCollapsed(true)
    }
    query.addEventListener('change', handleChange)
    return () => query.removeEventListener('change', handleChange)
  }, [])

  useEffect(() => {
    if (!sidebarResizing) return
    const handlePointerMove = (event: PointerEvent) => {
      setSidebarActualWidth(Math.min(320, Math.max(171, event.clientX)))
    }
    const handlePointerUp = () => setSidebarResizing(false)
    window.addEventListener('pointermove', handlePointerMove)
    window.addEventListener('pointerup', handlePointerUp)
    return () => {
      window.removeEventListener('pointermove', handlePointerMove)
      window.removeEventListener('pointerup', handlePointerUp)
    }
  }, [sidebarResizing])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setSearchOpen((current) => !current)
      } else if (event.key === 'Escape' && searchOpen) {
        setSearchOpen(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [searchOpen])

  const breadcrumb = useMemo(() => breadcrumbForMenu(activeMenu, t), [activeMenu, t])
  const displayName = user?.nickName || user?.userName || 'admin'

  useEffect(() => {
    document.title = `${breadcrumb.item} · ${t('layout.appName')}`
  }, [breadcrumb.item, locale, t])

  const resolvedEntries = useMemo(
    () =>
      NAV_ENTRIES.map((entry) => ({
        menu: entry.menu,
        group: entry.groupKey ? t(entry.groupKey) : undefined,
        label: t(entry.labelKey),
        hint: t(entry.hintKey),
      })),
    [t],
  )

  const filteredEntries = useMemo(() => {
    const kw = searchKeyword.trim().toLowerCase()
    if (!kw) return resolvedEntries
    return resolvedEntries.filter(
      (item) =>
        item.label.toLowerCase().includes(kw) ||
        (item.group ?? '').toLowerCase().includes(kw) ||
        item.hint.toLowerCase().includes(kw),
    )
  }, [resolvedEntries, searchKeyword])

  return (
    <div
      className={`relative flex h-dvh flex-col overflow-hidden bg-bg text-fg ${
        sidebarResizing ? 'cursor-col-resize select-none' : ''
      }`}
    >
      <TechBackdrop />

      {/* 顶栏：1:1 对齐 Gateway AppShell surfaceHeader */}
      <header className="app-header relative z-30 flex shrink-0 items-center border-b border-border bg-surface text-fg">
        <div className="ml-auto flex items-center gap-1 pr-2 sm:pr-3">
          <button
            type="button"
            onClick={() => {
              setSearchKeyword('')
              setSearchOpen(true)
            }}
            aria-label={t('layout.searchMenu')}
            title={t('layout.searchMenuShortcut')}
            className="flex size-9 items-center justify-center rounded text-muted transition-colors hover:bg-surface-2 hover:text-fg"
          >
            <Search className="size-4" />
          </button>
          <PreferencesPopover />
          <AccountMenu userName={displayName} onLogout={onLogout} />
        </div>
      </header>

      {/* 主体：左侧可收起/可拖拽菜单 + 右侧面包屑与工作区 */}
      <div className="relative z-10 flex min-h-0 flex-1">
        <aside
          className="relative flex shrink-0 flex-col border-t border-r border-border bg-surface"
          style={{ width: sidebarCollapsed ? 56 : sidebarActualWidth }}
        >
          <div className="min-h-0 flex-1 overflow-y-auto">
            <nav
              className="flex h-full flex-col overflow-y-auto py-1.5"
              aria-label={t('layout.primaryNav')}
            >
              {/* 一级平铺菜单：概览 / 场景运行 */}
              <div className="space-y-1 px-2 py-0.5">
                <button
                  type="button"
                  onClick={() => onSelectMenu('overview')}
                  title={sidebarCollapsed ? t('nav.overview') : undefined}
                  aria-label={sidebarCollapsed ? t('nav.overview') : undefined}
                  className={`app-nav-item app-nav-leaf w-full text-left ${
                    sidebarCollapsed ? 'app-nav-item--icon-only' : ''
                  } ${activeMenu === 'overview' ? 'app-nav-leaf--active' : ''}`}
                >
                  <span className="flex size-4 shrink-0 items-center justify-center">
                    <LayoutDashboard className="size-4" />
                  </span>
                  {sidebarCollapsed ? null : t('nav.overview')}
                </button>

              </div>

              {/* 二级分组菜单：场景运行（数据大屏 / 工业组态 / 三维场景） */}
              <div className="space-y-1 px-2 py-0.5">
                {sidebarCollapsed ? null : (
                  <button
                    type="button"
                    onClick={() => setOpenGroup((cur) => (cur === 'scene' ? null : 'scene'))}
                    aria-expanded={openGroup === 'scene'}
                    className={`app-nav-item app-nav-group w-full text-left ${
                      isSceneMenu ? 'app-nav-group--active' : ''
                    }`}
                  >
                    <span className="flex size-4 shrink-0 items-center justify-center">
                      <MonitorPlay className="size-4" />
                    </span>
                    <span className="min-w-0 flex-1 truncate text-left">
                      {t('nav.scenes')}
                    </span>
                    <ChevronDown
                      className={`app-nav-chevron ${
                        openGroup !== 'scene' ? 'app-nav-chevron--collapsed' : ''
                      }`}
                    />
                  </button>
                )}
                {openGroup === 'scene' || sidebarCollapsed ? (
                  <div className="animate-fade-up space-y-1">
                    {(
                      [
                        { key: 'dashboard', label: 'nav.dashboard', icon: Monitor },
                        { key: 'scada', label: 'nav.scada', icon: Cpu },
                        { key: 'scene3d', label: 'nav.scene3d', icon: Box },
                      ] as const
                    ).map((item) => {
                      const Icon = item.icon
                      return (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => {
                            setOpenGroup('scene')
                            onSelectMenu(item.key)
                          }}
                          title={sidebarCollapsed ? t(item.label) : undefined}
                          aria-label={sidebarCollapsed ? t(item.label) : undefined}
                          className={`app-nav-item app-nav-leaf w-full text-left ${
                            sidebarCollapsed ? 'app-nav-item--icon-only' : 'app-nav-leaf--nested'
                          } ${activeMenu === item.key ? 'app-nav-leaf--active' : ''}`}
                        >
                          {sidebarCollapsed ? (
                            <span className="flex size-4 shrink-0 items-center justify-center">
                              <Icon className="size-4" />
                            </span>
                          ) : (
                            t(item.label)
                          )}
                        </button>
                      )
                    })}
                  </div>
                ) : null}
              </div>

              {/* 二级分组菜单：数据管理（数据源 / 数据集） */}
              <div className="space-y-1 px-2 py-0.5">
                {sidebarCollapsed ? null : (
                  <button
                    type="button"
                    onClick={() => setOpenGroup((cur) => (cur === 'data' ? null : 'data'))}
                    aria-expanded={openGroup === 'data'}
                    className={`app-nav-item app-nav-group w-full text-left ${
                      isDataMenu ? 'app-nav-group--active' : ''
                    }`}
                  >
                    <span className="flex size-4 shrink-0 items-center justify-center">
                      <Database className="size-4" />
                    </span>
                    <span className="min-w-0 flex-1 truncate text-left">
                      {t('nav.dataGroup')}
                    </span>
                    <ChevronDown
                      className={`app-nav-chevron ${
                        openGroup !== 'data' ? 'app-nav-chevron--collapsed' : ''
                      }`}
                    />
                  </button>
                )}
                {openGroup === 'data' || sidebarCollapsed ? (
                  <div className="animate-fade-up space-y-1">
                    <button
                      type="button"
                      onClick={() => {
                        setOpenGroup('data')
                        onSelectMenu('datasources')
                      }}
                      title={sidebarCollapsed ? t('nav.datasources') : undefined}
                      aria-label={sidebarCollapsed ? t('nav.datasources') : undefined}
                      className={`app-nav-item app-nav-leaf w-full text-left ${
                        sidebarCollapsed ? 'app-nav-item--icon-only' : 'app-nav-leaf--nested'
                      } ${activeMenu === 'datasources' ? 'app-nav-leaf--active' : ''}`}
                    >
                      {sidebarCollapsed ? (
                        <span className="flex size-4 shrink-0 items-center justify-center">
                          <Database className="size-4" />
                        </span>
                      ) : (
                        t('nav.datasources')
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setOpenGroup('data')
                        onSelectMenu('datasets')
                      }}
                      title={sidebarCollapsed ? t('nav.datasets') : undefined}
                      aria-label={sidebarCollapsed ? t('nav.datasets') : undefined}
                      className={`app-nav-item app-nav-leaf w-full text-left ${
                        sidebarCollapsed ? 'app-nav-item--icon-only' : 'app-nav-leaf--nested'
                      } ${activeMenu === 'datasets' ? 'app-nav-leaf--active' : ''}`}
                    >
                      {sidebarCollapsed ? (
                        <span className="flex size-4 shrink-0 items-center justify-center">
                          <Table2 className="size-4" />
                        </span>
                      ) : (
                        t('nav.datasets')
                      )}
                    </button>
                  </div>
                ) : null}
              </div>

              {/* 二级分组菜单：系统管理（用户管理 / 系统关于） */}
              <div className="space-y-1 px-2 py-0.5">
                {sidebarCollapsed ? null : (
                  <button
                    type="button"
                    onClick={() => setOpenGroup((cur) => (cur === 'system' ? null : 'system'))}
                    aria-expanded={openGroup === 'system'}
                    className={`app-nav-item app-nav-group w-full text-left ${
                      isSystemMenu ? 'app-nav-group--active' : ''
                    }`}
                  >
                    <span className="flex size-4 shrink-0 items-center justify-center">
                      <Settings className="size-4" />
                    </span>
                    <span className="min-w-0 flex-1 truncate text-left">
                      {t('nav.systemGroup')}
                    </span>
                    <ChevronDown
                      className={`app-nav-chevron ${
                        openGroup !== 'system' ? 'app-nav-chevron--collapsed' : ''
                      }`}
                    />
                  </button>
                )}
                {openGroup === 'system' || sidebarCollapsed ? (
                  <div className="animate-fade-up space-y-1">
                    <button
                      type="button"
                      onClick={() => {
                        setOpenGroup('system')
                        onSelectMenu('users')
                      }}
                      title={sidebarCollapsed ? t('nav.users') : undefined}
                      aria-label={sidebarCollapsed ? t('nav.users') : undefined}
                      className={`app-nav-item app-nav-leaf w-full text-left ${
                        sidebarCollapsed ? 'app-nav-item--icon-only' : 'app-nav-leaf--nested'
                      } ${activeMenu === 'users' ? 'app-nav-leaf--active' : ''}`}
                    >
                      {sidebarCollapsed ? (
                        <span className="flex size-4 shrink-0 items-center justify-center">
                          <Users className="size-4" />
                        </span>
                      ) : (
                        t('nav.users')
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setOpenGroup('system')
                        onSelectMenu('about')
                      }}
                      title={sidebarCollapsed ? t('nav.about') : undefined}
                      aria-label={sidebarCollapsed ? t('nav.about') : undefined}
                      className={`app-nav-item app-nav-leaf w-full text-left ${
                        sidebarCollapsed ? 'app-nav-item--icon-only' : 'app-nav-leaf--nested'
                      } ${activeMenu === 'about' ? 'app-nav-leaf--active' : ''}`}
                    >
                      {sidebarCollapsed ? (
                        <span className="flex size-4 shrink-0 items-center justify-center">
                          <Info className="size-4" />
                        </span>
                      ) : (
                        t('nav.about')
                      )}
                    </button>
                  </div>
                ) : null}
              </div>
            </nav>
          </div>

          {/* 侧边栏宽度拖拽条 */}
          {!sidebarCollapsed ? (
            <div
              role="separator"
              aria-label={t('layout.resizeSidebar')}
              aria-orientation="vertical"
              aria-valuemin={171}
              aria-valuemax={320}
              aria-valuenow={Math.round(sidebarActualWidth)}
              tabIndex={0}
              onPointerDown={(event) => {
                event.preventDefault()
                setSidebarResizing(true)
              }}
              onKeyDown={(event) => {
                if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
                event.preventDefault()
                const delta = event.key === 'ArrowLeft' ? -8 : 8
                setSidebarActualWidth((width) => Math.min(320, Math.max(171, width + delta)))
              }}
              className="group absolute inset-y-0 -right-1 z-20 w-2 cursor-col-resize touch-none"
            >
              <span className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-transparent transition-colors group-hover:bg-primary/60 group-focus-visible:bg-primary group-active:bg-primary" />
            </div>
          ) : null}

          {/* 侧边栏底部折叠开关 + 版本号 */}
          <div
            className={`flex shrink-0 items-center border-t border-border py-2 ${
              sidebarCollapsed ? 'justify-center px-1' : 'gap-2 px-2'
            }`}
          >
            <button
              type="button"
              onClick={() => setSidebarCollapsed((v) => !v)}
              aria-label={
                sidebarCollapsed ? t('layout.expandSidebar') : t('layout.collapseSidebar')
              }
              title={sidebarCollapsed ? t('layout.expandSidebar') : t('layout.collapseSidebar')}
              className="flex size-8 items-center justify-center rounded text-muted transition-colors hover:bg-surface-2 hover:text-fg"
            >
              {sidebarCollapsed ? (
                <ChevronsRight className="size-4" />
              ) : (
                <ChevronsLeft className="size-4" />
              )}
            </button>
          </div>
        </aside>

        {/* 右侧：面包屑顶栏 + 工作区 + 版权底栏 */}
        <main className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <div className="app-breadcrumb-bar flex shrink-0 items-center justify-between gap-3 border-b border-border bg-surface-3 px-4 sm:px-6">
            <nav
              aria-label={t('layout.breadcrumb')}
              className="flex min-w-0 items-center gap-2 text-sm"
            >
              {breadcrumb.parent ? (
                <>
                  <span className="shrink-0 text-muted">{breadcrumb.parent}</span>
                  <span className="shrink-0 text-faint">/</span>
                </>
              ) : null}
              <span className="truncate font-medium text-fg">{breadcrumb.item}</span>
            </nav>
          </div>

          <div className={`min-h-0 flex-1 bg-surface-3 ${isDataMenu ? 'overflow-hidden' : 'overflow-auto'}`}>
            <div
              key={activeMenu}
              className={
                activeMenu === 'overview'
                  ? 'animate-fade-up min-h-full px-4 pt-4 sm:px-6 sm:pt-6'
                  : isDataMenu
                    ? 'animate-fade-up flex h-full flex-col'
                    : 'animate-fade-up flex min-h-full flex-col px-4 pt-4 sm:px-6 sm:pt-6'
              }
            >
              {children}
            </div>
          </div>

          <div className="app-content-footer flex shrink-0 items-center justify-center bg-surface-3 px-4 sm:px-6">
            <span>{t('common.copyright')}</span>
          </div>
        </main>
      </div>

      {/* 快捷菜单搜索弹框 (⌘K / Ctrl+K) */}
      {searchOpen ? createPortal(
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/45 p-4 pt-[14vh] backdrop-blur-xs dark:bg-slate-950/75"
          onClick={() => setSearchOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-pop w-full max-w-md overflow-hidden rounded-lg border border-border bg-surface text-fg shadow-2xl"
          >
            <div className="flex items-center gap-2 border-b border-border px-3.5 py-2.5">
              <Search className="size-4 shrink-0 text-muted" />
              <input
                type="text"
                autoFocus
                value={searchKeyword}
                onChange={(e) => setSearchKeyword(e.target.value)}
                placeholder={t('layout.searchPlaceholder')}
                className="h-7 flex-1 bg-transparent text-sm text-fg outline-none placeholder:text-faint"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label={t('common.close')}
                title={t('common.close')}
                className="rounded p-1 text-muted hover:bg-surface-2 hover:text-fg"
              >
                <X className="size-4" />
              </button>
            </div>
            <div className="max-h-72 overflow-y-auto p-1.5">
              {filteredEntries.length === 0 ? (
                <div className="py-8 text-center text-sm text-muted">{t('common.empty')}</div>
              ) : (
                filteredEntries.map((entry) => (
                  <button
                    key={entry.menu}
                    type="button"
                    onClick={() => {
                      onSelectMenu(entry.menu)
                      setSearchOpen(false)
                    }}
                    className={`flex w-full flex-col gap-0.5 rounded px-3 py-2 text-left transition-colors ${
                      activeMenu === entry.menu
                        ? 'bg-primary-soft text-primary'
                        : 'text-fg hover:bg-surface-2'
                    }`}
                  >
                    <span className="text-sm font-medium">
                      {entry.group ? `${entry.group} / ` : ''}
                      {entry.label}
                    </span>
                    <span className="text-xs text-muted">{entry.hint}</span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>,
        document.body,
      ) : null}
    </div>
  )
}
