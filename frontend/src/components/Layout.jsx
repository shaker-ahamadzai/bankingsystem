import { useEffect, useMemo, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import Icon from './Icon'
import { useAuth } from '../context/AuthContext'

const adminLinks = [
  { label: 'Overview', path: '/admin/dashboard', icon: 'overview' },
  { label: 'Customers', path: '/admin/customers', icon: 'people' },
  { label: 'Accounts', path: '/admin/accounts', icon: 'card' },
  { label: 'Transactions', path: '/admin/transactions', icon: 'activity' },
]

const customerLinks = [
  { label: 'Overview', path: '/customer/dashboard', icon: 'overview' },
  { label: 'Transactions', path: '/customer/transactions', icon: 'activity' },
  { label: 'Transfer money', path: '/customer/transfer', icon: 'send' },
]

export default function Layout() {
  const { user, logout, isAdmin } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [open, setOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [dark, setDark] = useState(() => {
    const saved = localStorage.getItem('banking_theme')
    return saved ? saved === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches
  })
  const [search, setSearch] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const searchInput = useRef(null)

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
    localStorage.setItem('banking_theme', dark ? 'dark' : 'light')
  }, [dark])

  useEffect(() => {
    if (location.pathname.endsWith('/transactions')) {
      setSearch(new URLSearchParams(location.search).get('reference') || '')
    }
  }, [location.pathname, location.search])

  const links = isAdmin ? adminLinks : customerLinks
  const page = useMemo(() => {
    const current = links.find((item) => location.pathname === item.path)
    return current?.label || 'Overview'
  }, [links, location.pathname])

  const handleLogout = async () => {
    await logout()
    navigate('/login', { replace: true })
  }

  const submitSearch = (event) => {
    event.preventDefault()
    if (!search.trim()) return
    navigate(`${isAdmin ? '/admin/transactions' : '/customer/transactions'}?reference=${encodeURIComponent(search.trim())}`)
    setSearchOpen(false)
    searchInput.current?.blur()
    setOpen(false)
  }

  const openSearch = () => {
    setSearchOpen(true)
    requestAnimationFrame(() => searchInput.current?.focus())
  }

  return (
    <div className={`app-shell ${collapsed ? 'sidebar-collapsed' : ''}`}>
      <aside id="app-sidebar" className={`app-sidebar ${open ? 'drawer-open' : ''}`}>
        <div className="brand-lockup">
          <div className="brand-mark"><Icon name="bank" size={22} /></div>
          <div className="brand-copy">
            <p className="brand-name">Northstar</p>
            <p className="brand-caption">Digital banking</p>
          </div>
          <button type="button" className="sidebar-close" aria-label="Close navigation" onClick={() => setOpen(false)}><Icon name="close" /></button>
        </div>

        <div className="workspace-label">WORKSPACE</div>
        <nav className="sidebar-nav" aria-label="Main navigation">
          {links.map(({ label, path, icon }) => (
            <NavLink key={path} to={path} title={collapsed ? label : undefined} onClick={() => { setOpen(false); setSearchOpen(false) }} className={({ isActive }) => `nav-link ${isActive ? 'nav-link-active' : ''}`}>
              <Icon name={icon} size={19} />
              <span>{label}</span>
              {location.pathname === path && <span className="nav-active-mark" />}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-note">
          <div className="sidebar-note-icon"><Icon name="wallet" size={17} /></div>
          <div><strong>Demo environment</strong><span>Not connected to real banking</span></div>
        </div>
        <div className="sidebar-profile">
          <div className="avatar">{user?.name?.slice(0, 1).toUpperCase()}</div>
          <div className="profile-copy">
            <strong>{user?.name}</strong>
            <span>{isAdmin ? 'Administrator' : 'Personal account'}</span>
          </div>
          <button type="button" onClick={handleLogout} title="Sign out" aria-label="Sign out" className="icon-button profile-signout"><Icon name="logout" size={18} /></button>
        </div>
      </aside>

      <button type="button" aria-label="Close navigation" onClick={() => setOpen(false)} className={`mobile-scrim ${open ? 'mobile-scrim-visible' : ''}`} />
      <div className="app-main">
        <header className="topbar">
          <div className="topbar-leading">
            <button type="button" onClick={() => { setOpen(true); setSearchOpen(false); searchInput.current?.blur() }} className="icon-button mobile-menu" aria-label="Open navigation"><Icon name="menu" /></button>
            <button type="button" onClick={() => setCollapsed((value) => !value)} className="icon-button desktop-collapse" aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}><Icon name="menu" /></button>
            <div className="header-title-wrap">
              <div className="breadcrumbs"><span>Workspace</span><Icon name="chevron" size={13} /><strong>{page}</strong></div>
              <h1 className="topbar-title">{page}</h1>
            </div>
          </div>
          <div className="topbar-actions">
            <form onSubmit={submitSearch} onClick={openSearch} className={`global-search ${searchOpen ? 'search-open' : ''}`}>
              <Icon name="search" size={18} />
              <input ref={searchInput} aria-label="Search transaction reference" value={search} onChange={(event) => setSearch(event.target.value)} onKeyDown={(event) => { if (event.key === 'Escape') { setSearchOpen(false); event.currentTarget.blur() } }} placeholder="Search reference..." maxLength={50} />
              <kbd>↵</kbd>
            </form>
            <span className="topbar-divider" />
            <div className="notification-wrap">
              <button type="button" onClick={() => setNotificationsOpen((value) => !value)} className="icon-button notification-button" aria-label="Notifications" aria-expanded={notificationsOpen} title="Notifications">
                <Icon name="bell" size={18} />
              </button>
              {notificationsOpen && <div className="notification-popover"><strong>Notifications</strong><p>Notifications are not enabled in this demo environment.</p></div>}
            </div>
            <button type="button" onClick={() => setDark((value) => !value)} className="icon-button theme-toggle" aria-label={`Switch to ${dark ? 'light' : 'dark'} theme`} title={`Switch to ${dark ? 'light' : 'dark'} theme`}>
              <Icon name={dark ? 'sun' : 'moon'} size={19} />
            </button>
            <div className="profile-menu-wrap">
              <button type="button" onClick={() => setProfileOpen((value) => !value)} className="topbar-profile" aria-expanded={profileOpen}>
                <span className="avatar avatar-small">{user?.name?.slice(0, 1).toUpperCase()}</span>
                <span className="topbar-profile-copy"><strong>{user?.name}</strong><small>{isAdmin ? 'Administrator' : 'Customer'}</small></span>
              </button>
              {profileOpen && (
                <div className="profile-dropdown">
                  <div className="dropdown-identity"><strong>{user?.name}</strong><span>{user?.email}</span></div>
                  <button type="button" onClick={handleLogout}><Icon name="logout" size={17} /> Sign out</button>
                </div>
              )}
            </div>
          </div>
        </header>
        <main className="app-content">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
