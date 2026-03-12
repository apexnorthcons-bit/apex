import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { getProject, updateProject } from '../../firebase/firestore'
import ProjectForm from '../../components/projects/ProjectForm'
import { Button } from '../../components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../../components/ui/dialog'
import { ArrowLeft, Pencil, User, Calendar, DollarSign, Zap } from 'lucide-react'
import { PROJECT_STATUS } from '../../lib/constants'

const statusConfig = {
  [PROJECT_STATUS.DRAFT]: { label: 'Draft', className: 'bg-muted text-muted-foreground' },
  [PROJECT_STATUS.ACTIVE]: { label: 'Active', className: 'bg-blue-100 text-blue-700' },
  [PROJECT_STATUS.ON_HOLD]: { label: 'On Hold', className: 'bg-yellow-100 text-yellow-700' },
  [PROJECT_STATUS.COMPLETED]: { label: 'Completed', className: 'bg-green-100 text-green-700' },
}

const ProjectDetail = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const [project, setProject] = useState(null)
  const [loading, setLoading] = useState(true)
  const [showEdit, setShowEdit] = useState(false)

  const fetchProject = async () => {
    try {
      const data = await getProject(id)
      setProject(data)
    } catch (err) {
      console.error('Failed to fetch project:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchProject()
  }, [id])

  const handleActivate = async () => {
    try {
      await updateProject(id, { status: PROJECT_STATUS.ACTIVE })
      fetchProject()
    } catch (err) {
      console.error('Activate failed:', err)
    }
  }

  if (loading) return <div className="text-muted-foreground text-sm">Loading...</div>
  if (!project) return <div className="text-muted-foreground text-sm">Project not found.</div>

  const status = statusConfig[project.status] || statusConfig[PROJECT_STATUS.DRAFT]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate('/projects')}>
            <ArrowLeft size={18} />
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-foreground">{project.title}</h1>
              <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${status.className}`}>
                {status.label}
              </span>
            </div>
            <p className="text-muted-foreground text-sm mt-0.5">{project.customerName}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {project.status === PROJECT_STATUS.DRAFT && (
            <Button variant="outline" className="gap-2" onClick={handleActivate}>
              <Zap size={14} />
              Activate project
            </Button>
          )}
          <Button variant="outline" className="gap-2" onClick={() => setShowEdit(true)}>
            <Pencil size={14} />
            Edit
          </Button>
        </div>
      </div>

      {/* Details Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="flex items-center gap-3 py-4">
            <User size={18} className="text-muted-foreground" />
            <div>
              <p className="text-xs text-muted-foreground">Customer</p>
              <p className="font-medium text-sm">{project.customerName || '—'}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 py-4">
            <Calendar size={18} className="text-muted-foreground" />
            <div>
              <p className="text-xs text-muted-foreground">Timeline</p>
              <p className="font-medium text-sm">
                {project.startDate || '—'} → {project.endDate || '—'}
              </p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 py-4">
            <DollarSign size={18} className="text-muted-foreground" />
            <div>
              <p className="text-xs text-muted-foreground">Total cost</p>
              <p className="font-medium text-sm">${(project.totalCost || 0).toFixed(2)}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Description */}
      {project.description && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Description</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">{project.description}</p>
          </CardContent>
        </Card>
      )}

      {/* Tasks placeholder */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Tasks</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">Tasks coming soon...</p>
        </CardContent>
      </Card>

      {/* Edit Dialog */}
      <Dialog open={showEdit} onOpenChange={setShowEdit}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit project</DialogTitle>
          </DialogHeader>
          <ProjectForm
            project={project}
            onSuccess={() => { setShowEdit(false); fetchProject() }}
            onCancel={() => setShowEdit(false)}
          />
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default ProjectDetail