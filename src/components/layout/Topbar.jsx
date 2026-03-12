import { Search } from 'lucide-react'
import { Input } from '../ui/input'
import { useAuth } from '../../context/AuthContext'

const Topbar = () => {
  const { user } = useAuth()

  return (
    <header className="h-14 border-b border-border bg-background flex items-center justify-between px-6">
      {/* Search */}
      <div className="relative w-80">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Search projects, customers, tasks..."
          className="pl-9 h-9 bg-muted border-0"
        />
      </div>

      {/* User */}
      <div className="flex items-center gap-2">
        <div className="text-sm text-muted-foreground">
          {user?.displayName || user?.email}
        </div>
        <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-primary-foreground text-xs font-bold">
          {(user?.displayName || user?.email || 'U')[0].toUpperCase()}
        </div>
      </div>
    </header>
  )
}

export default Topbar