import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import SidebarContent from './Sidebar'
import Topbar from './Topbar'

const AppShell = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false)

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {/* Desktop sidebar — always visible, in normal flex flow */}
      <div className="hidden md:block h-full shrink-0">
        <SidebarContent />
      </div>

      {/* Mobile sidebar — fixed overlay, only when open */}
      {sidebarOpen && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/50 md:hidden"
            onClick={() => setSidebarOpen(false)}
          />
          <div className="fixed inset-y-0 left-0 z-50 md:hidden">
            <SidebarContent
              onClose={() => setSidebarOpen(false)}
              showClose
            />
          </div>
        </>
      )}

      {/* Main content */}
      <div className="flex flex-col flex-1 overflow-hidden min-w-0">
        <Topbar onMenuClick={() => setSidebarOpen(true)} />
        <main className="flex-1 overflow-y-auto p-4 md:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

export default AppShell
