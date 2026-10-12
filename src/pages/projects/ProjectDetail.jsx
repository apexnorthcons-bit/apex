import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { PermissionProvider, usePermission } from "../../context/PermissionContext";
import { getProject, updateProject, getProfile, reorderTasks } from "../../firebase/firestore";
import ProjectForm from "../../components/projects/ProjectForm";
import TaskReorderList from "../../components/tasks/TaskReorderList";
import TaskForm from "../../components/tasks/TaskForm";
import MembersTab from "../../components/projects/MembersTab";
import ShareClientDialog from "../../components/projects/ShareClientDialog";
import ShowcaseDialog from "../../components/projects/ShowcaseDialog";
import ProjectFeed from "../../components/projects/ProjectFeed";
import ProjectTracker from "../../components/projects/ProjectTracker";
import useTasks from "../../hooks/useTasks";
import useProjectMembers from "../../hooks/useProjectMembers";
import PhotoUpload from "../../components/photos/PhotoUpload";
import PhotoGallery from "../../components/photos/PhotoGallery";
import { Button } from "../../components/ui/button";
import { generateQuotePDF } from "../../lib/generateQuotePDF";
import { FileDown } from "lucide-react";
import {
  Card, CardContent, CardHeader, CardTitle,
} from "../../components/ui/card";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "../../components/ui/dialog";
import {
  Tabs, TabsContent, TabsList, TabsTrigger,
} from "../../components/ui/tabs";
import {
  ArrowLeft, Pencil, User, Calendar, DollarSign, Zap, Plus, Users, Share2, Globe,
} from "lucide-react";
import {
  PROJECT_STATUS, PROJECT_STATUS_CONFIG, ORG_ROLES, PERMISSIONS, MANAGER_ROLES,
} from "../../lib/constants";

// ─── Inner content — consumes PermissionContext ───────────

const ProjectDetailContent = ({ project, profile, fetchProject }) => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isOwner, role, can, membership } = usePermission();
  const [showEdit, setShowEdit] = useState(false);
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [showShare, setShowShare] = useState(false);
  const [showShowcase, setShowShowcase] = useState(false);
  const { tasks, loading: tasksLoading, refetch: refetchTasks } = useTasks(id);
  const { members } = useProjectMembers(id);

  const canManage = isOwner || MANAGER_ROLES.includes(role);
  const canPostUpdate = isOwner || membership?.status === "active";

  // Clients see a stripped-down read-only view
  if (role === ORG_ROLES.CLIENT) {
    return (
      <ProjectTracker
        project={project}
        tasks={tasks}
        members={members.filter((m) => m.status === "active")}
      />
    );
  }

  const status =
    PROJECT_STATUS_CONFIG[project.status] || PROJECT_STATUS_CONFIG[PROJECT_STATUS.DRAFT];

  const handleActivate = async () => {
    try {
      await updateProject(id, { status: PROJECT_STATUS.ACTIVE });
      fetchProject();
    } catch {
      // error contained
    }
  };

  const handleExportQuote = async () => {
    await generateQuotePDF({ project, customer: null, tasks, profile });
  };

  const handleReorder = async (orderedIds) => {
    try {
      await reorderTasks(orderedIds);
      refetchTasks();
    } catch {
      refetchTasks(); // fall back to server order on failure
    }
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
              <h1 className="text-2xl font-bold text-foreground">{project.title}</h1>
              <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${status.className}`}>
                {status.label}
              </span>
            </div>
            <p className="text-muted-foreground text-sm mt-0.5">{project.customerName}</p>
          </div>
        </div>

        {canManage && (
          <div className="flex items-center gap-2 flex-wrap pl-11 sm:pl-0">
            {isOwner && project.status === PROJECT_STATUS.DRAFT && (
              <Button variant="outline" className="gap-2" onClick={handleActivate}>
                <Zap size={14} />
                <span className="hidden sm:inline">Activate project</span>
              </Button>
            )}
            {isOwner && (
              <Button variant="outline" className="gap-2" onClick={() => setShowEdit(true)}>
                <Pencil size={14} />
                <span className="hidden sm:inline">Edit</span>
              </Button>
            )}
            {isOwner && (
              <Button
                variant={project.sharePublic ? "default" : "outline"}
                className="gap-2"
                onClick={() => setShowShare(true)}
              >
                <Share2 size={14} />
                <span className="hidden sm:inline">
                  {project.sharePublic ? "Shared" : "Share"}
                </span>
              </Button>
            )}
            {isOwner && (
              <Button variant="outline" className="gap-2" onClick={() => setShowShowcase(true)}>
                <Globe size={14} />
                <span className="hidden sm:inline">Website</span>
              </Button>
            )}
            {isOwner && (
              <Button variant="outline" className="gap-2" onClick={handleExportQuote}>
                <FileDown size={14} />
                <span className="hidden sm:inline">Export quote</span>
              </Button>
            )}
          </div>
        )}
      </div>

      {/* Detail cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="flex items-center gap-3 py-4">
            <User size={18} className="text-muted-foreground" />
            <div>
              <p className="text-xs text-muted-foreground">Customer</p>
              <p className="font-medium text-sm">{project.customerName || "—"}</p>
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
        {(isOwner || can(PERMISSIONS.VIEW_COSTS)) && (
          <Card>
            <CardContent className="flex items-center gap-3 py-4">
              <DollarSign size={18} className="text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">Total cost</p>
                <p className="font-medium text-sm">${(project.totalCost || 0).toFixed(2)}</p>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {project.description && (
        <Card>
          <CardHeader><CardTitle className="text-base">Description</CardTitle></CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">{project.description}</p>
          </CardContent>
        </Card>
      )}

      {/* Tabs: Updates | Tasks | Photos | Members */}
      <Tabs defaultValue="updates" className="flex-col">
        <TabsList>
          <TabsTrigger value="updates">Updates</TabsTrigger>
          <TabsTrigger value="tasks">Tasks ({tasks.length})</TabsTrigger>
          <TabsTrigger value="photos">Photos ({(project.photos || []).length})</TabsTrigger>
          {canManage && <TabsTrigger value="members"><Users size={14} className="mr-1" />Members</TabsTrigger>}
        </TabsList>

        <TabsContent value="updates" className="mt-4">
          <ProjectFeed projectId={id} canPost={canPostUpdate} />
        </TabsContent>

        <TabsContent value="tasks" className="mt-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-base">Tasks</CardTitle>
              {isOwner && (
                <Button size="sm" className="gap-1" onClick={() => setShowTaskForm(true)}>
                  <Plus size={14} />
                  Add task
                </Button>
              )}
            </CardHeader>
            <CardContent className="p-0">
              {tasksLoading ? (
                <p className="text-sm text-muted-foreground px-6 py-4">Loading tasks...</p>
              ) : tasks.length === 0 ? (
                <p className="text-sm text-muted-foreground px-6 py-4">No tasks yet.</p>
              ) : (
                <TaskReorderList
                  tasks={tasks}
                  canReorder={isOwner}
                  onReorder={handleReorder}
                />
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="photos" className="mt-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-base">
                Photos ({(project.photos || []).length})
              </CardTitle>
              {(isOwner || can(PERMISSIONS.ADD_PHOTOS)) && (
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
              )}
            </CardHeader>
            <CardContent>
              <PhotoGallery
                photos={project.photos || []}
                onDelete={
                  isOwner
                    ? async (index) => {
                        const photos = project.photos.filter((_, i) => i !== index);
                        await updateProject(id, { photos });
                        fetchProject();
                      }
                    : undefined
                }
              />
            </CardContent>
          </Card>
        </TabsContent>

        {canManage && (
          <TabsContent value="members" className="mt-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Team members</CardTitle>
              </CardHeader>
              <CardContent>
                <MembersTab projectId={id} projectTitle={project.title} />
              </CardContent>
            </Card>
          </TabsContent>
        )}
      </Tabs>

      {/* Dialogs */}
      <Dialog open={showTaskForm} onOpenChange={setShowTaskForm}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add task</DialogTitle></DialogHeader>
          <TaskForm
            projectId={id}
            onSuccess={() => { setShowTaskForm(false); refetchTasks(); }}
            onCancel={() => setShowTaskForm(false)}
          />
        </DialogContent>
      </Dialog>

      <ShareClientDialog
        open={showShare}
        onOpenChange={setShowShare}
        project={project}
        onChange={fetchProject}
      />

      <ShowcaseDialog
        open={showShowcase}
        onOpenChange={setShowShowcase}
        project={project}
        tasks={tasks}
      />

      <Dialog open={showEdit} onOpenChange={setShowEdit}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Edit project</DialogTitle></DialogHeader>
          <ProjectForm
            project={project}
            onSuccess={() => { setShowEdit(false); fetchProject(); }}
            onCancel={() => setShowEdit(false)}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
};

// ─── Shell — loads project, boots PermissionProvider ─────

const ProjectDetail = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const [project, setProject] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchProject = async () => {
    try {
      const data = await getProject(id);
      setProject(data);
    } catch {
      // not-found state handled below
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProject();
    getProfile(user.uid).then(setProfile).catch(() => {});
  }, [id, user.uid]);

  if (loading) return <div className="text-muted-foreground text-sm">Loading...</div>;
  if (!project) return <div className="text-muted-foreground text-sm">Project not found.</div>;

  return (
    <PermissionProvider projectId={id} ownerId={project.userId}>
      <ProjectDetailContent
        project={project}
        profile={profile}
        fetchProject={fetchProject}
      />
    </PermissionProvider>
  );
};

export default ProjectDetail;
