import { useState, useEffect, useRef } from "react";
import { useAuth } from "../context/AuthContext";
import { getProfile, saveProfile } from "../firebase/firestore";
import { uploadLogo, deleteLogo } from "../firebase/storage";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import {
  Building2,
  Phone,
  Receipt,
  Save,
  Pencil,
  X,
  ImagePlus,
  Trash2,
  Loader2,
  ImageIcon,
} from "lucide-react";

const SECTIONS = [
  {
    key: "business",
    title: "Business",
    icon: Building2,
    fields: [
      { name: "businessName", label: "Business name", placeholder: "Acme Construction" },
      { name: "abn", label: "ABN / Business number", placeholder: "12 345 678 901" },
      { name: "website", label: "Website", placeholder: "https://example.com" },
    ],
  },
  {
    key: "contact",
    title: "Contact",
    icon: Phone,
    fields: [
      { name: "contactName", label: "Contact name", placeholder: "Jane Smith" },
      { name: "email", label: "Email", placeholder: "jane@example.com" },
      { name: "phone", label: "Phone", placeholder: "+1 555 000 0000" },
      { name: "address", label: "Address", placeholder: "123 Main St, City, State" },
    ],
  },
  {
    key: "tax",
    title: "Tax details",
    icon: Receipt,
    fields: [
      { name: "taxNumber", label: "Tax / VAT number", placeholder: "GB123456789" },
      { name: "taxRate", label: "Default tax rate (%)", placeholder: "10", type: "number" },
      { name: "bankName", label: "Bank name", placeholder: "First National Bank" },
      { name: "bsb", label: "BSB / Routing number", placeholder: "062-000" },
      { name: "accountNumber", label: "Account number", placeholder: "•••• 1234" },
    ],
  },
];

// Compress image to base64 using canvas (avoids CORS when used in PDF)
function compressToBase64(file, maxW = 400, maxH = 200, quality = 0.85) {
  return new Promise((resolve) => {
    const blobUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(blobUrl);
      const ratio = Math.min(maxW / img.width, maxH / img.height, 1);
      const w = Math.round(img.width * ratio);
      const h = Math.round(img.height * ratio);
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      canvas.getContext("2d").drawImage(img, 0, 0, w, h);
      resolve(canvas.toDataURL("image/jpeg", quality));
    };
    img.onerror = () => resolve(null);
    img.src = blobUrl;
  });
}

// ── Logo Card ────────────────────────────────────────────────
const LogoCard = ({ profile, onProfileUpdate }) => {
  const { user } = useAuth();
  const fileInputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Only image files are allowed.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("File size must be under 5 MB.");
      return;
    }

    setError("");
    setUploading(true);

    try {
      // Delete old logo from storage if one exists
      if (profile.logoPath) {
        await deleteLogo(profile.logoPath).catch(() => {});
      }

      // Run upload + base64 compression in parallel
      const [{ url, path }, logoBase64] = await Promise.all([
        uploadLogo(user.uid, file, setProgress),
        compressToBase64(file),
      ]);
      const updated = { ...profile, logoUrl: url, logoPath: path, logoBase64 };
      await saveProfile(user.uid, updated);
      onProfileUpdate(updated);
    } catch (err) {
      console.error("Logo upload failed:", err);
      setError("Upload failed. Please try again.");
    } finally {
      setUploading(false);
      setProgress(0);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleDelete = async () => {
    if (!profile.logoPath) return;
    setDeleting(true);
    try {
      await deleteLogo(profile.logoPath);
      const updated = { ...profile, logoUrl: "", logoPath: "", logoBase64: "" };
      await saveProfile(user.uid, updated);
      onProfileUpdate(updated);
    } catch (err) {
      console.error("Logo delete failed:", err);
      setError("Delete failed. Please try again.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-3">
        <div className="flex items-center gap-2">
          <ImageIcon size={16} className="text-muted-foreground" />
          <CardTitle className="text-base">Business logo</CardTitle>
        </div>
        <p className="text-xs text-muted-foreground">Used on quotes & invoices</p>
      </CardHeader>
      <CardContent>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleFile}
        />

        {profile.logoUrl ? (
          <div className="flex items-start gap-4">
            {/* Logo preview */}
            <div className="w-32 h-20 rounded-md border border-border bg-muted flex items-center justify-center overflow-hidden shrink-0">
              <img
                src={profile.logoUrl}
                alt="Business logo"
                className="max-w-full max-h-full object-contain p-1"
              />
            </div>
            {/* Actions */}
            <div className="flex flex-col gap-2">
              <Button
                variant="outline"
                size="sm"
                className="gap-2"
                disabled={uploading || deleting}
                onClick={() => fileInputRef.current?.click()}
              >
                {uploading ? (
                  <>
                    <Loader2 size={13} className="animate-spin" />
                    Uploading {progress}%
                  </>
                ) : (
                  <>
                    <ImagePlus size={13} />
                    Replace logo
                  </>
                )}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="gap-2 text-destructive hover:text-destructive"
                disabled={uploading || deleting}
                onClick={handleDelete}
              >
                {deleting ? (
                  <Loader2 size={13} className="animate-spin" />
                ) : (
                  <Trash2 size={13} />
                )}
                {deleting ? "Deleting…" : "Remove logo"}
              </Button>
            </div>
          </div>
        ) : (
          /* Upload zone */
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            className="w-full border-2 border-dashed border-border rounded-md py-8 flex flex-col items-center gap-2 text-muted-foreground hover:border-primary hover:text-primary transition-colors disabled:opacity-50"
          >
            {uploading ? (
              <>
                <Loader2 size={22} className="animate-spin" />
                <span className="text-sm">Uploading… {progress}%</span>
              </>
            ) : (
              <>
                <ImagePlus size={22} />
                <span className="text-sm font-medium">Click to upload logo</span>
                <span className="text-xs">PNG, JPG, SVG · max 5 MB</span>
              </>
            )}
          </button>
        )}

        {error && <p className="text-xs text-destructive mt-2">{error}</p>}
      </CardContent>
    </Card>
  );
};

// ── Section Card ─────────────────────────────────────────────
const ProfileSection = ({ section, values, editing, onEdit, onCancel, onChange, onSave, saving }) => {
  const Icon = section.icon;
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-3">
        <div className="flex items-center gap-2">
          <Icon size={16} className="text-muted-foreground" />
          <CardTitle className="text-base">{section.title}</CardTitle>
        </div>
        {editing ? (
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon-sm" onClick={onCancel}>
              <X size={14} />
            </Button>
            <Button size="sm" className="gap-1" onClick={onSave} disabled={saving}>
              <Save size={13} />
              {saving ? "Saving…" : "Save"}
            </Button>
          </div>
        ) : (
          <Button variant="ghost" size="icon-sm" onClick={onEdit}>
            <Pencil size={14} />
          </Button>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        {section.fields.map((field) => (
          <div key={field.name} className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">{field.label}</Label>
            {editing ? (
              <Input
                type={field.type || "text"}
                placeholder={field.placeholder}
                value={values[field.name] || ""}
                onChange={(e) => onChange(field.name, e.target.value)}
                className="h-9"
              />
            ) : (
              <p className="text-sm text-foreground min-h-[1.5rem]">
                {values[field.name] || (
                  <span className="text-muted-foreground italic">Not set</span>
                )}
              </p>
            )}
          </div>
        ))}
      </CardContent>
    </Card>
  );
};

// ── Page ─────────────────────────────────────────────────────
const Profile = () => {
  const { user } = useAuth();
  const [profile, setProfile] = useState({});
  const [drafts, setDrafts] = useState({});
  const [editingSection, setEditingSection] = useState(null);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await getProfile(user.uid);
        if (data) setProfile(data);
      } catch (err) {
        console.error("Failed to load profile:", err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [user.uid]);

  const handleEdit = (sectionKey) => {
    setDrafts({ ...profile });
    setEditingSection(sectionKey);
  };

  const handleCancel = () => {
    setEditingSection(null);
    setDrafts({});
  };

  const handleChange = (field, value) => {
    setDrafts((prev) => ({ ...prev, [field]: value }));
  };

  const handleSave = async (sectionKey) => {
    setSaving(true);
    try {
      const section = SECTIONS.find((s) => s.key === sectionKey);
      const patch = {};
      section.fields.forEach((f) => {
        patch[f.name] = drafts[f.name] ?? profile[f.name] ?? "";
      });
      const updated = { ...profile, ...patch };
      await saveProfile(user.uid, updated);
      setProfile(updated);
      setEditingSection(null);
    } catch (err) {
      console.error("Save failed:", err);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="text-muted-foreground text-sm">Loading…</div>;

  return (
    <div className="space-y-6 max-w-2xl">
      {/* Header */}
      <div className="flex items-center gap-4">
        <div className="w-14 h-14 rounded-full bg-primary flex items-center justify-center text-primary-foreground text-xl font-bold shrink-0">
          {(user?.displayName || user?.email || "U")[0].toUpperCase()}
        </div>
        <div>
          <h1 className="text-2xl font-bold text-foreground">
            {profile.businessName || user?.displayName || "Your profile"}
          </h1>
          <p className="text-muted-foreground text-sm mt-0.5">{user?.email}</p>
        </div>
      </div>

      {/* Logo */}
      <LogoCard profile={profile} onProfileUpdate={setProfile} />

      {/* Info sections */}
      {SECTIONS.map((section) => (
        <ProfileSection
          key={section.key}
          section={section}
          values={editingSection === section.key ? drafts : profile}
          editing={editingSection === section.key}
          onEdit={() => handleEdit(section.key)}
          onCancel={handleCancel}
          onChange={handleChange}
          onSave={() => handleSave(section.key)}
          saving={saving}
        />
      ))}
    </div>
  );
};

export default Profile;
