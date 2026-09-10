import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  getTask,
  getProject,
  updateTask,
  deleteTask,
  recalculateProjectCost,
} from "../../firebase/firestore";
import { calculateTaskCost } from "../../lib/utils";
import { TASK_STATUS, TASK_STATUS_CONFIG, TASK_PRIORITY } from "../../lib/constants";
import PriorityIcon from "../../components/tasks/PriorityIcon";
import { Button } from "../../components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "../../components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "../../components/ui/alert-dialog";
import TaskForm from "../../components/tasks/TaskForm";
import MaterialForm from "../../components/tasks/MaterialForm";
import MaterialEstimator from "../../components/materials/MaterialEstimator";
import AssigneeForm from "../../components/tasks/AssigneeForm";
import PhotoUpload from "../../components/photos/PhotoUpload";
import PhotoGallery from "../../components/photos/PhotoGallery";
import {
  ArrowLeft,
  Pencil,
  Trash2,
  Plus,
  Clock,
  DollarSign,
  Package,
  Users,
  FolderKanban,
  ChevronDown,
  ImagePlus,
  Calculator,
} from "lucide-react";

const STATUS_COLORS = {
  [TASK_STATUS.TODO]: "bg-muted text-muted-foreground",
  [TASK_STATUS.IN_PROGRESS]: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20",
  [TASK_STATUS.DONE]: "bg-green-500/10 text-green-600 dark:text-green-400 border border-green-500/20",
};

const STATUS_ORDER = [TASK_STATUS.TODO, TASK_STATUS.IN_PROGRESS, TASK_STATUS.DONE];

const TaskDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [task, setTask] = useState(null);
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showStatusMenu, setShowStatusMenu] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [showMaterial, setShowMaterial] = useState(false);
  const [showEstimator, setShowEstimator] = useState(false);
  const [showAssignee, setShowAssignee] = useState(false);

  const fetchTask = async () => {
    try {
      const data = await getTask(id);
      setTask(data);
      if (data?.projectId) {
        const proj = await getProject(data.projectId);
        setProject(proj);
      }
    } catch {
      // contained
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchTask(); }, [id]);

  const handleStatusChange = async (newStatus) => {
    setShowStatusMenu(false);
    await updateTask(id, { status: newStatus });
    fetchTask();
  };

  const handleDelete = async () => {
    await deleteTask(id);
    if (task?.projectId) await recalculateProjectCost(task.projectId);
    navigate(task?.projectId ? `/projects/${task.projectId}` : "/tasks");
  };

  const handleAddMaterial = async (material) => {
    const materials = [...(task.materials || []), material];
    const totalCost = calculateTaskCost(materials, task.assignees);
    await updateTask(id, { materials, totalCost });
    if (task.projectId) await recalculateProjectCost(task.projectId);
    setShowMaterial(false);
    fetchTask();
  };

  const handleApplyEstimate = async (newMaterials, estimateSnapshot) => {
    const materials = [...(task.materials || []), ...newMaterials];
    const totalCost = calculateTaskCost(materials, task.assignees);
    await updateTask(id, { materials, totalCost, materialEstimate: estimateSnapshot });
    if (task.projectId) await recalculateProjectCost(task.projectId);
    setShowEstimator(false);
    fetchTask();
  };

  const handleAddAssignee = async (assignee) => {
    const assignees = [...(task.assignees || []), assignee];
    const totalCost = calculateTaskCost(task.materials, assignees);
    await updateTask(id, { assignees, totalCost });
    if (task.projectId) await recalculateProjectCost(task.projectId);
    setShowAssignee(false);
    fetchTask();
  };

  const handleRemoveMaterial = async (materialId) => {
    const materials = task.materials.filter((m) => m.id !== materialId);
    const totalCost = calculateTaskCost(materials, task.assignees);
    await updateTask(id, { materials, totalCost });
    if (task.projectId) await recalculateProjectCost(task.projectId);
    fetchTask();
  };

  const handleRemoveAssignee = async (assigneeId) => {
    const assignees = task.assignees.filter((a) => a.id !== assigneeId);
    const totalCost = calculateTaskCost(task.materials, assignees);
    await updateTask(id, { assignees, totalCost });
    if (task.projectId) await recalculateProjectCost(task.projectId);
    fetchTask();
  };

  if (loading) return <div className="text-muted-foreground text-sm">Loading...</div>;
  if (!task) return <div className="text-muted-foreground text-sm">Task not found.</div>;

  const currentStatus = task.status || TASK_STATUS.TODO;
  const statusConfig = TASK_STATUS_CONFIG[currentStatus];

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-1.5 hover:text-foreground transition-colors"
        >
          <ArrowLeft size={15} />
          Back
        </button>
        {project && (
          <>
            <span>/</span>
            <Link
              to={`/projects/${project.id}`}
              className="flex items-center gap-1 hover:text-foreground transition-colors"
            >
              <FolderKanban size={13} />
              {project.title}
            </Link>
          </>
        )}
        <span>/</span>
        <span className="text-foreground truncate max-w-48">{task.title}</span>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* ── Main content ── */}
        <div className="flex-1 min-w-0 space-y-6">
          {/* Title + actions */}
          <div className="flex items-start gap-3">
            <div className="flex-1">
              <h1 className="text-2xl font-bold text-foreground leading-tight">
                {task.title}
              </h1>
              {task.description && (
                <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
                  {task.description}
                </p>
              )}
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <Button variant="ghost" size="icon" onClick={() => setShowEdit(true)}>
                <Pencil size={15} />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                onClick={() => setShowDelete(true)}
              >
                <Trash2 size={15} />
              </Button>
            </div>
          </div>

          {/* Materials */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground flex items-center gap-1.5">
                <Package size={12} />
                Materials
              </h2>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setShowEstimator(true)}
                  className="flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                >
                  <Calculator size={12} />
                  Estimate
                </button>
                <button
                  onClick={() => setShowMaterial(true)}
                  className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
                >
                  <Plus size={12} />
                  Add material
                </button>
              </div>
            </div>
            {task.materials?.length > 0 ? (
              <div className="border border-border rounded-md divide-y divide-border overflow-hidden">
                {task.materials.map((m) => (
                  <div key={m.id} className="flex items-center justify-between px-4 py-2.5 text-sm hover:bg-accent/30">
                    <div>
                      <span className="font-medium text-foreground">{m.name}</span>
                      <span className="text-muted-foreground ml-2 text-xs">
                        {m.quantity} {m.unit} × ${m.unitCost}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-semibold text-foreground">${m.totalCost.toFixed(2)}</span>
                      <button
                        onClick={() => handleRemoveMaterial(m.id)}
                        className="text-muted-foreground hover:text-destructive transition-colors"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="border border-dashed border-border rounded-md px-4 py-6 text-center">
                <p className="text-xs text-muted-foreground">No materials added yet</p>
              </div>
            )}
          </div>

          {/* Assignees */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground flex items-center gap-1.5">
                <Users size={12} />
                Assignees
              </h2>
              <button
                onClick={() => setShowAssignee(true)}
                className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
              >
                <Plus size={12} />
                Add assignee
              </button>
            </div>
            {task.assignees?.length > 0 ? (
              <div className="border border-border rounded-md divide-y divide-border overflow-hidden">
                {task.assignees.map((a) => (
                  <div key={a.id} className="flex items-center justify-between px-4 py-2.5 text-sm hover:bg-accent/30">
                    <div>
                      <span className="font-medium text-foreground">{a.workerName}</span>
                      <span className="text-muted-foreground ml-2 text-xs">
                        {a.hours}h × ${a.rate}/hr
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-semibold text-foreground">${a.totalCost.toFixed(2)}</span>
                      <button
                        onClick={() => handleRemoveAssignee(a.id)}
                        className="text-muted-foreground hover:text-destructive transition-colors"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="border border-dashed border-border rounded-md px-4 py-6 text-center">
                <p className="text-xs text-muted-foreground">No assignees added yet</p>
              </div>
            )}
          </div>

          {/* Photos */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground flex items-center gap-1.5">
                <ImagePlus size={12} />
                Photos
              </h2>
              <PhotoUpload
                folder="tasks"
                id={task.id}
                label="Add photos"
                onUploaded={async (uploaded) => {
                  const photos = [...(task.photos || []), ...uploaded];
                  await updateTask(id, { photos });
                  fetchTask();
                }}
              />
            </div>
            {(task.photos?.length > 0) ? (
              <PhotoGallery
                photos={task.photos || []}
                onDelete={async (index) => {
                  const photos = task.photos.filter((_, i) => i !== index);
                  await updateTask(id, { photos });
                  fetchTask();
                }}
              />
            ) : (
              <div className="border border-dashed border-border rounded-md px-4 py-6 text-center">
                <p className="text-xs text-muted-foreground">No photos added yet</p>
              </div>
            )}
          </div>
        </div>

        {/* ── Sidebar ── */}
        <div className="lg:w-56 shrink-0 space-y-1">
          <div className="border border-border rounded-md overflow-hidden">
            {/* Status */}
            <div className="px-4 py-3 border-b border-border">
              <p className="text-xs text-muted-foreground mb-1.5">Status</p>
              <div className="relative">
                <button
                  onClick={() => setShowStatusMenu(!showStatusMenu)}
                  className={`flex items-center gap-1.5 text-xs font-medium px-2.5 py-1.5 rounded w-full justify-between ${STATUS_COLORS[currentStatus]}`}
                >
                  {statusConfig.label}
                  <ChevronDown size={12} />
                </button>
                {showStatusMenu && (
                  <div className="absolute top-full left-0 mt-1 w-full bg-popover border border-border rounded-md shadow-md z-10 overflow-hidden">
                    {STATUS_ORDER.map((s) => (
                      <button
                        key={s}
                        onClick={() => handleStatusChange(s)}
                        className={`w-full text-left px-3 py-2 text-xs hover:bg-accent transition-colors ${
                          s === currentStatus ? "font-semibold" : ""
                        }`}
                      >
                        {TASK_STATUS_CONFIG[s].label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Priority */}
            <div className="px-4 py-3 border-b border-border">
              <p className="text-xs text-muted-foreground mb-0.5">Priority</p>
              <PriorityIcon priority={task.priority || TASK_PRIORITY.MEDIUM} size={14} showLabel />
            </div>

            {/* Time estimate */}
            {task.timeEstimate && (
              <div className="px-4 py-3 border-b border-border">
                <p className="text-xs text-muted-foreground mb-0.5">Time estimate</p>
                <p className="text-sm font-medium flex items-center gap-1">
                  <Clock size={13} className="text-muted-foreground" />
                  {task.timeEstimate}h
                </p>
              </div>
            )}

            {/* Total cost */}
            <div className="px-4 py-3 border-b border-border">
              <p className="text-xs text-muted-foreground mb-0.5">Total cost</p>
              <p className="text-sm font-medium flex items-center gap-1">
                <DollarSign size={13} className="text-muted-foreground" />
                ${(task.totalCost || 0).toFixed(2)}
              </p>
            </div>

            {/* Project */}
            {project && (
              <div className="px-4 py-3">
                <p className="text-xs text-muted-foreground mb-0.5">Project</p>
                <Link
                  to={`/projects/${project.id}`}
                  className="text-sm font-medium flex items-center gap-1 hover:underline text-foreground"
                >
                  <FolderKanban size={13} className="text-muted-foreground" />
                  {project.title}
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Dialogs */}
      <Dialog open={showEdit} onOpenChange={setShowEdit}>
        <DialogContent>
          <DialogHeader><DialogTitle>Edit task</DialogTitle></DialogHeader>
          <TaskForm
            task={task}
            projectId={task.projectId}
            onSuccess={() => { setShowEdit(false); fetchTask(); }}
            onCancel={() => setShowEdit(false)}
          />
        </DialogContent>
      </Dialog>

      <Dialog open={showMaterial} onOpenChange={setShowMaterial}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add material</DialogTitle></DialogHeader>
          <MaterialForm onAdd={handleAddMaterial} onCancel={() => setShowMaterial(false)} />
        </DialogContent>
      </Dialog>

      {showEstimator && (
        <MaterialEstimator
          task={task}
          onApply={handleApplyEstimate}
          onClose={() => setShowEstimator(false)}
        />
      )}

      <Dialog open={showAssignee} onOpenChange={setShowAssignee}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add assignee</DialogTitle></DialogHeader>
          <AssigneeForm onAdd={handleAddAssignee} onCancel={() => setShowAssignee(false)} />
        </DialogContent>
      </Dialog>

      <AlertDialog open={showDelete} onOpenChange={setShowDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete task?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete this task and all its materials and assignees.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default TaskDetail;
