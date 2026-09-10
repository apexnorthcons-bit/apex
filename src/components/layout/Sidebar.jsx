import { NavLink } from 'react-router-dom'
import { LayoutDashboard, Users, FolderKanban, X, LogOut, Images, UsersRound, Settings2, ListTodo, Boxes } from 'lucide-react'
import { cn } from '../../lib/utils'
import { logOut } from '../../firebase/auth'
import { Button } from '../ui/button'
import { Separator } from '../ui/separator'
import { useAuth } from '../../context/AuthContext'
import { useOrgSettings } from '../../context/OrgSettingsContext'
import { ORG_ROLES } from '../../lib/constants'

const SidebarContent = ({ onClose, showClose = false }) => {
  const { userDoc } = useAuth()
  const { canAccess } = useOrgSettings()
  const isAdmin = userDoc?.orgRole === ORG_ROLES.ADMIN

  const navItems = [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard, page: 'dashboard' },
    { to: '/customers', label: 'Customers', icon: Users, page: 'customers' },
    { to: '/projects', label: 'Projects', icon: FolderKanban, page: null },
    { to: '/tasks', label: 'Tasks', icon: ListTodo, page: null },
    { to: '/gallery', label: 'Gallery', icon: Images, page: 'gallery' },
    { to: '/materials', label: 'Materials', icon: Boxes, page: 'materials' },
    { to: '/team', label: 'Team', icon: UsersRound, page: 'team' },
    { to: '/settings/permissions', label: 'Settings', icon: Settings2, page: 'settings' },
  ].filter(({ page }) => {
    if (page === null) return true
    if (page === 'settings') return isAdmin
    return isAdmin || canAccess(page)
  })

  const handleLogout = async () => {
    try {
      await logOut()
    } catch (error) {
      console.error('Logout failed:', error)
    }
  }

  return (
    <div className="flex flex-col h-full w-64 bg-sidebar border-r border-sidebar-border px-3 py-4">
      {/* Logo + optional close button */}
      <div className="px-3 mb-6 flex items-center justify-between">
        <svg width="180" viewBox="0 0 680 200" xmlns="http://www.w3.org/2000/svg">
          {/* Hard hat icon */}
          <g transform="translate(140, 100)">
            <path d="M-52 8 Q-52 -40 0 -52 Q52 -40 52 8 Z" fill="#EAB308"/>
            <rect x="-62" y="6" width="124" height="13" rx="6.5" fill="#EAB308"/>
            <path d="M-18 -38 Q0 -50 18 -38" fill="none" stroke="#FDE047" strokeWidth="4" strokeLinecap="round"/>
          </g>
          {/* Wordmark */}
          <text x="240" y="86"
            fontFamily="-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
            fontSize="44" fontWeight="700" letterSpacing="-1"
            className="fill-foreground">
            HomeFix<tspan fill="#EAB308"> Toronto</tspan>
          </text>
          <text x="242" y="116"
            fontFamily="-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
            fontSize="13" fontWeight="400" letterSpacing="3.5"
            className="fill-muted-foreground">
            RENOVATION MANAGER
          </text>
        </svg>
        {showClose && (
          <Button
            variant="ghost"
            size="icon"
            className="text-sidebar-foreground"
            onClick={onClose}
          >
            <X size={18} />
          </Button>
        )}
      </div>

      <Separator className="mb-4" />

      {/* Nav Links */}
      <nav className="flex-1 space-y-1">
        {navItems.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            onClick={onClose}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors',
                isActive
                  ? 'bg-primary/10 text-primary font-semibold shadow-[inset_3px_0_0_hsl(var(--primary)),inset_6px_0_14px_hsl(var(--primary)/0.15)] pl-2.5'
                  : 'text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground pl-2.5',
              )
            }
          >
            <Icon size={18} />
            {label}
          </NavLink>
        ))}
      </nav>

      <Separator className="my-4" />

      <Button
        variant="outline"
        className="w-full justify-start gap-2 text-destructive border-destructive/40 hover:bg-destructive/10 hover:text-destructive hover:border-destructive/40 transition-colors"
        onClick={handleLogout}
      >
        <LogOut size={15} />
        Sign out
      </Button>
    </div>
  )
}

export default SidebarContent
