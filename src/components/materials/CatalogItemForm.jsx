import { useState } from "react";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { MATERIAL_CATEGORY, MATERIAL_CATEGORY_CONFIG } from "../../lib/constants";

const categoryOptions = Object.entries(MATERIAL_CATEGORY_CONFIG).map(([value, cfg]) => ({
  value,
  label: cfg.label,
}));

const selectClass =
  "w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring";

const CatalogItemForm = ({ item = null, onSubmit, onCancel }) => {
  const [errors, setErrors] = useState({});
  const [form, setForm] = useState({
    name: item?.name || "",
    category: item?.category || MATERIAL_CATEGORY.TILE,
    purchaseUnit: item?.purchaseUnit || MATERIAL_CATEGORY_CONFIG[MATERIAL_CATEGORY.TILE].unitHint,
    coverage: item?.coverage ?? "",
    unitCost: item?.unitCost ?? "",
    wastePercent:
      item?.wastePercent ?? MATERIAL_CATEGORY_CONFIG[MATERIAL_CATEGORY.TILE].defaultWaste,
    sourceUrl: item?.sourceUrl || "",
  });

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  const handleCategory = (category) => {
    const cfg = MATERIAL_CATEGORY_CONFIG[category];
    set({
      category,
      // only refill unit/waste if the user hasn't customised them
      purchaseUnit:
        !form.purchaseUnit ||
        Object.values(MATERIAL_CATEGORY_CONFIG).some((c) => c.unitHint === form.purchaseUnit)
          ? cfg.unitHint
          : form.purchaseUnit,
      wastePercent: cfg.defaultWaste,
    });
  };

  const validate = () => {
    const e = {};
    if (!form.name.trim() || form.name.trim().length < 2) e.name = "Enter a material name.";
    if (!form.purchaseUnit.trim()) e.purchaseUnit = "Required.";
    if (!(parseFloat(form.coverage) > 0)) e.coverage = "Must be greater than 0.";
    if (!(parseFloat(form.unitCost) > 0)) e.unitCost = "Must be greater than 0.";
    if (parseFloat(form.wastePercent) < 0) e.wastePercent = "Cannot be negative.";
    if (form.sourceUrl.trim()) {
      try {
        const host = new URL(form.sourceUrl.trim()).hostname.replace(/^www\./, "");
        if (host !== "homedepot.ca") e.sourceUrl = "Must be a homedepot.ca product link.";
      } catch {
        e.sourceUrl = "Enter a valid URL.";
      }
    }
    return e;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const fieldErrors = validate();
    if (Object.keys(fieldErrors).length) return setErrors(fieldErrors);
    onSubmit({
      name: form.name.trim(),
      category: form.category,
      purchaseUnit: form.purchaseUnit.trim(),
      coverage: parseFloat(form.coverage),
      unitCost: parseFloat(form.unitCost),
      wastePercent: parseFloat(form.wastePercent) || 0,
      sourceUrl: form.sourceUrl.trim(),
    });
  };

  const err = (k) => (errors[k] ? "border-destructive focus-visible:ring-destructive" : "");

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="name">Material name</Label>
        <Input
          id="name"
          value={form.name}
          onChange={(e) => set({ name: e.target.value })}
          placeholder="e.g. Porcelain tile 12×24"
          className={err("name")}
        />
        {errors.name && <p className="text-xs text-destructive">{errors.name}</p>}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="category">Category</Label>
          <select
            id="category"
            value={form.category}
            onChange={(e) => handleCategory(e.target.value)}
            className={selectClass}
          >
            {categoryOptions.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="purchaseUnit">Sold as</Label>
          <Input
            id="purchaseUnit"
            value={form.purchaseUnit}
            onChange={(e) => set({ purchaseUnit: e.target.value })}
            placeholder="box"
            className={err("purchaseUnit")}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="coverage">Coverage per {form.purchaseUnit || "unit"} (sq ft)</Label>
          <Input
            id="coverage"
            type="number"
            min="0"
            step="any"
            value={form.coverage}
            onChange={(e) => set({ coverage: e.target.value })}
            placeholder="15.5"
            className={err("coverage")}
          />
          {errors.coverage && <p className="text-xs text-destructive">{errors.coverage}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="unitCost">Cost per {form.purchaseUnit || "unit"} ($)</Label>
          <Input
            id="unitCost"
            type="number"
            min="0"
            step="any"
            value={form.unitCost}
            onChange={(e) => set({ unitCost: e.target.value })}
            placeholder="42.00"
            className={err("unitCost")}
          />
          {errors.unitCost && <p className="text-xs text-destructive">{errors.unitCost}</p>}
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="wastePercent">Default waste allowance (%)</Label>
        <Input
          id="wastePercent"
          type="number"
          min="0"
          step="any"
          value={form.wastePercent}
          onChange={(e) => set({ wastePercent: e.target.value })}
          className={`max-w-32 ${err("wastePercent")}`}
        />
        <p className="text-xs text-muted-foreground">
          Extra material added on estimates to cover cuts and breakage.
        </p>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="sourceUrl">Home Depot Canada URL (optional)</Label>
        <Input
          id="sourceUrl"
          value={form.sourceUrl}
          onChange={(e) => set({ sourceUrl: e.target.value })}
          placeholder="https://www.homedepot.ca/product/…"
          className={err("sourceUrl")}
        />
        {errors.sourceUrl ? (
          <p className="text-xs text-destructive">{errors.sourceUrl}</p>
        ) : (
          <p className="text-xs text-muted-foreground">
            Paste the product link and the daily price refresh keeps this cost current.
          </p>
        )}
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
        <Button type="submit">{item ? "Save changes" : "Add material"}</Button>
      </div>
    </form>
  );
};

export default CatalogItemForm;
