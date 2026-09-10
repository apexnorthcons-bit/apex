import { useState } from "react";
import { useAuth } from "../../context/AuthContext";
import useOrgUsers from "../../hooks/useOrgUsers";
import { addOrgMember, removeOrgMember, updateOrgMemberRole } from "../../firebase/organization";
import { ORG_ROLES, ORG_ROLE_CONFIG } from "../../lib/constants";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "../../components/ui/card";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "../../components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "../../components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
  AlertDialogTrigger,
} from "../../components/ui/alert-dialog";
import { UserPlus, Trash2, Pencil, Mail } from "lucide-react";

const RoleBadge = ({ role }) => {
  const config = ORG_ROLE_CONFIG[role];
  if (!config) return null;
  return (
    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${config.className}`}>
      {config.label}
    </span>
  );
};

const AddMemberForm = ({ orgId, addedByName, onDone }) => {
  const [email, setEmail] = useState("");
  const [orgRole, setOrgRole] = useState(ORG_ROLES.STAFF);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleAdd = async () => {
    if (!email.trim()) return;
    setSaving(true);
    setError("");
    try {
      await addOrgMember(orgId, addedByName, { email: email.trim().toLowerCase(), orgRole });
      onDone();
    } catch (err) {
      console.error("addOrgMember failed:", err);
      setError(err?.message || "Could not add member. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label>Email address</Label>
        <Input
          type="email"
          placeholder="colleague@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleAdd()}
        />
        <p className="text-xs text-muted-foreground">
          They will be automatically added to your organisation when they sign in.
        </p>
      </div>
      <div className="space-y-2">
        <Label>Organisation role</Label>
        <Select value={orgRole} onValueChange={setOrgRole}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value={ORG_ROLES.ADMIN}>Admin — full access</SelectItem>
            <SelectItem value={ORG_ROLES.PROJECT_MANAGER}>Manager — manage projects</SelectItem>
            <SelectItem value={ORG_ROLES.STAFF}>Staff — assigned to projects</SelectItem>
            <SelectItem value={ORG_ROLES.CLIENT}>Client — view only</SelectItem>
          </SelectContent>
        </Select>
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
      <Button className="w-full" onClick={handleAdd} disabled={!email.trim() || saving}>
        {saving ? "Adding..." : "Add to organisation"}
      </Button>
    </div>
  );
};

const TeamPage = () => {
  const { user, userDoc } = useAuth();
  const { orgUsers, loading, refetch } = useOrgUsers();
  const [showAdd, setShowAdd] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [editRole, setEditRole] = useState("");
  const [removeError, setRemoveError] = useState("");

  const isAdmin = userDoc?.orgRole === ORG_ROLES.ADMIN;

  const handleUpdateRole = async () => {
    if (!editingUser || !editRole) return;
    try {
      await updateOrgMemberRole(editingUser.uid, editRole);
      setEditingUser(null);
      refetch();
    } catch {
      // error contained
    }
  };

  const handleRemove = async (orgUser) => {
    setRemoveError("");
    try {
      await removeOrgMember(orgUser.email, orgUser.uid || null);
      refetch();
    } catch (err) {
      setRemoveError(err?.message || "Could not remove member.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Team</h1>
          <p className="text-muted-foreground mt-1">
            {orgUsers.length} member{orgUsers.length !== 1 ? "s" : ""} in your organisation
          </p>
        </div>
        {isAdmin && (
          <Button onClick={() => setShowAdd(true)} className="gap-2">
            <UserPlus size={16} />
            <span className="hidden sm:inline">Add member</span>
          </Button>
        )}
      </div>

      {removeError && <p className="text-sm text-destructive">{removeError}</p>}

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading team...</p>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Members</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {orgUsers.map((orgUser) => (
              <div
                key={orgUser.id || orgUser.uid}
                className="flex items-center justify-between rounded-lg border border-border px-4 py-3"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xs font-bold">
                    {(orgUser.name || orgUser.email || "?")[0].toUpperCase()}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium">{orgUser.name || orgUser.email}</p>
                      <RoleBadge role={orgUser.orgRole} />
                      {orgUser._pending && (
                        <span className="text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground">Pending</span>
                      )}
                      {orgUser.id === user?.uid && (
                        <span className="text-xs text-muted-foreground">(you)</span>
                      )}
                    </div>
                    <div className="flex items-center gap-1 mt-0.5">
                      <Mail size={11} className="text-muted-foreground" />
                      <p className="text-xs text-muted-foreground">{orgUser.email}</p>
                    </div>
                  </div>
                </div>

                {isAdmin && orgUser.id !== user?.uid && (orgUser._pending || orgUser.orgRole !== ORG_ROLES.ADMIN) && (
                  <div className="flex items-center gap-1">
                    {!orgUser._pending && (
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => { setEditingUser(orgUser); setEditRole(orgUser.orgRole); }}
                      >
                        <Pencil size={14} />
                      </Button>
                    )}
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button size="icon" variant="ghost" className="text-destructive hover:text-destructive">
                          <Trash2 size={14} />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Remove from organisation?</AlertDialogTitle>
                          <AlertDialogDescription>
                            {orgUser.name || orgUser.email} will lose access to all projects.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction onClick={() => handleRemove(orgUser)}>Remove</AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Add member dialog */}
      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add team member</DialogTitle></DialogHeader>
          <AddMemberForm
            orgId={userDoc?.orgId}
            addedByName={userDoc?.name || user?.displayName}
            onDone={() => { setShowAdd(false); refetch(); }}
          />
        </DialogContent>
      </Dialog>

      {/* Edit role dialog */}
      <Dialog open={!!editingUser} onOpenChange={(open) => !open && setEditingUser(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Change role — {editingUser?.name || editingUser?.email}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <Select value={editRole} onValueChange={setEditRole}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value={ORG_ROLES.ADMIN}>Admin</SelectItem>
                <SelectItem value={ORG_ROLES.PROJECT_MANAGER}>Manager</SelectItem>
                <SelectItem value={ORG_ROLES.STAFF}>Staff</SelectItem>
                <SelectItem value={ORG_ROLES.CLIENT}>Client</SelectItem>
              </SelectContent>
            </Select>
            <Button className="w-full" onClick={handleUpdateRole}>Save</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default TeamPage;
