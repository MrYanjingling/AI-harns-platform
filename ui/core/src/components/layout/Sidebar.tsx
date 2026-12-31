import { useEffect, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { ChevronDown } from 'lucide-react'
import { useI18n } from '../../i18n'
import { cn } from '../../lib/cn'
import { navItemMatches, type NavGroup, type NavSection } from './nav'
import { NavIcon, navLeafClass } from './nav-visuals'

function groupKey(section: NavSection, group: NavGroup) {
  return `${section.key}-${group.labelKey ?? group.label ?? 'flat'}`
}

function collapsedGroups(
  section: NavSection | undefined,
  pathname: string,
): Record<string, boolean> {
  const next: Record<string, boolean> = {}
  section?.groups.forEach((group) => {
    if (!group.labelKey && !group.label) return
    const active = group.items.some((item) => navItemMatches(pathname, item.to, item.end))
    next[groupKey(section, group)] = !active
  })
  return next
}

export function Sidebar({
  sections,
  sectionKey,
  onNavigate,
  collapsed = false,
}: {
  sections: NavSection[]
  sectionKey: string
  onNavigate?: () => void
  collapsed?: boolean
}) {
  const { t } = useI18n()
  const { pathname } = useLocation()
  const section = sections.find((item) => item.key === sectionKey) ?? sections[0]
  const groupSignature =
    section?.groups.map((group) => group.labelKey ?? group.label ?? 'flat').join('|') ?? ''
  const [groupCollapsed, setGroupCollapsed] = useState<Record<string, boolean>>(() =>
    collapsedGroups(section, pathname),
  )

  useEffect(() => {
    setGroupCollapsed(collapsedGroups(section, pathname))
  }, [pathname, sectionKey, groupSignature])

  const groupKeys = section?.groups.map((group) => {
    if (!group.labelKey && !group.label) return undefined
    return groupKey(section, group)
  }) ?? []

  const collapseOthers = (keepKey: string) => {
    const next: Record<string, boolean> = {}
    for (const key of groupKeys) {
      if (key) next[key] = key !== keepKey
    }
    setGroupCollapsed(next)
  }

  const toggle = (key: string) => {
    setGroupCollapsed((current) => ({ ...current, [key]: !current[key] }))
  }

  if (!section) return null

  return (
    <nav className="flex h-full flex-col overflow-y-auto py-1.5" aria-label={t(section.labelKey)}>
      {section.groups.map((group, index) => {
        const key = groupKey(section, group)
        const open = !groupCollapsed[key]
        const active = group.items.some((item) => navItemMatches(pathname, item.to, item.end))

        if (!group.labelKey && !group.label) {
          return (
            <div key={`${key}-${index}`} className="space-y-1 px-2 py-0.5">
              {group.items.map((item) => {
                const label = item.label ?? t(item.labelKey)
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={onNavigate}
                    title={collapsed ? label : undefined}
                    aria-label={collapsed ? label : undefined}
                    className={({ isActive }) => navLeafClass(isActive, false, collapsed)}
                  >
                    {item.icon ? <NavIcon>{item.icon}</NavIcon> : null}
                    {collapsed ? null : label}
                  </NavLink>
                )
              })}
            </div>
          )
        }

        return (
          <div key={`${key}-${index}`} className="space-y-1 px-2 py-0.5">
            {collapsed ? null : (
              <button
                type="button"
                onClick={() => toggle(key)}
                aria-expanded={open}
                className={cn(
                  'app-nav-item app-nav-group w-full text-left',
                  active && 'app-nav-group--active',
                )}
              >
                {group.icon ? <NavIcon>{group.icon}</NavIcon> : null}
                <span className="min-w-0 flex-1 truncate text-left">{group.label ?? t(group.labelKey ?? '')}</span>
                <ChevronDown
                  className={cn('app-nav-chevron', !open && 'app-nav-chevron--collapsed')}
                />
              </button>
            )}
            {open || collapsed ? (
              <div className="animate-fade-up space-y-1">
                {group.items.map((item) => {
                  const label = item.label ?? t(item.labelKey)
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.end}
                      onClick={() => {
                        onNavigate?.()
                        collapseOthers(key)
                      }}
                      title={collapsed ? label : undefined}
                      aria-label={collapsed ? label : undefined}
                      className={({ isActive }) => navLeafClass(isActive, true, collapsed)}
                    >
                      {collapsed && item.icon ? <NavIcon>{item.icon}</NavIcon> : null}
                      {collapsed ? null : label}
                    </NavLink>
                  )
                })}
              </div>
            ) : null}
          </div>
        )
      })}
    </nav>
  )
}
