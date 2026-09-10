import { useState } from "react";
import useProjectMembers from "../../hooks/useProjectMembers";
import AddMemberDialog from "./AddMemberDialog";
import { removeMember } from "../../firebase/members";
import { ORG_ROLES, ORG_ROLE_CONFIG } from "../../lib/constants";
import { Button } from "../ui/button";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "../ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
  AlertDialogTrigger,
} from "../ui/alert-dialog";
import { UserPlus, Trash2, Clock } from "lucide-react";

const RoleBadge = ({ role }) => {
  const config = ORG_ROLE_CONFIG[role];
  if (!config) return null;
  return (
    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${config.className}`}>
      {config.label}
    </span>
  );
};

const MembersTab = ({ projectId, projectTitle }) => {
  const { members, loading, refetch } = useProjectMembers(projectId);
  const [showAdd, setShowAdd] = useState(false);

  const activeMembers = members.filter((m) => m.status === "active");
  const pendingMembers = members.filter((m) => m.status === "pending");
  const existingMemberIds = members.map((m) => m.userId);

  if (loading) return <p className="text-sm text-muted-foreground">Loading members...</p>;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{activeMembers.length} active member{activeMembers.length !== 1 ? "s" : ""}</p>
        <Button size="sm" className="gap-1" onClick={() => setShowAdd(true)}>
          <UserPlus size={14} />
          Add member
        </Button>
      </div>

      {/* Active members */}
      {activeMembers.length > 0 && (
        <div className="space-y-2">
          {activeMembers.map((member) => (
            <div key={member.id} className="flex items-center justify-between rounded-lg border border-border px-4 py-3">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-medium">{member.name || member.email}</span>
                  <RoleBadge role={member.role} />
                </div>
                <p className="text-xs text-muted-foreground">{member.email}</p>
                {member.role === ORG_ROLES.STAFF && member.permissions?.length > 0 && (
                  <p className="text-xs text-muted-foreground">{member.permissions.length} permission{member.permissions.length !== 1 ? "s" : ""}</p>
                )}
              </div>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button size="icon" variant="ghost" className="text-destructive hover:text-destructive">
                    <Trash2 size={14} />
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Remove member?</AlertDialogTitle>
                    <AlertDialogDescription>
                      {member.name || member.email} will lose access to this project.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={async () => { await removeMember(projectId, member.userId); refetch(); }}>
                      Remove
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          ))}
        </div>
      )}

      {/* Pending invites */}
      {pendingMembers.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Awaiting acceptance</p>
          {pendingMembers.map((member) => (
            <div key={member.id} className="flex items-center justify-between rounded-lg border border-dashed border-border px-4 py-3">
              <div className="flex items-center gap-2">
                <Clock size={14} className="text-muted-foreground" />
                <span className="text-sm">{member.name || member.email}</span>
                <RoleBadge role={member.role} />
              </div>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button size="icon" variant="ghost" className="text-destructive hover:text-destructive">
                    <Trash2 size={14} />
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Cancel invite?</AlertDialogTitle>
                    <AlertDialogDescription>
                      The pending invite for {member.name || member.email} will be cancelled.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={async () => { await removeMember(projectId, member.userId); refetch(); }}>
                      Cancel invite
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          ))}
        </div>
      )}

      {activeMembers.length === 0 && pendingMembers.length === 0 && (
        <p className="text-sm text-muted-foreground">No team members yet. Add someone from your organisation.</p>
      )}

      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add team member</DialogTitle></DialogHeader>
          <AddMemberDialog
            projectId={projectId}
            projectTitle={projectTitle}
            existingMemberIds={existingMemberIds}
            onDone={() => { setShowAdd(false); refetch(); }}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default MembersTab;
