import { useState } from "react";
import { useAuth } from "../../context/AuthContext";
import useCatalog from "../../hooks/useCatalog";
import { createCatalogItem, updateCatalogItem, deleteCatalogItem } from "../../firebase/catalog";
import { seedStarterCatalog } from "../../lib/seedCatalog";
import { MATERIAL_CATEGORY_CONFIG } from "../../lib/constants";
import CatalogItemForm from "../../components/materials/CatalogItemForm";
import { Button } from "../../components/ui/button";
import { Card, CardContent } from "../../components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "../../components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "../../components/ui/alert-dialog";
import { Boxes, Plus, Pencil, Trash2, RefreshCw, AlertTriangle } from "lucide-react";

const priceAge = (ts) => {
  const ms = ts?.seconds ? ts.seconds * 1000 : 0;
  if (!ms) return "—";
  const days = Math.round((Date.now() - ms) / 86_400_000);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 45) return `${days} days ago`;
  return new Date(ms).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
};

const CatalogPage = () => {
  const { user, userDoc } = useAuth();
  const { items, loading, refetch } = useCatalog();
  const [editing, setEditing] = useState(null); // null | 'new' | item
  const [deleteItem, setDeleteItem] = useState(null);
  const [seeding, setSeeding] = useState(false);

  const handleSeed = async () => {
    setSeeding(true);
    try {
      await seedStarterCatalog(userDoc.orgId, user.uid);
      refetch();
    } finally {
      setSeeding(false);
    }
  };

  const handleSubmit = async (data) => {
    if (editing === "new") {
      await createCatalogItem(userDoc.orgId, user.uid, data);
    } else {
      await updateCatalogItem(editing.id, data, editing.unitCost);
    }
    setEditing(null);
    refetch();
  };

  const handleDelete = async () => {
    try {
      await deleteCatalogItem(deleteItem.id);
      refetch();
    } finally {
      setDeleteItem(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Boxes size={20} className="text-muted-foreground" />
          <div>
            <h1 className="text-xl font-bold text-foreground">Materials catalog</h1>
            <p className="text-sm text-muted-foreground">
              Prices used by the material estimator. Keep costs current.
            </p>
          </div>
        </div>
        <Button className="gap-2" onClick={() => setEditing("new")}>
          <Plus size={16} />
          <span className="hidden sm:inline">Add material</span>
        </Button>
      </div>

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading catalog…</p>
      ) : items.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-16 text-center">
            <div className="flex size-14 items-center justify-center rounded-full bg-muted">
              <Boxes size={24} className="text-muted-foreground" />
            </div>
            <p className="font-semibold text-foreground">No materials yet</p>
            <p className="max-w-sm text-sm text-muted-foreground">
              Add the materials you buy regularly with their coverage and current price. The
              estimator uses this list to work out quantities.
            </p>
            <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
              <Button className="gap-2" onClick={() => setEditing("new")}>
                <Plus size={15} />
                Add your first material
              </Button>
              <Button variant="outline" onClick={handleSeed} disabled={seeding}>
                {seeding ? "Loading…" : "Load starter catalog"}
              </Button>
            </div>
            <p className="max-w-sm text-xs text-muted-foreground">
              The starter catalog has 18 common materials with standard coverage values. A few
              carry a live Home Depot Canada link; add links to the rest so the daily refresh
              keeps their prices current.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-4 py-2.5 font-semibold">Material</th>
                <th className="px-4 py-2.5 font-semibold">Category</th>
                <th className="px-4 py-2.5 font-semibold">Sold as</th>
                <th className="px-4 py-2.5 text-right font-semibold">Unit cost</th>
                <th className="px-4 py-2.5 font-semibold">Price updated</th>
                <th className="px-4 py-2.5" />
              </tr>
            </thead>
            <tbody>
              {items.map((it) => {
                const cat = MATERIAL_CATEGORY_CONFIG[it.category];
                return (
                  <tr key={it.id} className="border-b border-border last:border-0 hover:bg-accent/30">
                    <td className="px-4 py-2.5 font-medium text-foreground">
                      <span className="flex items-center gap-1.5">
                        {it.name}
                        {it.sourceUrl && (
                          <a
                            href={it.sourceUrl}
                            target="_blank"
                            rel="noreferrer"
                            title="Home Depot Canada — price auto-refreshed daily"
                            className="text-muted-foreground hover:text-primary"
                          >
                            <RefreshCw size={12} />
                          </a>
                        )}
                        {it.priceError && (
                          <span title={`Last refresh failed: ${it.priceError}`}>
                            <AlertTriangle size={12} className="text-amber-500" />
                          </span>
                        )}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-muted-foreground">{cat?.label || "Other"}</td>
                    <td className="px-4 py-2.5 text-muted-foreground">
                      {it.purchaseUnit} · {it.coverage} sq ft
                    </td>
                    <td className="px-4 py-2.5 text-right font-medium tabular-nums text-foreground">
                      ${Number(it.unitCost).toFixed(2)}
                    </td>
                    <td className="px-4 py-2.5 text-muted-foreground">
                      {priceAge(it.costUpdatedAt)}
                      {it.sourceUrl && <span className="ml-1.5 text-xs text-primary">auto</span>}
                    </td>
                    <td className="px-4 py-2.5">
                      <div className="flex justify-end gap-1">
                        <button
                          onClick={() => setEditing(it)}
                          className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
                          aria-label="Edit"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          onClick={() => setDeleteItem(it)}
                          className="rounded p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                          aria-label="Delete"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Dialog open={editing !== null} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing === "new" ? "Add material" : "Edit material"}</DialogTitle>
          </DialogHeader>
          {editing !== null && (
            <CatalogItemForm
              item={editing === "new" ? null : editing}
              onSubmit={handleSubmit}
              onCancel={() => setEditing(null)}
            />
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteItem} onOpenChange={(o) => !o && setDeleteItem(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{deleteItem?.name}”?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes it from the catalog. Materials already added to tasks are not affected.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default CatalogPage;
