import {
  Box,
  Boxes,
  ChevronDown,
  ChevronsLeft,
  ChevronsRight,
  Cpu,
  Database,
  Layers,
  LayoutGrid,
  Library,
  LogOut,
  Monitor,
  FileText,
  Image as ImageIcon,
  Moon,
  Settings,
  Shapes,
  Send,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Table2,
  UserRound,
  Users,
} from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'

import { LOCALES, useI18n } from '@/providers/I18nProvider'
import { useTheme } from '@/providers/ThemeProvider'
import { useResourceStore } from '@/store/resource-store'

import { RESOURCE_LIBRARY_META, type ResourceLibraryKind } from '@twin-studio/schema'

const RESOURCE_LIBRARY_ICONS: Record<ResourceLibraryKind, typeof Box> = {
  symbol: Shapes,
  panel: LayoutGrid,
  model: Box,
  'composite-model': Boxes,
  special: Sparkles,
  component: Layers,
  image: ImageIcon,
  file: FileText,
  plugin: Layers,
  theme: Sparkles,
}

export type PlatformMenuKey =
  | 'dashboard'
  | 'scada'
  | 'scene3d'
  | 'resources'
  | 'datasources'
  | 'datasets'
  | 'ai'
  | 'users'
  | 'publishNodes'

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
        aria-label={t('shell.settings')}
        title={t('shell.settings')}
        className="flex size-8 items-center justify-center rounded text-header-muted transition-colors hover:bg-header-hover hover:text-header-fg"
      >
        <Settings className="size-4" />
      </button>

      {open ? (
        <div
          role="dialog"
          aria-label={t('shell.settings')}
          className="absolute top-full right-0 z-50 mt-2 w-56 origin-top-right rounded-lg border border-border bg-surface p-3 text-fg shadow-xl"
        >
          <p className="mb-2 text-xs font-medium text-faint">{t('shell.appearance')}</p>
          <div className="grid grid-cols-2 gap-1">
            <label className="flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-xs text-fg hover:bg-surface-2">
              <input
                type="radio"
                name="harns-twin-theme"
                checked={theme === 'light'}
                onChange={() => setTheme('light')}
                className="size-3.5 accent-primary"
              />
              <Sun className="size-3.5 text-muted" />
              {t('shell.theme.light')}
            </label>
            <label className="flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-xs text-fg hover:bg-surface-2">
              <input
                type="radio"
                name="harns-twin-theme"
                checked={theme === 'dark'}
                onChange={() => setTheme('dark')}
                className="size-3.5 accent-primary"
              />
              <Moon className="size-3.5 text-muted" />
              {t('shell.theme.dark')}
            </label>
          </div>

          <div className="my-3 border-t border-border" />

          <p className="mb-2 text-xs font-medium text-faint">{t('shell.language')}</p>
          <div className="grid grid-cols-2 gap-1">
            {LOCALES.map((item) => (
              <label
                key={item.value}
                className="flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-xs text-fg hover:bg-surface-2"
              >
                <input
                  type="radio"
                  name="harns-twin-language"
                  checked={locale === item.value}
                  onChange={() => setLocale(item.value)}
                  className="size-3.5 accent-primary"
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
  userName?: string
  onLogout: () => void
}) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const displayName = userName || 'admin'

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
        aria-label="账号菜单"
        title={displayName}
        className="flex size-7 items-center justify-center rounded-full bg-primary text-primary-fg transition-opacity hover:opacity-90"
      >
        <UserRound className="size-3.5" />
      </button>

      {open ? (
        <div
          role="menu"
          className="absolute top-full right-0 z-[60] mt-2 w-32 origin-top-right rounded-lg border border-border bg-surface py-1 text-fg shadow-xl"
        >
          <div className="flex items-center gap-1.5 border-b border-border px-2.5 py-2">
            <UserRound className="size-3.5 shrink-0 text-muted" />
            <span className="min-w-0 truncate text-xs font-medium" title={displayName}>
              {displayName}
            </span>
          </div>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false)
              onLogout()
            }}
            className="flex w-full items-center gap-1.5 px-2.5 py-2 text-left text-xs text-danger transition-colors hover:bg-danger/10"
          >
            <LogOut className="size-3.5 shrink-0" />
            退出登录
          </button>
        </div>
      ) : null}
    </div>
  )
}

export function PlatformShell({
  activeMenu,
  onSelectMenu,
  breadcrumbSub,
  userName,
  onLogout,
  children,
}: {
  activeMenu: PlatformMenuKey
  onSelectMenu: (key: PlatformMenuKey) => void
  breadcrumbSub?: string
  userName?: string
  onLogout?: () => void
  children: ReactNode
}) {
  const { t } = useI18n()
  const activeLibrary = useResourceStore((s) => s.activeLibrary)
  const setActiveLibrary = useResourceStore((s) => s.setActiveLibrary)
  const [collapsed, setCollapsed] = useState(false)
  const [sidebarWidth, setSidebarWidth] = useState(171)
  const [resizing, setResizing] = useState(false)
  const [openGroup, setOpenGroup] = useState<string | null>(() => {
    if (activeMenu === 'dashboard' || activeMenu === 'scada' || activeMenu === 'scene3d') return 'scene'
    if (activeMenu === 'users' || activeMenu === 'publishNodes') return 'system'
    if (activeMenu === 'datasources' || activeMenu === 'datasets') return 'data'
    if (activeMenu === 'ai') return 'ai'
    if (activeMenu === 'resources') return 'resource'
    return null
  })

  useEffect(() => {
    if (!resizing) return
    const onMove = (event: PointerEvent) => {
      setSidebarWidth(Math.min(320, Math.max(171, event.clientX)))
    }
    const onUp = () => setResizing(false)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }
  }, [resizing])

  const visibleResourceLibraries = RESOURCE_LIBRARY_META.filter((meta) => !meta.hidden)
  const isSceneMenu = activeMenu === 'dashboard' || activeMenu === 'scada' || activeMenu === 'scene3d'
  const isSystemMenu = activeMenu === 'users' || activeMenu === 'publishNodes'
  const isDataMenu = activeMenu === 'datasources' || activeMenu === 'datasets'
  const isAIMenu = activeMenu === 'ai'
  const isResourceMenu = activeMenu === 'resources'
  const sceneMenus: Array<{ key: PlatformMenuKey; label: string; icon: typeof Box }> = [
    { key: 'dashboard', label: t('nav.dashboard'), icon: Monitor },
    { key: 'scada', label: t('nav.scada'), icon: Cpu },
    { key: 'scene3d', label: t('nav.scene3d'), icon: Box },
  ]
  const currentBreadcrumbMain = isSceneMenu
    ? t('nav.sceneDesign')
    : isAIMenu
      ? t('nav.ai')
      : isSystemMenu
        ? t('nav.system')
        : isDataMenu
          ? t('nav.data')
          : isResourceMenu
            ? t('nav.resources')
            : t('nav.sceneDesign')
  const effectiveBreadcrumbSub = isSceneMenu
    ? t(activeMenu === 'dashboard' ? 'nav.dashboard' : activeMenu === 'scada' ? 'nav.scada' : 'nav.scene3d')
    : isAIMenu
      ? t('nav.aiModels')
      : isSystemMenu
        ? t(activeMenu === 'publishNodes' ? 'nav.publishNodes' : 'nav.users')
        : isDataMenu
          ? t(activeMenu === 'datasources' ? 'nav.datasources' : 'nav.datasets')
          : breadcrumbSub

  return (
    <div
      className={`flex h-dvh w-screen flex-col overflow-hidden bg-bg text-fg ${
        resizing ? 'cursor-col-resize select-none' : ''
      }`}
    >
      {/* 顶栏（参考 ai-harns-platform gateway AppShell 布局） */}
      <header className="relative z-30 flex h-14 shrink-0 items-center justify-end border-b border-border bg-header px-4 text-header-fg">
        <div className="flex items-center gap-2">
          <PreferencesPopover />
          {onLogout ? <AccountMenu userName={userName} onLogout={onLogout} /> : null}
        </div>
      </header>

      {/* 主体：左侧菜单 + 右侧数据区 */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <aside
          className="relative flex shrink-0 flex-col border-r border-border bg-surface"
          style={{ width: collapsed ? 56 : sidebarWidth }}
        >
          <nav className="flex flex-1 flex-col space-y-1 overflow-y-auto px-2 py-1.5" aria-label="主导航">
            {/* 场景设计分组：数据大屏 / 工业组态 / 三维场景 */}
            <div className="space-y-1">
              {collapsed ? null : (
                <button
                  type="button"
                  onClick={() => setOpenGroup((cur) => (cur === 'scene' ? null : 'scene'))}
                  aria-expanded={openGroup === 'scene'}
                  className={`app-nav-item app-nav-group w-full text-left ${
                    isSceneMenu ? 'app-nav-group--active' : ''
                  }`}
                >
                  <span className="flex size-4 shrink-0 items-center justify-center">
                    <LayoutGrid className="size-4" />
                  </span>
                  <span className="min-w-0 flex-1 truncate text-left">{t('nav.sceneDesign')}</span>
                  <ChevronDown
                    className={`app-nav-chevron ${
                      openGroup !== 'scene' ? 'app-nav-chevron--collapsed' : ''
                    }`}
                  />
                </button>
              )}
              {openGroup === 'scene' || collapsed ? (
                <div className="space-y-1">
                  {sceneMenus.map((item) => {
                    const Icon = item.icon
                    const active = activeMenu === item.key
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => {
                          setOpenGroup('scene')
                          onSelectMenu(item.key)
                        }}
                        title={collapsed ? item.label : undefined}
                        aria-label={collapsed ? item.label : undefined}
                        className={`app-nav-item app-nav-leaf w-full text-left ${
                          collapsed ? 'app-nav-item--icon-only' : 'app-nav-leaf--nested'
                        } ${active ? 'app-nav-leaf--active' : ''}`}
                      >
                        {collapsed ? (
                          <span className="flex size-4 shrink-0 items-center justify-center">
                            <Icon className="size-4" />
                          </span>
                        ) : (
                          <span className="min-w-0 flex-1 truncate">{item.label}</span>
                        )}
                      </button>
                    )
                  })}
                </div>
              ) : null}
            </div>

            {/* 资源管理分组：图标库/面板库等作为二级菜单 */}
            <div className="space-y-1">
              {collapsed ? null : (
                <button
                  type="button"
                  onClick={() => setOpenGroup((cur) => (cur === 'resource' ? null : 'resource'))}
                  aria-expanded={openGroup === 'resource'}
                  className={`app-nav-item app-nav-group w-full text-left ${
                    isResourceMenu ? 'app-nav-group--active' : ''
                  }`}
                >
                  <span className="flex size-4 shrink-0 items-center justify-center">
                    <Library className="size-4" />
                  </span>
                  <span className="min-w-0 flex-1 truncate text-left">{t('nav.resources')}</span>
                  <ChevronDown
                    className={`app-nav-chevron ${
                      openGroup !== 'resource' ? 'app-nav-chevron--collapsed' : ''
                    }`}
                  />
                </button>
              )}
              {openGroup === 'resource' || collapsed ? (
                <div className="space-y-1">
                  {visibleResourceLibraries.map((meta) => {
                    const Icon = RESOURCE_LIBRARY_ICONS[meta.kind] ?? Box
                    const active = isResourceMenu && activeLibrary === meta.kind
                    const label = t(`lib.${meta.kind}`)
                    return (
                      <button
                        key={meta.kind}
                        type="button"
                        onClick={() => {
                          setOpenGroup('resource')
                          setActiveLibrary(meta.kind)
                          onSelectMenu('resources')
                        }}
                        title={collapsed ? label : undefined}
                        aria-label={collapsed ? label : undefined}
                        className={`app-nav-item app-nav-leaf w-full text-left ${
                          collapsed ? 'app-nav-item--icon-only' : 'app-nav-leaf--nested'
                        } ${active ? 'app-nav-leaf--active' : ''}`}
                      >
                        {collapsed ? (
                          <span className="flex size-4 shrink-0 items-center justify-center">
                            <Icon className="size-4" />
                          </span>
                        ) : (
                          <span className="min-w-0 flex-1 truncate">{label}</span>
                        )}
                      </button>
                    )
                  })}
                </div>
              ) : null}
            </div>

            {/* 数据管理分组：数据源 / 数据集 作为二级菜单 */}
            <div className="space-y-1">
              {collapsed ? null : (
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
                  <span className="min-w-0 flex-1 truncate text-left">{t('nav.data')}</span>
                  <ChevronDown
                    className={`app-nav-chevron ${
                      openGroup !== 'data' ? 'app-nav-chevron--collapsed' : ''
                    }`}
                  />
                </button>
              )}
              {openGroup === 'data' || collapsed ? (
                <div className="space-y-1">
                  <button
                    type="button"
                    onClick={() => {
                      setOpenGroup('data')
                      onSelectMenu('datasources')
                    }}
                    title={collapsed ? t('nav.datasources') : undefined}
                    aria-label={collapsed ? t('nav.datasources') : undefined}
                    className={`app-nav-item app-nav-leaf w-full text-left ${
                      collapsed ? 'app-nav-item--icon-only' : 'app-nav-leaf--nested'
                    } ${activeMenu === 'datasources' ? 'app-nav-leaf--active' : ''}`}
                  >
                    {collapsed ? (
                      <span className="flex size-4 shrink-0 items-center justify-center">
                        <Database className="size-4" />
                      </span>
                    ) : (
                      <span className="min-w-0 flex-1 truncate">{t('nav.datasources')}</span>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOpenGroup('data')
                      onSelectMenu('datasets')
                    }}
                    title={collapsed ? t('nav.datasets') : undefined}
                    aria-label={collapsed ? t('nav.datasets') : undefined}
                    className={`app-nav-item app-nav-leaf w-full text-left ${
                      collapsed ? 'app-nav-item--icon-only' : 'app-nav-leaf--nested'
                    } ${activeMenu === 'datasets' ? 'app-nav-leaf--active' : ''}`}
                  >
                    {collapsed ? (
                      <span className="flex size-4 shrink-0 items-center justify-center">
                        <Table2 className="size-4" />
                      </span>
                    ) : (
                      <span className="min-w-0 flex-1 truncate">{t('nav.datasets')}</span>
                    )}
                  </button>
                </div>
              ) : null}
            </div>

            {/* AI 配置分组（参考 Gateway Sidebar） */}
            <div className="space-y-1">
              {collapsed ? null : (
                <button
                  type="button"
                  onClick={() => setOpenGroup((cur) => (cur === 'ai' ? null : 'ai'))}
                  aria-expanded={openGroup === 'ai'}
                  className={`app-nav-item app-nav-group w-full text-left ${
                    isAIMenu ? 'app-nav-group--active' : ''
                  }`}
                >
                  <span className="flex size-4 shrink-0 items-center justify-center">
                    <Sparkles className="size-4" />
                  </span>
                  <span className="min-w-0 flex-1 truncate text-left">{t('nav.ai')}</span>
                  <ChevronDown
                    className={`app-nav-chevron ${openGroup !== 'ai' ? 'app-nav-chevron--collapsed' : ''}`}
                  />
                </button>
              )}
              {openGroup === 'ai' || collapsed ? (
                <div className="space-y-1">
                  <button
                    type="button"
                    onClick={() => {
                      setOpenGroup('ai')
                      onSelectMenu('ai')
                    }}
                    title={collapsed ? t('nav.aiModels') : undefined}
                    aria-label={collapsed ? t('nav.aiModels') : undefined}
                    className={`app-nav-item app-nav-leaf w-full text-left ${
                      collapsed ? 'app-nav-item--icon-only' : 'app-nav-leaf--nested'
                    } ${activeMenu === 'ai' ? 'app-nav-leaf--active' : ''}`}
                  >
                    {collapsed ? (
                      <span className="flex size-4 shrink-0 items-center justify-center">
                        <Sparkles className="size-4" />
                      </span>
                    ) : (
                      <span className="min-w-0 flex-1 truncate">{t('nav.aiModels')}</span>
                    )}
                  </button>
                </div>
              ) : null}
            </div>

            {/* 系统设置分组（1:1 对齐 Gateway Sidebar：点击其他菜单自动收起） */}
            <div className="space-y-1">
              {collapsed ? null : (
                <button
                  type="button"
                  onClick={() => setOpenGroup((cur) => (cur === 'system' ? null : 'system'))}
                  aria-expanded={openGroup === 'system'}
                  className={`app-nav-item app-nav-group w-full text-left ${
                    isSystemMenu ? 'app-nav-group--active' : ''
                  }`}
                >
                  <span className="flex size-4 shrink-0 items-center justify-center">
                    <SlidersHorizontal className="size-4" />
                  </span>
                  <span className="min-w-0 flex-1 truncate text-left">{t('nav.system')}</span>
                  <ChevronDown
                    className={`app-nav-chevron ${openGroup !== 'system' ? 'app-nav-chevron--collapsed' : ''}`}
                  />
                </button>
              )}
              {openGroup === 'system' || collapsed ? (
                <div className="space-y-1">
                  <button
                    type="button"
                    onClick={() => {
                      setOpenGroup('system')
                      onSelectMenu('users')
                    }}
                    title={collapsed ? t('nav.users') : undefined}
                    aria-label={collapsed ? t('nav.users') : undefined}
                    className={`app-nav-item app-nav-leaf w-full text-left ${
                      collapsed ? 'app-nav-item--icon-only' : 'app-nav-leaf--nested'
                    } ${activeMenu === 'users' ? 'app-nav-leaf--active' : ''}`}
                  >
                    {collapsed ? (
                      <span className="flex size-4 shrink-0 items-center justify-center">
                        <Users className="size-4" />
                      </span>
                    ) : (
                      <span className="min-w-0 flex-1 truncate">{t('nav.users')}</span>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOpenGroup('system')
                      onSelectMenu('publishNodes')
                    }}
                    title={collapsed ? t('nav.publishNodes') : undefined}
                    aria-label={collapsed ? t('nav.publishNodes') : undefined}
                    className={`app-nav-item app-nav-leaf w-full text-left ${
                      collapsed ? 'app-nav-item--icon-only' : 'app-nav-leaf--nested'
                    } ${activeMenu === 'publishNodes' ? 'app-nav-leaf--active' : ''}`}
                  >
                    {collapsed ? (
                      <span className="flex size-4 shrink-0 items-center justify-center">
                        <Send className="size-4" />
                      </span>
                    ) : (
                      <span className="min-w-0 flex-1 truncate">{t('nav.publishNodes')}</span>
                    )}
                  </button>
                </div>
              ) : null}
            </div>
          </nav>

          {/* 可拖拽调整宽度分割条 */}
          {!collapsed ? (
            <div
              role="separator"
              aria-orientation="vertical"
              onPointerDown={(e) => {
                e.preventDefault()
                setResizing(true)
              }}
              className="group absolute inset-y-0 -right-1 z-20 w-2 cursor-col-resize touch-none"
            >
              <span className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-transparent transition-colors group-hover:bg-primary/60" />
            </div>
          ) : null}

          {/* 底部收起/展开按钮 */}
          <div
            className={`flex shrink-0 items-center border-t border-border py-2 ${
              collapsed ? 'justify-center px-1' : 'justify-between px-2.5'
            }`}
          >
            <button
              type="button"
              onClick={() => setCollapsed((v) => !v)}
              title={collapsed ? t('shell.expandSidebar') : t('shell.collapseSidebar')}
              aria-label={collapsed ? t('shell.expandSidebar') : t('shell.collapseSidebar')}
              className="flex size-8 items-center justify-center rounded-md text-muted transition-colors hover:bg-surface-2 hover:text-fg"
            >
              {collapsed ? <ChevronsRight className="size-4" /> : <ChevronsLeft className="size-4" />}
            </button>
          </div>
        </aside>

        {/* 右侧数据区 */}
        <main className="flex min-w-0 flex-1 flex-col overflow-hidden bg-bg">
          <div className="flex h-12 shrink-0 items-center justify-between border-b border-border bg-surface-3 px-5">
            <nav className="flex min-w-0 items-center gap-2 text-sm">
              <span className={effectiveBreadcrumbSub ? 'shrink-0 text-muted' : 'truncate font-medium text-fg'}>
                {currentBreadcrumbMain}
              </span>
              {effectiveBreadcrumbSub ? (
                <>
                  <span className="shrink-0 text-faint">/</span>
                  <span className="truncate font-medium text-fg">{effectiveBreadcrumbSub}</span>
                </>
              ) : null}
            </nav>
          </div>
          <div className="min-h-0 flex-1 overflow-hidden">{children}</div>
          <div className="app-content-footer flex shrink-0 items-center justify-center bg-surface-3 px-4 sm:px-6">
            <span>Copyright © 2026-2027 成都xx科技有限公司版权</span>
          </div>
        </main>
      </div>
    </div>
  )
}
