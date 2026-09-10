import { collection, doc, writeBatch, serverTimestamp } from "firebase/firestore";
import { db } from "../firebase/config";
import { COLLECTIONS } from "./constants";
import STARTER_CATALOG from "./starterCatalog.json";

// Starter materials catalog — common Canadian home-renovation materials, each
// tied to a real homedepot.ca product. Prices were verified Sept 2026 and the
// daily refresh script (scripts/refresh_prices.py) keeps `unitCost` current
// from the `sourceUrl`.
//
// The list lives in ./starterCatalog.json so the Python seeder
// (`refresh_prices.py --seed`) uses the exact same data.
//
// `coverage` is the square feet ONE purchase unit covers, matching the unit
// Home Depot prices that product in (per tile / case / sheet / gallon / bag).
// Setting-material coverage (thinset, grout, self-leveller) is
// trowel-/joint-/depth-dependent — values assume typical use; adjust per job.

export { STARTER_CATALOG };

// Writes the starter list into the org catalog. Runs as the signed-in user, so
// Firestore rules still apply (admin / project_manager only).
export const seedStarterCatalog = async (orgId, userId) => {
  const batch = writeBatch(db);
  STARTER_CATALOG.forEach((item) => {
    const ref = doc(collection(db, COLLECTIONS.MATERIALS));
    batch.set(ref, {
      ...item,
      orgId,
      createdBy: userId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      costUpdatedAt: serverTimestamp(),
    });
  });
  await batch.commit();
  return STARTER_CATALOG.length;
};
