import { useEffect, useMemo, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { getShowcase, saveShowcase, unpublishShowcase } from "../../firebase/showcase";
import { SHOWCASE_CATEGORIES, SHOWCASE_MAX_PHOTOS } from "../../lib/constants";
import ShowcasePhotoPicker from "./ShowcasePhotoPicker";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from "../ui/dialog";
import { Loader2 } from "lucide-react";

const EMPTY = { title: "", area: "", category: "bathroom", summary: "" };
const inputClass =
  "w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring";

const ShowcaseDialog = ({ open, onOpenChange, project, tasks }) => {
  const { user } = useAuth();
  const [form, setForm] = useState(EMPTY);
  const [selected, setSelected] = useState([]); // photo urls, in display order
  const [published, setPublished] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const photos = useMemo(() => {
    const all = [...(project.photos || []), ...tasks.flatMap((t) => t.photos || [])];
    return all.filter((p, i) => p.url && all.findIndex((q) => q.url === p.url) === i);
  }, [project.photos, tasks]);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    setError("");
    getShowcase(project.id)
      .then((saved) => {
        setForm(saved ? { ...EMPTY, ...saved } : { ...EMPTY, title: project.title || "" });
        setSelected(saved ? saved.photos.map((p) => p.source) : []);
        setPublished(!!saved?.published);
      })
      .catch(() => setError("Couldn't load the website listing."))
      .finally(() => setLoading(false));
  }, [open, project.id, project.title]);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const togglePhoto = (url) =>
    setSelected((cur) =>
      cur.includes(url)
        ? cur.filter((u) => u !== url)
        : cur.length < SHOWCASE_MAX_PHOTOS ? [...cur, url] : cur,
    );

  const handlePublish = async () => {
    if (!form.title.trim()) return setError("Add a title.");
    if (selected.length === 0) return setError("Pick at least one photo.");
    setBusy(true);
    setError("");
    try {
      const byUrl = new Map(photos.map((p) => [p.url, p]));
      await saveShowcase(project.id, user.uid, {
        published: true,
        title: form.title.trim(),
        area: form.area.trim(),
        category: form.category,
        summary: form.summary.trim(),
        photos: selected
          .filter((u) => byUrl.has(u))
          .map((u) => ({ url: byUrl.get(u).webUrl || u, source: u })),
      });
      setPublished(true);
      onOpenChange(false);
    } catch {
      setError("Couldn't publish. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const handleUnpublish = async () => {
    setBusy(true);
    try {
      await unpublishShowcase(project.id);
      setPublished(false);
      onOpenChange(false);
    } catch {
      setError("Couldn't remove it. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Show on website</DialogTitle>
          <DialogDescription>
            Adds this project to "Recent work" on homefixtoronto.ca. Anyone can see it, so
            leave out client names and street addresses.
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="flex justify-center py-10"><Loader2 className="animate-spin" /></div>
        ) : (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="sc-title">Title</Label>
              <Input id="sc-title" maxLength={80} value={form.title} onChange={set("title")}
                placeholder="Walk-in shower conversion" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="sc-area">Area</Label>
                <Input id="sc-area" maxLength={40} value={form.area} onChange={set("area")}
                  placeholder="Leslieville" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="sc-category">Type</Label>
                <select id="sc-category" value={form.category} onChange={set("category")} className={inputClass}>
                  {Object.entries(SHOWCASE_CATEGORIES).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="sc-summary">Short description</Label>
              <textarea id="sc-summary" rows={3} maxLength={400} value={form.summary}
                onChange={set("summary")} className={`${inputClass} resize-none`}
                placeholder="Replaced a dated tub with a curbless tiled shower and linear drain." />
            </div>
            <div className="space-y-1.5">
              <Label>Photos <span className="text-muted-foreground font-normal">
                ({selected.length}/{SHOWCASE_MAX_PHOTOS}, first is the cover)</span></Label>
              <ShowcasePhotoPicker photos={photos} selected={selected} onToggle={togglePhoto} />
            </div>

            {error && <p className="text-sm text-destructive">{error}</p>}

            <div className="flex items-center justify-between gap-2 pt-2">
              {published ? (
                <Button type="button" variant="ghost" onClick={handleUnpublish} disabled={busy}>
                  Remove from website
                </Button>
              ) : <span />}
              <Button type="button" onClick={handlePublish} disabled={busy} className="gap-2">
                {busy && <Loader2 size={14} className="animate-spin" />}
                {published ? "Save changes" : "Publish"}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default ShowcaseDialog;
