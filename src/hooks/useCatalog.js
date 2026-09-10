import { useState, useEffect, useCallback } from "react";
import { useAuth } from "../context/AuthContext";
import { getCatalog } from "../firebase/catalog";

const useCatalog = () => {
  const { userDoc } = useAuth();
  const orgId = userDoc?.orgId;
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const refetch = useCallback(async () => {
    if (!orgId) return;
    setLoading(true);
    try {
      setItems(await getCatalog(orgId));
    } catch (err) {
      console.error("[useCatalog] fetch failed:", err.message);
    } finally {
      setLoading(false);
    }
  }, [orgId]);

  useEffect(() => {
    refetch();
  }, [refetch]);

  return { items, loading, refetch };
};

export default useCatalog;
