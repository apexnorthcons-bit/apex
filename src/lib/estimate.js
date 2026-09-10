// Area-based material estimating.
//
// All areas are in the catalog's area unit (square feet). A catalog item's
// `coverage` is the area one purchase unit (box / sheet / gallon) covers.
//
//   net area   = Σ surfaces − Σ openings
//   with waste = net area × coats × (1 + waste% / 100)
//   units      = ceil( with waste / coverage )
//   line cost  = units × unit cost

const num = (v) => {
  const n = parseFloat(v);
  return Number.isFinite(n) && n > 0 ? n : 0;
};

export const rectArea = (length, width, count = 1) => {
  const c = Math.max(1, parseInt(count, 10) || 1);
  return num(length) * num(width) * c;
};

export const sumAreas = (rows = []) =>
  rows.reduce((total, r) => total + rectArea(r.length, r.width, r.count), 0);

export const netArea = (surfaces = [], openings = []) =>
  Math.max(0, sumAreas(surfaces) - sumAreas(openings));

export const estimateLine = ({ area, coverage, unitCost, wastePercent = 0, coats = 1 }) => {
  const baseArea = num(area) * Math.max(1, num(coats) || 1);
  const waste = Math.max(0, parseFloat(wastePercent) || 0);
  const areaWithWaste = baseArea * (1 + waste / 100);
  const cov = num(coverage);
  const unitsExact = cov > 0 ? areaWithWaste / cov : 0;
  const units = unitsExact > 0 ? Math.ceil(unitsExact - 1e-9) : 0;
  const cost = units * (parseFloat(unitCost) || 0);
  return { baseArea, areaWithWaste, unitsExact, units, cost };
};
