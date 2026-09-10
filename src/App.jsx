import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { OrgSettingsProvider, useOrgSettings } from './context/OrgSettingsContext'
import { ORG_ROLES } from './lib/constants'
import AppShell from './components/layout/AppShell'
import Dashboard from './pages/Dashboard'
import Login from './pages/Login'
import CustomerList from './pages/customers/CustomerList'
import CustomerDetail from './pages/customers/CustomerDetail'
import ProjectList from './pages/projects/ProjectList'
import ProjectDetail from './pages/projects/ProjectDetail'
import TaskList from './pages/tasks/TaskList'
import TaskDetail from './pages/tasks/TaskDetail'
import Profile from './pages/Profile'
import Gallery from './pages/Gallery'
import TeamPage from './pages/team/TeamPage'
import SetupPage from './pages/SetupPage'
import PermissionsPage from './pages/admin/PermissionsPage'
import PublicProjectTracker from './pages/public/PublicProjectTracker'
import CatalogPage from './pages/materials/CatalogPage'

const ProtectedRoute = ({ children }) => {
  const { user, userDoc } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  if (!userDoc || !userDoc.orgRole || userDoc.orgRole === ORG_ROLES.INACTIVE) return <Navigate to="/setup" replace />
  return children
}

const AccessControlledRoute = ({ page, children }) => {
  const { userDoc } = useAuth()
  const { canAccess } = useOrgSettings()
  if (userDoc?.orgRole === ORG_ROLES.ADMIN) return children
  if (!canAccess(page)) return <Navigate to="/projects" replace />
  return children
}

const AdminRoute = ({ children }) => {
  const { userDoc } = useAuth()
  if (userDoc?.orgRole !== ORG_ROLES.ADMIN) return <Navigate to="/projects" replace />
  return children
}

const AppRoutes = () => {
  const { user, userDoc } = useAuth()

  return (
    <Routes>
      <Route path="/p/:token" element={<PublicProjectTracker />} />
      <Route path="/login" element={user ? <Navigate to={userDoc ? '/' : '/setup'} replace /> : <Login />} />
      <Route path="/setup" element={user ? (userDoc?.orgRole && userDoc.orgRole !== ORG_ROLES.INACTIVE ? <Navigate to="/" replace /> : <SetupPage />) : <Navigate to="/login" replace />} />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <AppShell />
          </ProtectedRoute>
        }
      >
        <Route index element={<AccessControlledRoute page="dashboard"><Dashboard /></AccessControlledRoute>} />
        <Route path="customers" element={<AccessControlledRoute page="customers"><CustomerList /></AccessControlledRoute>} />
        <Route path="customers/:id" element={<AccessControlledRoute page="customers"><CustomerDetail /></AccessControlledRoute>} />
        <Route path="projects" element={<ProjectList />} />
        <Route path="projects/:id" element={<ProjectDetail />} />
        <Route path="tasks" element={<TaskList />} />
        <Route path="tasks/:id" element={<TaskDetail />} />
        <Route path="gallery" element={<AccessControlledRoute page="gallery"><Gallery /></AccessControlledRoute>} />
        <Route path="materials" element={<AccessControlledRoute page="materials"><CatalogPage /></AccessControlledRoute>} />
        <Route path="profile" element={<Profile />} />
        <Route path="team" element={<AccessControlledRoute page="team"><TeamPage /></AccessControlledRoute>} />
        <Route path="settings/permissions" element={<AdminRoute><PermissionsPage /></AdminRoute>} />
      </Route>
    </Routes>
  )
}

const App = () => {
  return (
    <BrowserRouter>
      <AuthProvider>
        <OrgSettingsProvider>
          <AppRoutes />
        </OrgSettingsProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
