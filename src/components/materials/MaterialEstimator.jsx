import { useMemo, useState } from "react";
import { v4 as uuidv4 } from "uuid";
import { Link } from "react-router-dom";
import useCatalog from "../../hooks/useCatalog";
import MaterialPicker from "./MaterialPicker";
import { netArea, estimateLine } from "../../lib/estimate";
import { MATERIAL_CATEGORY_CONFIG } from "../../lib/constants";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from "../ui/dialog";
import { Plus, Trash2, Calculator } from "lucide-react";

const newSurface = () => ({ id: uuidv4(), label: "", length: "", width: "", count: "1" });
const newLine = () => ({ id: uuidv4(), materialId: "", wastePercent: "", coats: "1" });

const num = (v) => {
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : 0;
};

// ─── measurement rows ────────────────────────────────────

const AreaRows = ({ rows, onChange, placeholder }) => (
  <div className="space-y-2">
    {rows.map((r, i) => (
      <div key={r.id} className="grid grid-cols-[1fr_4.5rem_4.5rem_3.5rem_1.75rem] items-center gap-2">
        <Input
          value={r.label}
          onChange={(e) => onChange(rows.map((x) => (x.id === r.id ? { ...x, label: e.target.value } : x)))}
          placeholder={placeholder}
          className="h-8"
        />
        <Input
          type="number" min="0" step="any" value={r.length}
          onChange={(e) => onChange(rows.map((x) => (x.id === r.id ? { ...x, length: e.target.value } : x)))}
          placeholder="L ft" className="h-8"
        />
        <Input
          type="number" min="0" step="any" value={r.width}
          onChange={(e) => onChange(rows.map((x) => (x.id === r.id ? { ...x, width: e.target.value } : x)))}
          placeholder="W ft" className="h-8"
        />
        <Input
          type="number" min="1" step="1" value={r.count}
          onChange={(e) => onChange(rows.map((x) => (x.id === r.id ? { ...x, count: e.target.value } : x)))}
          placeholder="×" className="h-8"
        />
        <button
          type="button"
          onClick={() => onChange(rows.filter((x) => x.id !== r.id))}
          disabled={rows.length === 1 && i === 0}
          className="text-muted-foreground hover:text-destructive disabled:opacity-30"
          aria-label="Remove row"
        >
          <Trash2 size={14} />
        </button>
      </div>
    ))}
    <button
      type="button"
      onClick={() => onChange([...rows, newSurface()])}
      className="flex items-center gap-1 text-xs font-medium text-primary hover:underline"
    >
      <Plus size={12} /> Add row
    </button>
  </div>
);

// ─── main ────────────────────────────────────────────────

const MaterialEstimator = ({ task, onApply, onClose }) => {
  const { items, loading } = useCatalog();
  const saved = task?.materialEstimate;

  const [mode, setMode] = useState(saved?.mode || "dimensions");
  const [directArea, setDirectArea] = useState(saved?.directArea || "");
  const [surfaces, setSurfaces] = useState(saved?.surfaces?.length ? saved.surfaces : [newSurface()]);
  const [openings, setOpenings] = useState(saved?.openings || []);
  const [lines, setLines] = useState(saved?.lines?.length ? saved.lines : [newLine()]);
  const [busy, setBusy] = useState(false);

  const area = mode === "area" ? Math.max(0, num(directArea)) : netArea(surfaces, openings);

  const computed = useMemo(
    () =>
      lines.map((line) => {
        const material = items.find((m) => m.id === line.materialId) || null;
        const cfg = material ? MATERIAL_CATEGORY_CONFIG[material.category] : null;
        const waste = line.wastePercent === "" ? material?.wastePercent ?? 0 : num(line.wastePercent);
        const coats = cfg?.coats ? Math.max(1, num(line.coats) || 1) : 1;
        const result = material
          ? estimateLine({
              area,
              coverage: material.coverage,
              unitCost: material.unitCost,
              wastePercent: waste,
              coats,
            })
          : null;
        return { line, material, cfg, waste, coats, result };
      }),
    [lines, items, area]
  );

  const total = computed.reduce((s, c) => s + (c.result?.cost || 0), 0);
  const ready = area > 0 && computed.some((c) => c.material && c.result?.units > 0);

  const handleApply = async () => {
    setBusy(true);
    try {
      const materials = computed
        .filter((c) => c.material && c.result?.units > 0)
        .map((c) => ({
          id: uuidv4(),
          name: c.material.name,
          quantity: c.result.units,
          unit: c.material.purchaseUnit,
          unitCost: c.material.unitCost,
          totalCost: c.result.cost,
        }));
      const snapshot = { mode, directArea, surfaces, openings, lines, area, savedAt: Date.now() };
      await onApply(materials, snapshot);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] w-full sm:max-w-3xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Calculator size={17} /> Estimate materials
          </DialogTitle>
          <DialogDescription>
            Enter the measured area, pick materials, and BuildPro works out how many to buy.
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <p className="text-sm text-muted-foreground">Loading catalog…</p>
        ) : items.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border p-6 text-center">
            <p className="text-sm font-medium text-foreground">Your materials catalog is empty</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Add materials with their coverage and price first.
            </p>
            <Link
              to="/materials"
              className="mt-3 inline-block text-sm font-medium text-primary hover:underline"
            >
              Open materials catalog →
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            {/* ── Area ── */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-foreground">Area to cover</h3>
                <div className="flex rounded-md border border-border p-0.5 text-xs">
                  {["dimensions", "area"].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMode(m)}
                      className={`rounded px-2 py-1 ${
                        mode === m ? "bg-primary text-primary-foreground" : "text-muted-foreground"
                      }`}
                    >
                      {m === "dimensions" ? "From dimensions" : "Enter total"}
                    </button>
                  ))}
                </div>
              </div>

              {mode === "area" ? (
                <div className="flex items-center gap-2">
                  <Input
                    type="number" min="0" step="any" value={directArea}
                    onChange={(e) => setDirectArea(e.target.value)}
                    placeholder="184" className="h-9 max-w-40"
                  />
                  <span className="text-sm text-muted-foreground">sq ft</span>
                </div>
              ) : (
                <>
                  <AreaRows rows={surfaces} onChange={setSurfaces} placeholder="Wall / floor" />
                  {openings.length === 0 ? (
                    <button
                      type="button"
                      onClick={() => setOpenings([newSurface()])}
                      className="flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                    >
                      <Plus size={12} /> Subtract openings (doors, windows)
                    </button>
                  ) : (
                    <div className="space-y-2 rounded-md bg-muted/40 p-3">
                      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                        Openings to subtract
                      </p>
                      <AreaRows rows={openings} onChange={setOpenings} placeholder="Door / window" />
                    </div>
                  )}
                </>
              )}

              <p className="text-sm">
                <span className="text-muted-foreground">Net area: </span>
                <span className="font-semibold tabular-nums text-foreground">
                  {area.toFixed(1)} sq ft
                </span>
              </p>
            </section>

            {/* ── Materials ── */}
            <section className="space-y-3">
              <h3 className="text-sm font-semibold text-foreground">Materials</h3>
              <div className="space-y-3">
                {computed.map(({ line, material, cfg, result }) => (
                  <div key={line.id} className="rounded-lg border border-border p-3">
                    <div className="flex items-center gap-2">
                      <div className="min-w-0 flex-1">
                        <MaterialPicker
                          items={items}
                          value={line.materialId}
                          onChange={(id) =>
                            setLines(lines.map((l) => (l.id === line.id ? { ...l, materialId: id, wastePercent: "" } : l)))
                          }
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => setLines(lines.filter((l) => l.id !== line.id))}
                        disabled={lines.length === 1}
                        className="text-muted-foreground hover:text-destructive disabled:opacity-30"
                        aria-label="Remove material"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>

                    {material && (
                      <div className="mt-3 flex flex-wrap items-end gap-4">
                        <div className="space-y-1">
                          <Label className="text-xs">Waste %</Label>
                          <Input
                            type="number" min="0" step="any"
                            value={line.wastePercent === "" ? String(material.wastePercent ?? 0) : line.wastePercent}
                            onChange={(e) =>
                              setLines(lines.map((l) => (l.id === line.id ? { ...l, wastePercent: e.target.value } : l)))
                            }
                            className="h-8 w-20"
                          />
                        </div>
                        {cfg?.coats && (
                          <div className="space-y-1">
                            <Label className="text-xs">Coats</Label>
                            <Input
                              type="number" min="1" step="1" value={line.coats}
                              onChange={(e) =>
                                setLines(lines.map((l) => (l.id === line.id ? { ...l, coats: e.target.value } : l)))
                              }
                              className="h-8 w-20"
                            />
                          </div>
                        )}
                        <div className="ml-auto text-right">
                          {result?.units > 0 ? (
                            <>
                              <p className="text-sm font-semibold text-foreground">
                                {result.units} {material.purchaseUnit}
                                {result.units !== 1 ? "s" : ""} · ${result.cost.toFixed(2)}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                covers {(result.units * material.coverage).toFixed(0)} sq ft · need{" "}
                                {result.areaWithWaste.toFixed(0)} incl. waste
                              </p>
                            </>
                          ) : (
                            <p className="text-xs text-muted-foreground">Enter an area above</p>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setLines([...lines, newLine()])}
                className="flex items-center gap-1 text-xs font-medium text-primary hover:underline"
              >
                <Plus size={12} /> Add material
              </button>
            </section>

            {/* ── Total + apply ── */}
            <div className="flex items-center justify-between border-t border-border pt-4">
              <div>
                <p className="text-xs uppercase tracking-wide text-muted-foreground">Estimated cost</p>
                <p className="text-lg font-bold tabular-nums text-foreground">${total.toFixed(2)}</p>
              </div>
              <div className="flex gap-2">
                <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
                <Button type="button" disabled={!ready || busy} onClick={handleApply}>
                  {busy ? "Adding…" : "Add to task materials"}
                </Button>
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default MaterialEstimator;
