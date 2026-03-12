import { useState, useEffect, useCallback } from "react";
import { getCustomers } from "../firebase/firestore";
import { useAuth } from "../context/AuthContext";

const useCustomers = () => {
  const { user } = useAuth();
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchCustomers = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const data = await getCustomers(user.uid);
      console.log("customers fetched:", data);
      setCustomers(data);
    } catch (err) {
      console.error("fetch customers error:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchCustomers();
  }, [fetchCustomers]);

  return { customers, loading, error, refetch: fetchCustomers };
};

export default useCustomers;
