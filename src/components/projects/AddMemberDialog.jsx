import { useState } from "react";
import { addUserToProject } from "../../firebase/members";
import { useAuth } from "../../context/AuthContext";
import useOrgUsers from "../../hooks/useOrgUsers";
import {
  ORG_ROLES,
  ORG_ROLE_CONFIG,
  PERMISSIONS,
  PERMISSION_LABELS,
  DEFAULT_STAFF_PERMISSIONS,
} from "../../lib/constants";
import { Button } from "../ui/button";
import { Label } from "../ui/label";
import { Checkbox } from "../ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";

const AddMemberDialog = ({ projectId, projectTitle, existingMemberIds = [], onDone }) => {
  const { user, userDoc } = useAuth();
  const { orgUsers, loading: usersLoading } = useOrgUsers();
  const [selectedUserId, setSelectedUserId] = useState("");
  const [role, setRole] = useState(ORG_ROLES.STAFF);
  const [permissions, setPermissions] = useState(DEFAULT_STAFF_PERMISSIONS);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Normalise: always use document id as uid
  const normalised = orgUsers.map((u) => ({ ...u, uid: u.id || u.uid }));

  // Only show active (signed-in) org users not already on the project (and not yourself)
  const available = normalised.filter(
    (u) => !u._pending && u.uid && u.uid !== user.uid && !existingMemberIds.includes(u.uid),
  );

  const selectedUser = normalised.find((u) => u.uid === selectedUserId);

  const togglePermission = (perm) =>
    setPermissions((prev) =>
      prev.includes(perm) ? prev.filter((p) => p !== perm) : [...prev, perm],
    );

  const handleAdd = async () => {
    if (!selectedUser) return;
    setSaving(true);
    setError("");
    try {
      await addUserToProject(
        projectId,
        projectTitle,
        userDoc.orgId,
        selectedUser,
        role,
        role === ORG_ROLES.STAFF ? permissions : [],
        userDoc.name || user.displayName,
      );
      onDone();
    } catch (err) {
      setError(err?.message || "Could not add member.");
    } finally {
      setSaving(false);
    }
  };

  if (usersLoading) {
    return <p className="text-sm text-muted-foreground">Loading team members...</p>;
  }

  if (available.length === 0) {
    const hasPending = orgUsers.some((u) => u._pending);
    return (
      <p className="text-sm text-muted-foreground">
        {hasPending
          ? "Some team members are still pending — they need to sign in before they can be added to a project."
          : "All organisation members are already on this project. Add more team members in the Team page."}
      </p>
    );
  }

  return (
    <div className="space-y-5 max-h-[70vh] overflow-y-auto pr-1">
      <div className="space-y-2">
        <Label>Team member</Label>
        <Select value={selectedUserId} onValueChange={setSelectedUserId}>
          <SelectTrigger>
            <SelectValue placeholder="Select a person..." />
          </SelectTrigger>
          <SelectContent>
            {available.map((u) => {
              const roleConf = ORG_ROLE_CONFIG[u.orgRole];
              return (
                <SelectItem key={u.uid} value={u.uid}>
                  <span>{u.name || u.email}</span>
                  {roleConf && (
                    <span className={`ml-2 text-xs px-1.5 py-0.5 rounded-full ${roleConf.className}`}>
                      {roleConf.label}
                    </span>
                  )}
                </SelectItem>
              );
            })}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label>Project role</Label>
        <Select value={role} onValueChange={setRole}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ORG_ROLES.PROJECT_MANAGER}>Manager — full project access</SelectItem>
            <SelectItem value={ORG_ROLES.STAFF}>Staff — task-level permissions</SelectItem>
            <SelectItem value={ORG_ROLES.CLIENT}>Client — view only</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {role === ORG_ROLES.STAFF && (
        <div className="space-y-2">
          <Label>Permissions</Label>
          <div className="space-y-2">
            {Object.values(PERMISSIONS).map((perm) => (
              <div key={perm} className="flex items-center gap-2">
                <Checkbox
                  id={perm}
                  checked={permissions.includes(perm)}
                  onCheckedChange={() => togglePermission(perm)}
                />
                <label htmlFor={perm} className="text-sm cursor-pointer">
                  {PERMISSION_LABELS[perm]}
                </label>
              </div>
            ))}
          </div>
        </div>
      )}

      {role === ORG_ROLES.CLIENT && (
        <p className="text-sm text-muted-foreground">
          Clients see project status, task progress, and photos. No costs or edits.
        </p>
      )}

      <Button
        className="w-full"
        onClick={handleAdd}
        disabled={!selectedUserId || saving}
      >
        {saving ? "Adding..." : "Add to project"}
      </Button>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
};

export default AddMemberDialog;
