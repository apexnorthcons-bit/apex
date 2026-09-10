import { useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { useOrgSettings } from "../../context/OrgSettingsContext";
import { savePageAccess } from "../../firebase/orgSettings";
import {
  ORG_ROLES,
  PAGE_ACCESS_DEFAULTS,
  PAGE_LABELS,
  PAGE_DESCRIPTIONS,
  ACTION_PERMISSIONS,
  PAGE_PERMISSIONS,
} from "../../lib/constants";
import { Button } from "../../components/ui/button";
import { Checkbox } from "../../components/ui/checkbox";

const CONFIGURABLE_ROLES = [
  { key: ORG_ROLES.PROJECT_MANAGER, label: "Manager" },
  { key: ORG_ROLES.STAFF, label: "Staff" },
  { key: ORG_ROLES.CLIENT, label: "Client" },
];

const PermissionRow = ({ permKey, current, onToggle }) => {
  const allowed = current[permKey] ?? [];
  return (
    <div className="py-4 border-b border-border last:border-0">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-medium text-foreground">{PAGE_LABELS[permKey]}</p>
          <p className="text-sm text-muted-foreground mt-0.5">{PAGE_DESCRIPTIONS[permKey]}</p>
        </div>
        <div className="flex items-center gap-6 shrink-0">
          {/* Admin — always on */}
          <label className="flex flex-col items-center gap-1.5 cursor-not-allowed">
            <Checkbox checked disabled />
            <span className="text-xs text-muted-foreground">Admin</span>
          </label>
          {CONFIGURABLE_ROLES.map((r) => (
            <label key={r.key} className="flex flex-col items-center gap-1.5 cursor-pointer">
              <Checkbox
                checked={allowed.includes(r.key)}
                onCheckedChange={() => onToggle(permKey, r.key)}
              />
              <span className="text-xs text-muted-foreground">{r.label}</span>
            </label>
          ))}
        </div>
      </div>
    </div>
  );
};

const Section = ({ title, description, keys, current, onToggle }) => (
  <div className="border border-border rounded-lg overflow-hidden">
    <div className="px-4 py-3 bg-muted/40 border-b border-border">
      <h2 className="text-sm font-semibold text-foreground">{title}</h2>
      {description && <p className="text-xs text-muted-foreground mt-0.5">{description}</p>}
    </div>
    <div className="px-4">
      {keys.map((k) => (
        <PermissionRow key={k} permKey={k} current={current} onToggle={onToggle} />
      ))}
    </div>
  </div>
);

const PermissionsPage = () => {
  const { userDoc } = useAuth();
  const { pageAccess, setPageAccess } = useOrgSettings();
  const [local, setLocal] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const current = local ?? pageAccess;

  const toggle = (page, role) => {
    const prev = local ?? pageAccess;
    const allowed = prev[page] ?? [];
    const updated = allowed.includes(role)
      ? allowed.filter((r) => r !== role)
      : [...allowed, role];
    setLocal({ ...prev, [page]: updated });
    setSaved(false);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await savePageAccess(userDoc.orgId, current);
      setPageAccess(current);
      setLocal(null);
      setSaved(true);
    } finally {
      setSaving(false);
    }
  };

  const handleDiscard = () => {
    setLocal(null);
    setSaved(false);
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Member privileges</h1>
        <p className="text-muted-foreground mt-1 text-sm">
          Control what each role can do. Admin always has full access.
        </p>
      </div>

      <Section
        title="Actions"
        description="Permissions for creating and managing content."
        keys={ACTION_PERMISSIONS.filter((k) => k in PAGE_ACCESS_DEFAULTS)}
        current={current}
        onToggle={toggle}
      />

      <Section
        title="Page access"
        description="Which sections each role can navigate to."
        keys={PAGE_PERMISSIONS.filter((k) => k in PAGE_ACCESS_DEFAULTS)}
        current={current}
        onToggle={toggle}
      />

      <div className="flex items-center gap-3 pt-2">
        <Button onClick={handleSave} disabled={saving || !local}>
          {saving ? "Saving…" : "Save changes"}
        </Button>
        {local && (
          <Button variant="ghost" onClick={handleDiscard} disabled={saving}>
            Discard
          </Button>
        )}
        {saved && !local && (
          <span className="text-sm text-muted-foreground">Changes saved</span>
        )}
      </div>
    </div>
  );
};

export default PermissionsPage;
