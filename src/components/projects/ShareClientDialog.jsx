import { useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { createShare, revokeShare } from "../../firebase/publicShare";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from "../ui/dialog";
import { Check, Copy, Link2, Loader2 } from "lucide-react";

const ShareClientDialog = ({ open, onOpenChange, project, onChange }) => {
  const { user } = useAuth();
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  const shareUrl =
    project.sharePublic && project.shareToken
      ? `${window.location.origin}/p/${project.shareToken}`
      : null;

  const handleCreate = async () => {
    setBusy(true);
    try {
      await createShare(project, user.uid);
      await onChange?.();
    } finally {
      setBusy(false);
    }
  };

  const handleRevoke = async () => {
    setBusy(true);
    try {
      await revokeShare(project);
      await onChange?.();
    } finally {
      setBusy(false);
    }
  };

  const handleCopy = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // clipboard blocked — user can select the field manually
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Share with client</DialogTitle>
          <DialogDescription>
            Anyone with this link can view a read-only progress page — description, timeline, team,
            task status and photos. Costs and internal notes are never shown.
          </DialogDescription>
        </DialogHeader>

        {shareUrl ? (
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Input readOnly value={shareUrl} className="text-sm" onFocus={(e) => e.target.select()} />
              <Button type="button" variant="outline" size="icon" onClick={handleCopy}>
                {copied ? <Check size={15} /> : <Copy size={15} />}
              </Button>
            </div>
            <div className="flex items-center justify-between">
              <p className="text-xs text-muted-foreground">Link is active</p>
              <Button type="button" variant="ghost" size="sm" onClick={handleRevoke} disabled={busy}>
                {busy ? <Loader2 size={14} className="animate-spin" /> : "Turn off link"}
              </Button>
            </div>
          </div>
        ) : (
          <Button type="button" className="gap-2" onClick={handleCreate} disabled={busy}>
            {busy ? <Loader2 size={14} className="animate-spin" /> : <Link2 size={14} />}
            Create share link
          </Button>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default ShareClientDialog;
