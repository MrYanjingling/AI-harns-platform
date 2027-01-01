import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'

export type Locale = 'zh-CN' | 'en-US'

export const LOCALES: Array<{ value: Locale; label: string }> = [
  { value: 'zh-CN', label: '简体中文' },
  { value: 'en-US', label: 'English' },
]

const MESSAGES: Record<Locale, Record<string, string>> = {
  'zh-CN': {
    'app.name': 'AI-harns-twin',
    'app.subtitle': '数字孪生平台',
    'nav.dashboard': '数据大屏',
    'nav.scada': '工业组态',
    'nav.scene3d': '三维场景',
    'nav.scenes': '三维场景',
    'nav.sceneDesign': '场景设计',
    'nav.resources': '资源管理',
    'nav.data': '数据管理',
    'nav.datasources': '数据源',
    'nav.datasets': '数据集',
    'nav.ai': 'AI 配置',
    'nav.aiModels': '大模型配置',
    'nav.system': '系统设置',
    'nav.users': '用户管理',
    'nav.publishNodes': '发布管理',
    'shell.settings': '偏好设置',
    'shell.appearance': '外观主题',
    'shell.theme.light': '浅色',
    'shell.theme.dark': '深色',
    'shell.language': '界面语言',
    'shell.languageSwitcher': '切换语言',
    'shell.collapseSidebar': '收起菜单',
    'shell.expandSidebar': '展开菜单',
    'shell.backToPlatform': '返回平台',
    'scenes.title': '场景管理',
    'scenes.desc': '管理 2D 组态与 3D 数字孪生场景，点击设计进入可视化工作台',
    'scenes.search': '搜索场景名称…',
    'scenes.filter.all': '全部',
    'scenes.createDashboard': '新建数据大屏',
    'scenes.createScada': '新建工业组态',
    'scenes.create3d': '新建三维场景',
    'scenes.create2d': '新建 2D 组态',
    'scenes.empty': '暂无匹配的场景',
    'scenes.emptyHint': '点击右上角按钮即可创建新的 3D 或 2D 场景',
    'scenes.nodes3d': '3D 节点',
    'scenes.nodes2d': '2D 图元',
    'scenes.design': '设计',
    'scenes.duplicate': '复制场景',
    'scenes.delete': '删除场景',
    'resources.title': '资源库中心',
    'resources.subtitle': '设计资产并复用至 2D / 3D 场景',
    'resources.search': '搜索资源…',
    'resources.newPlaceholder': '输入新资源名称…',
    'resources.createAndDesign': '新建并设计',
    'resources.importSymbol': '导入 CAD / 图片',
    'resources.importModel': '导入 模型 / BIM / CAD',
    'resources.perPage': '每页条数',
    'resources.total': '共',
    'resources.jumpTo': '前往',
    'resources.firstPage': '首页',
    'resources.lastPage': '末页',
    'resources.items': '条',
    'resources.perPageUnit': '条/页',
    'resources.prevPage': '上一页',
    'resources.nextPage': '下一页',
    'resources.empty': '当前分类下暂无资源',
    'resources.emptyHint': '在上方输入名称点击「新建并设计」即可创建',
    'resources.design': '设计',
    'resources.insert': '插入场景',
    'resources.duplicate': '复制资产',
    'resources.delete': '删除资产',
    'resources.states': '状态',
    'resources.data': '数据',
    'resources.anims': '动画',
    'resources.nodes2d': '图元',
    'resources.nodes3d': '节点',
    'lib.symbol': '图标库',
    'lib.panel': '面板库',
    'lib.model': '模型库',
    'lib.composite-model': '组合模型',
    'lib.special': '特效库',
    'lib.component': '组件库',
    'lib.image': '图片库',
    'lib.file': '文件库',
  },
  'en-US': {
    'app.name': 'AI-harns-twin',
    'app.subtitle': 'Digital Twin Platform',
    'nav.dashboard': 'Dashboards',
    'nav.scada': 'Industrial SCADA',
    'nav.scene3d': '3D Scenes',
    'nav.scenes': '3D Scenes',
    'nav.sceneDesign': 'Scene Design',
    'nav.resources': 'Resource Management',
    'nav.data': 'Data',
    'nav.datasources': 'Datasources',
    'nav.datasets': 'Datasets',
    'nav.ai': 'AI Configuration',
    'nav.aiModels': 'Model Configuration',
    'nav.system': 'System Settings',
    'nav.users': 'User Management',
    'nav.publishNodes': 'Publish Management',
    'shell.settings': 'Preferences',
    'shell.appearance': 'Appearance',
    'shell.theme.light': 'Light',
    'shell.theme.dark': 'Dark',
    'shell.language': 'Language',
    'shell.languageSwitcher': 'Switch language',
    'shell.collapseSidebar': 'Collapse sidebar',
    'shell.expandSidebar': 'Expand sidebar',
    'shell.backToPlatform': 'Back',
    'scenes.title': 'Scenes',
    'scenes.desc': 'Manage 2D SCADA and 3D digital twin scenes. Click Design to open Studio.',
    'scenes.search': 'Search scenes…',
    'scenes.filter.all': 'All',
    'scenes.createDashboard': 'New Dashboard',
    'scenes.createScada': 'New SCADA',
    'scenes.create3d': 'New 3D Scene',
    'scenes.create2d': 'New 2D Scene',
    'scenes.empty': 'No matching scenes',
    'scenes.emptyHint': 'Use the buttons above to create a new 3D or 2D scene',
    'scenes.nodes3d': '3D Nodes',
    'scenes.nodes2d': '2D Nodes',
    'scenes.design': 'Design',
    'scenes.duplicate': 'Duplicate scene',
    'scenes.delete': 'Delete scene',
    'resources.title': 'Resource Library',
    'resources.subtitle': 'Design reusable assets for 2D & 3D scenes',
    'resources.search': 'Search resources…',
    'resources.newPlaceholder': 'New resource name…',
    'resources.createAndDesign': 'Create & Design',
    'resources.importSymbol': 'Import CAD / Image',
    'resources.importModel': 'Import Model / BIM / CAD',
    'resources.perPage': 'Items per page',
    'resources.total': 'Total',
    'resources.jumpTo': 'Go to',
    'resources.firstPage': 'First',
    'resources.lastPage': 'Last',
    'resources.items': 'items',
    'resources.perPageUnit': '/ page',
    'resources.prevPage': 'Previous',
    'resources.nextPage': 'Next',
    'resources.empty': 'No resources in this category',
    'resources.emptyHint': 'Enter a name above and click Create & Design',
    'resources.design': 'Design',
    'resources.insert': 'Insert',
    'resources.duplicate': 'Duplicate asset',
    'resources.delete': 'Delete asset',
    'resources.states': 'States',
    'resources.data': 'Props',
    'resources.anims': 'Anims',
    'resources.nodes2d': 'shapes',
    'resources.nodes3d': 'nodes',
    'lib.symbol': 'Icons',
    'lib.panel': 'Panels',
    'lib.model': '3D Models',
    'lib.composite-model': 'Assemblies',
    'lib.special': 'Effects',
    'lib.component': 'Components',
    'lib.image': 'Image Library',
    'lib.file': 'File Library',
  },
}

interface I18nContextValue {
  locale: Locale
  setLocale: (locale: Locale) => void
  t: (key: string) => string
}

const STORAGE_KEY = 'harns-twin-locale'
const I18nContext = createContext<I18nContextValue | null>(null)

function loadInitialLocale(): Locale {
  if (typeof window === 'undefined') return 'zh-CN'
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY)
    if (saved === 'zh-CN' || saved === 'en-US') return saved
  } catch {
    return 'zh-CN'
  }
  return 'zh-CN'
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(loadInitialLocale)

  useEffect(() => {
    document.documentElement.lang = locale
    try {
      window.localStorage.setItem(STORAGE_KEY, locale)
    } catch {
      // ignore storage quota errors
    }
  }, [locale])

  const setLocale = useCallback((next: Locale) => setLocaleState(next), [])
  const t = useCallback(
    (key: string) => MESSAGES[locale][key] ?? MESSAGES['zh-CN'][key] ?? key,
    [locale],
  )

  const value = useMemo(() => ({ locale, setLocale, t }), [locale, setLocale, t])
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext)
  if (!ctx) throw new Error('useI18n must be used within I18nProvider')
  return ctx
}
