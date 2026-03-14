import { useState } from "react";
import {
  updateTask,
  deleteTask,
  recalculateProjectCost,
} from "../../firebase/firestore";
import { TASK_STATUS } from "../../lib/constants";
import { Card, CardContent, CardHeader } from "../ui/card";
import { Button } from "../ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "../ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "../ui/alert-dialog";
import TaskForm from "./TaskForm";
import MaterialForm from "./MaterialForm";
import LaborForm from "./LaborForm";
import PhotoUpload from "../photos/PhotoUpload";
import PhotoGallery from "../photos/PhotoGallery";
import {
  Pencil,
  Trash2,
  Plus,
  Clock,
  DollarSign,
  Package,
  Users,
  ImagePlus,
  ChevronDown,
} from "lucide-react";

const statusConfig = {
  [TASK_STATUS.TODO]: {
    label: "To Do",
    className: "bg-muted text-muted-foreground",
  },
  [TASK_STATUS.IN_PROGRESS]: {
    label: "In Progress",
    className: "bg-blue-100 text-blue-700",
  },
  [TASK_STATUS.DONE]: {
    label: "Done",
    className: "bg-green-100 text-green-700",
  },
};

const TaskCard = ({ task, projectId, onRefresh }) => {
  const [showEdit, setShowEdit] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [showMaterial, setShowMaterial] = useState(false);
  const [showLabor, setShowLabor] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const status = statusConfig[task.status] || statusConfig[TASK_STATUS.TODO];

  const handleDelete = async () => {
    try {
      await deleteTask(task.id);
      await recalculateProjectCost(projectId);
      onRefresh();
    } catch (err) {
      console.error("Delete task failed:", err);
    }
  };

  const handleAddMaterial = async (material) => {
    const materials = [...(task.materials || []), material];
    const materialsCost = materials.reduce((sum, m) => sum + m.totalCost, 0);
    const laborCost = (task.labor || []).reduce(
      (sum, l) => sum + l.totalCost,
      0,
    );
    const totalCost = materialsCost + laborCost;
    try {
      await updateTask(task.id, { materials, totalCost });
      await recalculateProjectCost(projectId);
      setShowMaterial(false);
      onRefresh();
    } catch (err) {
      console.error("Add material failed:", err);
    }
  };

  const handleAddLabor = async (labor) => {
    const laborList = [...(task.labor || []), labor];
    const laborCost = laborList.reduce((sum, l) => sum + l.totalCost, 0);
    const materialsCost = (task.materials || []).reduce(
      (sum, m) => sum + m.totalCost,
      0,
    );
    const totalCost = materialsCost + laborCost;
    try {
      await updateTask(task.id, { labor: laborList, totalCost });
      await recalculateProjectCost(projectId);
      setShowLabor(false);
      onRefresh();
    } catch (err) {
      console.error("Add labor failed:", err);
    }
  };

  const handleRemoveMaterial = async (materialId) => {
    const materials = task.materials.filter((m) => m.id !== materialId);
    const materialsCost = materials.reduce((sum, m) => sum + m.totalCost, 0);
    const laborCost = (task.labor || []).reduce(
      (sum, l) => sum + l.totalCost,
      0,
    );
    const totalCost = materialsCost + laborCost;
    try {
      await updateTask(task.id, { materials, totalCost });
      await recalculateProjectCost(projectId);
      onRefresh();
    } catch (err) {
      console.error("Remove material failed:", err);
    }
  };

  const handleRemoveLabor = async (laborId) => {
    const labor = task.labor.filter((l) => l.id !== laborId);
    const laborCost = labor.reduce((sum, l) => sum + l.totalCost, 0);
    const materialsCost = (task.materials || []).reduce(
      (sum, m) => sum + m.totalCost,
      0,
    );
    const totalCost = materialsCost + laborCost;
    try {
      await updateTask(task.id, { labor, totalCost });
      await recalculateProjectCost(projectId);
      onRefresh();
    } catch (err) {
      console.error("Remove labor failed:", err);
    }
  };

  return (
    <>
      <Card className="overflow-hidden">
        <div
          className="cursor-pointer select-none"
          onClick={() => setExpanded(!expanded)}
        >
          <CardHeader className="pb-2">
            <div className="flex items-start justify-between">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="font-semibold text-foreground">{task.title}</p>
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full font-medium ${status.className}`}
                  >
                    {status.label}
                  </span>
                </div>
                {task.description && (
                  <p className="text-sm text-muted-foreground mt-1">
                    {task.description}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-1 ml-2">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={(e) => { e.stopPropagation(); setShowEdit(true); }}
                >
                  <Pencil size={14} />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-muted-foreground hover:text-destructive"
                  onClick={(e) => { e.stopPropagation(); setShowDelete(true); }}
                >
                  <Trash2 size={14} />
                </Button>
              </div>
            </div>

            <div className="flex items-center justify-between mt-2">
              <div className="flex items-center gap-4">
                {task.timeEstimate && (
                  <span className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Clock size={12} />
                    {task.timeEstimate}h estimated
                  </span>
                )}
                <span className="flex items-center gap-1 text-xs font-medium text-foreground">
                  <DollarSign size={12} />{(task.totalCost || 0).toFixed(2)}
                </span>
              </div>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                {(task.materials?.length > 0 || task.labor?.length > 0 || task.photos?.length > 0) && (
                  <div className="flex items-center gap-1.5">
                    {task.materials?.length > 0 && (
                      <span className="flex items-center gap-0.5">
                        <Package size={11} />
                        {task.materials.length}
                      </span>
                    )}
                    {task.labor?.length > 0 && (
                      <span className="flex items-center gap-0.5">
                        <Users size={11} />
                        {task.labor.length}
                      </span>
                    )}
                    {task.photos?.length > 0 && (
                      <span className="flex items-center gap-0.5">
                        <ImagePlus size={11} />
                        {task.photos.length}
                      </span>
                    )}
                  </div>
                )}
                <ChevronDown
                  size={14}
                  className={`transition-transform duration-200 ${expanded ? "rotate-180" : ""}`}
                />
              </div>
            </div>
          </CardHeader>
        </div>

        {expanded && (
          <CardContent className="pt-0 space-y-4">
            {/* Materials */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm font-medium flex items-center gap-1">
                  <Package size={14} />
                  Materials
                </p>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 text-xs gap-1"
                  onClick={() => setShowMaterial(true)}
                >
                  <Plus size={12} />
                  Add
                </Button>
              </div>
              {task.materials?.length > 0 ? (
                <div className="space-y-1">
                  {task.materials.map((m) => (
                    <div
                      key={m.id}
                      className="flex items-center justify-between text-sm bg-muted rounded-md px-3 py-1.5"
                    >
                      <span>
                        {m.name} — {m.quantity} {m.unit} @ ${m.unitCost}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="font-medium">
                          ${m.totalCost.toFixed(2)}
                        </span>
                        <button
                          onClick={() => handleRemoveMaterial(m.id)}
                          className="text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">
                  No materials added yet
                </p>
              )}
            </div>

            {/* Labor */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm font-medium flex items-center gap-1">
                  <Users size={14} />
                  Labor
                </p>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 text-xs gap-1"
                  onClick={() => setShowLabor(true)}
                >
                  <Plus size={12} />
                  Add
                </Button>
              </div>
              {task.labor?.length > 0 ? (
                <div className="space-y-1">
                  {task.labor.map((l) => (
                    <div
                      key={l.id}
                      className="flex items-center justify-between text-sm bg-muted rounded-md px-3 py-1.5"
                    >
                      <span>
                        {l.workerName} — {l.hours}h @ ${l.rate}/hr
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="font-medium">
                          ${l.totalCost.toFixed(2)}
                        </span>
                        <button
                          onClick={() => handleRemoveLabor(l.id)}
                          className="text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">
                  No labor added yet
                </p>
              )}
            </div>

            {/* Photos */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm font-medium flex items-center gap-1">
                  <ImagePlus size={14} />
                  Photos
                </p>
                <PhotoUpload
                  folder="tasks"
                  id={task.id}
                  label="Add"
                  onUploaded={async (uploaded) => {
                    const photos = [...(task.photos || []), ...uploaded];
                    await updateTask(task.id, { photos });
                    onRefresh();
                  }}
                />
              </div>
              <PhotoGallery
                photos={task.photos || []}
                onDelete={async (index) => {
                  const photos = task.photos.filter((_, i) => i !== index);
                  await updateTask(task.id, { photos });
                  onRefresh();
                }}
              />
            </div>
          </CardContent>
        )}
      </Card>

      {/* Edit Task Dialog */}
      <Dialog open={showEdit} onOpenChange={setShowEdit}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit task</DialogTitle>
          </DialogHeader>
          <TaskForm
            task={task}
            projectId={projectId}
            onSuccess={() => {
              setShowEdit(false);
              onRefresh();
            }}
            onCancel={() => setShowEdit(false)}
          />
        </DialogContent>
      </Dialog>

      {/* Add Material Dialog */}
      <Dialog open={showMaterial} onOpenChange={setShowMaterial}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add material</DialogTitle>
          </DialogHeader>
          <MaterialForm
            onAdd={handleAddMaterial}
            onCancel={() => setShowMaterial(false)}
          />
        </DialogContent>
      </Dialog>

      {/* Add Labor Dialog */}
      <Dialog open={showLabor} onOpenChange={setShowLabor}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add labor</DialogTitle>
          </DialogHeader>
          <LaborForm
            onAdd={handleAddLabor}
            onCancel={() => setShowLabor(false)}
          />
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={showDelete} onOpenChange={setShowDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete task?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete this task and all its materials and
              labor.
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
    </>
  );
};

export default TaskCard;
