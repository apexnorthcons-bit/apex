import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { getProject, updateProject, getProfile } from "../../firebase/firestore";
import ProjectForm from "../../components/projects/ProjectForm";
import TaskCard from "../../components/tasks/TaskCard";
import TaskForm from "../../components/tasks/TaskForm";
import useTasks from "../../hooks/useTasks";
import PhotoUpload from "../../components/photos/PhotoUpload";
import PhotoGallery from "../../components/photos/PhotoGallery";
import { Button } from "../../components/ui/button";
import { generateQuotePDF } from "../../lib/generateQuotePDF";
import { FileDown } from "lucide-react";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "../../components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "../../components/ui/dialog";
import {
  ArrowLeft,
  Pencil,
  User,
  Calendar,
  DollarSign,
  Zap,
  Plus,
} from "lucide-react";
import { PROJECT_STATUS } from "../../lib/constants";

const statusConfig = {
  [PROJECT_STATUS.DRAFT]: {
    label: "Draft",
    className: "bg-muted text-muted-foreground",
  },
  [PROJECT_STATUS.ACTIVE]: {
    label: "Active",
    className: "bg-blue-100 text-blue-700",
  },
  [PROJECT_STATUS.ON_HOLD]: {
    label: "On Hold",
    className: "bg-yellow-100 text-yellow-700",
  },
  [PROJECT_STATUS.COMPLETED]: {
    label: "Completed",
    className: "bg-green-100 text-green-700",
  },
};

const ProjectDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [project, setProject] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showEdit, setShowEdit] = useState(false);
  const [showTaskForm, setShowTaskForm] = useState(false);
  const { tasks, loading: tasksLoading, refetch: refetchTasks } = useTasks(id);

  const fetchProject = async () => {
    try {
      const data = await getProject(id);
      setProject(data);
    } catch (err) {
      console.error("Failed to fetch project:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProject();
    getProfile(user.uid).then(setProfile).catch(() => {});
  }, [id]);

  const handleActivate = async () => {
    try {
      await updateProject(id, { status: PROJECT_STATUS.ACTIVE });
      fetchProject();
    } catch (err) {
      console.error("Activate failed:", err);
    }
  };

  if (loading)
    return <div className="text-muted-foreground text-sm">Loading...</div>;
  if (!project)
    return (
      <div className="text-muted-foreground text-sm">Project not found.</div>
    );

  const status =
    statusConfig[project.status] || statusConfig[PROJECT_STATUS.DRAFT];

  const handleExportQuote = async () => {
    await generateQuotePDF({ project, customer: null, tasks, profile });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            className="shrink-0"
            onClick={() => navigate("/projects")}
          >
            <ArrowLeft size={18} />
          </Button>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-2xl font-bold text-foreground">
                {project.title}
              </h1>
              <span
                className={`text-xs px-2 py-0.5 rounded-full font-medium ${status.className}`}
              >
                {status.label}
              </span>
            </div>
            <p className="text-muted-foreground text-sm mt-0.5">
              {project.customerName}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap pl-11 sm:pl-0">
          {project.status === PROJECT_STATUS.DRAFT && (
            <Button
              variant="outline"
              className="gap-2"
              onClick={handleActivate}
            >
              <Zap size={14} />
              <span className="hidden sm:inline">Activate project</span>
            </Button>
          )}
          <Button
            variant="outline"
            className="gap-2"
            onClick={() => setShowEdit(true)}
          >
            <Pencil size={14} />
            <span className="hidden sm:inline">Edit</span>
          </Button>
          <Button
            variant="outline"
            className="gap-2"
            onClick={handleExportQuote}
          >
            <FileDown size={14} />
            <span className="hidden sm:inline">Export quote</span>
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
              <p className="font-medium text-sm">
                {project.customerName || "—"}
              </p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 py-4">
            <Calendar size={18} className="text-muted-foreground" />
            <div>
              <p className="text-xs text-muted-foreground">Timeline</p>
              <p className="font-medium text-sm">
                {project.startDate || "—"} → {project.endDate || "—"}
              </p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 py-4">
            <DollarSign size={18} className="text-muted-foreground" />
            <div>
              <p className="text-xs text-muted-foreground">Total cost</p>
              <p className="font-medium text-sm">
                ${(project.totalCost || 0).toFixed(2)}
              </p>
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
            <p className="text-sm text-muted-foreground">
              {project.description}
            </p>
          </CardContent>
        </Card>
      )}

      {/* Photos */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base">
            Photos ({(project.photos || []).length})
          </CardTitle>
          <PhotoUpload
            folder="projects"
            id={id}
            label="Add photos"
            onUploaded={async (uploaded) => {
              const photos = [...(project.photos || []), ...uploaded];
              await updateProject(id, { photos });
              fetchProject();
            }}
          />
        </CardHeader>
        <CardContent>
          <PhotoGallery
            photos={project.photos || []}
            onDelete={async (index) => {
              const photos = project.photos.filter((_, i) => i !== index);
              await updateProject(id, { photos });
              fetchProject();
            }}
          />
        </CardContent>
      </Card>

      {/* Tasks */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base">Tasks ({tasks.length})</CardTitle>
          <Button
            size="sm"
            className="gap-1"
            onClick={() => setShowTaskForm(true)}
          >
            <Plus size={14} />
            Add task
          </Button>
        </CardHeader>
        <CardContent className="space-y-3">
          {tasksLoading ? (
            <p className="text-sm text-muted-foreground">Loading tasks...</p>
          ) : tasks.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No tasks yet. Add your first task.
            </p>
          ) : (
            tasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                projectId={id}
                onRefresh={() => {
                  refetchTasks();
                  fetchProject();
                }}
              />
            ))
          )}
        </CardContent>
      </Card>

      {/* Add Task Dialog */}
      <Dialog open={showTaskForm} onOpenChange={setShowTaskForm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add task</DialogTitle>
          </DialogHeader>
          <TaskForm
            projectId={id}
            onSuccess={() => {
              setShowTaskForm(false);
              refetchTasks();
            }}
            onCancel={() => setShowTaskForm(false)}
          />
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={showEdit} onOpenChange={setShowEdit}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit project</DialogTitle>
          </DialogHeader>
          <ProjectForm
            project={project}
            onSuccess={() => {
              setShowEdit(false);
              fetchProject();
            }}
            onCancel={() => setShowEdit(false)}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ProjectDetail;
