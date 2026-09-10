import { useState } from "react";
import { createInvitation } from "../../firebase/members";
import { getProject } from "../../firebase/firestore";
import { useAuth } from "../../context/AuthContext";
import {
  ROLES,
  PERMISSIONS,
  PERMISSION_LABELS,
  DEFAULT_WORKER_PERMISSIONS,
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
import { Copy, Check } from "lucide-react";

const InviteMemberDialog = ({ projectId, onDone }) => {
  const { user } = useAuth();
  const [role, setRole] = useState(ROLES.WORKER);
  const [permissions, setPermissions] = useState(DEFAULT_WORKER_PERMISSIONS);
  const [inviteLink, setInviteLink] = useState(null);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);

  const togglePermission = (perm) => {
    setPermissions((prev) =>
      prev.includes(perm) ? prev.filter((p) => p !== perm) : [...prev, perm],
    );
  };

  const handleGenerate = async () => {
    setLoading(true);
    try {
      const token = await createInvitation(projectId, user.uid, {
        role,
        permissions: role === ROLES.CLIENT ? [] : permissions,
      });
      setInviteLink(`${window.location.origin}/invite/${token}`);
    } catch {
      // error handled by keeping loading false
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(inviteLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (inviteLink) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-muted-foreground">
          Share this link with the person you want to invite. It can only be used once.
        </p>
        <div className="flex items-center gap-2">
          <input
            readOnly
            value={inviteLink}
            className="flex-1 text-xs bg-muted rounded px-3 py-2 font-mono border border-border"
          />
          <Button size="sm" variant="outline" className="shrink-0 gap-1" onClick={handleCopy}>
            {copied ? <Check size={14} /> : <Copy size={14} />}
            {copied ? "Copied" : "Copy"}
          </Button>
        </div>
        <Button className="w-full" variant="outline" onClick={onDone}>
          Done
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <Label>Role</Label>
        <Select value={role} onValueChange={setRole}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ROLES.WORKER}>Worker — can act on tasks</SelectItem>
            <SelectItem value={ROLES.CLIENT}>Client — view only</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {role === ROLES.WORKER && (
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

      {role === ROLES.CLIENT && (
        <p className="text-sm text-muted-foreground">
          Clients can view project status, task progress, and photos. They cannot see costs or make any changes.
        </p>
      )}

      <Button className="w-full" onClick={handleGenerate} disabled={loading}>
        {loading ? "Generating..." : "Generate invite link"}
      </Button>
    </div>
  );
};

export default InviteMemberDialog;
