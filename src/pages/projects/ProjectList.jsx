import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import useProjects from '../../hooks/useProjects'
import { deleteProject, updateProject } from '../../firebase/firestore'
import ProjectForm from '../../components/projects/ProjectForm'
import { Button } from '../../components/ui/button'
import { Card, CardContent } from '../../components/ui/card'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../../components/ui/dialog'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '../../components/ui/alert-dialog'
import { FolderPlus, Trash2, ChevronRight, User, Calendar, Zap } from 'lucide-react'
import { PROJECT_STATUS, PROJECT_STATUS_CONFIG, ROLE_CONFIG } from '../../lib/constants'
import { useOrgSettings } from '../../context/OrgSettingsContext'

const tabs = ['all', PROJECT_STATUS.DRAFT, PROJECT_STATUS.ACTIVE, PROJECT_STATUS.ON_HOLD, PROJECT_STATUS.COMPLETED]
const tabLabels = { all: 'All', draft: 'Drafts', active: 'Active', on_hold: 'On Hold', completed: 'Completed' }

const ProjectList = () => {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const { projects, loading, refetch } = useProjects()
  const { canAccess } = useOrgSettings()
  const canCreateProject = canAccess('create_project')
  const [showForm, setShowForm] = useState(false)
  const [deleteId, setDeleteId] = useState(null)

  const activeTab = searchParams.get('status') || 'all'
  const setActiveTab = (tab) => setSearchParams(tab === 'all' ? {} : { status: tab })

  const filtered = activeTab === 'all' ? projects : projects.filter((p) => p.status === activeTab)

  const handleDelete = async () => {
    try {
      await deleteProject(deleteId)
      refetch()
    } catch (err) {
      // error is contained — list remains intact
    } finally {
      setDeleteId(null)
    }
  }

  const handleActivate = async (e, project) => {
    e.stopPropagation()
    try {
      await updateProject(project.id, { status: PROJECT_STATUS.ACTIVE })
      refetch()
    } catch (err) {
      // error is contained — status remains unchanged
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Projects</h1>
          <p className="text-muted-foreground mt-1">{projects.length} project{projects.length !== 1 ? 's' : ''}</p>
        </div>
        {canCreateProject && (
          <Button onClick={() => setShowForm(true)} className="gap-2">
            <FolderPlus size={16} />
            <span className="hidden sm:inline">New project</span>
          </Button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-border overflow-x-auto scrollbar-none">
        {tabs.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-3 sm:px-4 py-2 text-sm font-medium transition-colors border-b-2 -mb-px whitespace-nowrap ${
              activeTab === tab
                ? 'border-primary text-foreground'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            {tabLabels[tab]}
          </button>
        ))}
      </div>

      {/* List */}
      {loading ? (
        <div className="text-muted-foreground text-sm">Loading...</div>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <FolderPlus size={40} className="text-muted-foreground mb-4" />
            <h3 className="font-semibold text-foreground">No projects yet</h3>
            <p className="text-muted-foreground text-sm mt-1 mb-4">No projects here yet</p>
            {canCreateProject && <Button onClick={() => setShowForm(true)}>New project</Button>}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((project) => {
            const status = PROJECT_STATUS_CONFIG[project.status] || PROJECT_STATUS_CONFIG[PROJECT_STATUS.DRAFT]
            const memberRole = project._memberRole
            const roleConfig = memberRole ? ROLE_CONFIG[memberRole] : null
            return (
              <Card
                key={project.id}
                className="cursor-pointer hover:shadow-md transition-shadow"
                onClick={() => navigate(`/projects/${project.id}`)}
              >
                <CardContent className="flex items-center justify-between py-4">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-md bg-primary/10 flex items-center justify-center">
                      <FolderPlus size={18} className="text-primary" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-semibold text-foreground">{project.title}</p>
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${status.className}`}>
                          {status.label}
                        </span>
                        {roleConfig && (
                          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${roleConfig.className}`}>
                            {roleConfig.label}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-3 mt-1 flex-wrap">
                        {project.customerName && (
                          <span className="flex items-center gap-1 text-xs text-muted-foreground">
                            <User size={12} />
                            {project.customerName}
                          </span>
                        )}
                        {project.startDate && (
                          <span className="hidden sm:flex items-center gap-1 text-xs text-muted-foreground">
                            <Calendar size={12} />
                            {project.startDate}
                          </span>
                        )}
                        {!memberRole && project.totalCost > 0 && (
                          <span className="text-xs font-medium text-foreground">
                            ${project.totalCost.toFixed(2)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {!memberRole && project.status === PROJECT_STATUS.DRAFT && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="gap-1 text-xs"
                        onClick={(e) => handleActivate(e, project)}
                      >
                        <Zap size={12} />
                        <span className="hidden sm:inline">Activate</span>
                      </Button>
                    )}
                    {!memberRole && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-muted-foreground hover:text-destructive"
                        onClick={(e) => {
                          e.stopPropagation()
                          setDeleteId(project.id)
                        }}
                      >
                        <Trash2 size={16} />
                      </Button>
                    )}
                    <ChevronRight size={16} className="text-muted-foreground" />
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {/* New Project Dialog */}
      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>New project</DialogTitle>
          </DialogHeader>
          <ProjectForm
            onSuccess={() => { setShowForm(false); refetch() }}
            onCancel={() => setShowForm(false)}
          />
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete project?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the project.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-white hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

export default ProjectList