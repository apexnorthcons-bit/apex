import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard,
  Users,
  FolderKanban,
  CheckSquare,
} from 'lucide-react'
import { cn } from '../../lib/utils'
import { logOut } from '../../firebase/auth'
import { Button } from '../ui/button'
import { Separator } from '../ui/separator'

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/customers', label: 'Customers', icon: Users },
  { to: '/projects', label: 'Projects', icon: FolderKanban },
]

const Sidebar = () => {
  const handleLogout = async () => {
    try {
      await logOut()
    } catch (error) {
      console.error('Logout failed:', error)
    }
  }

  return (
    <aside className="flex flex-col h-full w-64 bg-sidebar border-r border-sidebar-border px-3 py-4">
      {/* Logo */}
      <div className="px-3 mb-6">
        <h1 className="text-xl font-bold text-sidebar-foreground tracking-tight">
          🔨 BuildPro
        </h1>
        <p className="text-xs text-muted-foreground mt-0.5">Renovation Manager</p>
      </div>

      <Separator className="mb-4" />

      {/* Nav Links */}
      <nav className="flex-1 space-y-1">
        {navItems.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors',
                isActive
                  ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                  : 'text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'
              )
            }
          >
            <Icon size={18} />
            {label}
          </NavLink>
        ))}
      </nav>

      <Separator className="my-4" />

      {/* Logout */}
      <Button
        variant="ghost"
        className="w-full justify-start text-muted-foreground hover:text-foreground"
        onClick={handleLogout}
      >
        Sign out
      </Button>
    </aside>
  )
}

export default Sidebar