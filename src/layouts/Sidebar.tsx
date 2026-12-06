import { useRef } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ChevronLeft, Database, type LucideIcon } from 'lucide-react'
import { useNavIndicator } from '../hooks/useNavIndicator'
import { useLanguage } from '../contexts/useLanguage'
import { defaultDatasetId, navigationItems } from './navigation'

interface SidebarProps {
  collapsed: boolean
  mobileOpen: boolean
  onCollapse: () => void
  onNavigate: () => void
}

const navigationIcons: Record<(typeof navigationItems)[number]['icon'], LucideIcon> = { data: Database }

function NavigationIcon({ name }: { name: (typeof navigationItems)[number]['icon'] }) {
  const Icon = navigationIcons[name]
  return <Icon className="navigation-icon" size={20} strokeWidth={1.7} aria-hidden="true" />
}

export function Sidebar({ collapsed, mobileOpen, onCollapse, onNavigate }: SidebarProps) {
  const { t } = useLanguage()
  const navRef = useRef<HTMLElement>(null)
  const indicatorRef = useRef<HTMLSpanElement>(null)
  const { search } = useLocation()
  const searchParams = new URLSearchParams(search)
  const requestedDataset = searchParams.get('dataset')
  const activeDataset = navigationItems.some((item) => item.id === requestedDataset) ? requestedDataset : defaultDatasetId
  useNavIndicator(navRef, indicatorRef)

  function buildDatasetLink(datasetId: string) {
    const next = new URLSearchParams(search)
    next.set('dataset', datasetId)
    return `/?${next.toString()}`
  }

  return (
    <>
      <button className={`drawer-scrim ${mobileOpen ? 'is-visible' : ''}`} type="button" aria-label={t('sidebar.closePanel')} onClick={onNavigate} tabIndex={mobileOpen ? 0 : -1} />
      <aside className={`app-sidebar ${collapsed ? 'is-collapsed' : ''} ${mobileOpen ? 'is-open' : ''}`} role={mobileOpen ? 'dialog' : undefined} aria-modal={mobileOpen || undefined} aria-label={mobileOpen ? t('sidebar.panel') : undefined}>
        <div className="brand-row">
          {collapsed
            ? <button className="brand-mark" type="button" aria-label={t('sidebar.openSidebar')} onClick={onCollapse}><img src="/cuslytics-mark.svg" alt="" /></button>
            : <img className="brand-logo-horizontal" src="/cuslytics-logo-horizontal.svg" alt="CusLytics" />}
        </div>
        <div className="navigation-caption">{t('sidebar.dataset')}</div>
        <div className="sidebar__nav-scroll">
          <nav ref={navRef} className="sidebar__nav primary-navigation" id="primary-navigation" aria-label={t('sidebar.mainNavigation')}>
            <span className="sidebar__indicator" aria-hidden="true" ref={indicatorRef} />
            {navigationItems.map((item) => {
              const isActive = activeDataset === item.id
              return (
                <Link
                  key={item.id}
                  to={buildDatasetLink(item.id)}
                  onClick={onNavigate}
                  aria-label={item.label}
                  aria-current={isActive ? 'page' : undefined}
                  title={item.label}
                  className="sidebar__link navigation-link"
                >
                  <NavigationIcon name={item.icon} /><span>{item.label}</span>
                </Link>
              )
            })}
          </nav>
          <p className="sidebar-dataset-note">{t('sidebar.datasetCount', { count: navigationItems.length })}</p>
        </div>
        <button className="sidebar-edge-toggle" type="button" aria-expanded={!collapsed} aria-controls="primary-navigation" aria-label={collapsed ? t('sidebar.openSidebar') : t('sidebar.closeSidebar')} title={collapsed ? t('sidebar.openSidebar') : t('sidebar.closeSidebar')} onClick={onCollapse}>
          <ChevronLeft className="collapse-chevron" size={16} aria-hidden="true" />
        </button>
      </aside>
    </>
  )
}
