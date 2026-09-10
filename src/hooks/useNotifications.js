import { useState, useEffect, useCallback } from "react";
import { getNotifications, acceptProjectInvite, declineProjectInvite, clearNotifications } from "../firebase/notifications";
import { useAuth } from "../context/AuthContext";

const useNotifications = () => {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchNotifications = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const data = await getNotifications(user.uid);
      setNotifications(data);
    } catch (err) {
      console.error("[useNotifications] fetch failed:", err.message);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const pending = notifications.filter((n) => n.status === "pending");
  const unreadCount = notifications.filter((n) => !n.read).length;

  const accept = async (notification) => {
    await acceptProjectInvite(notification.id, user.uid);
    fetchNotifications();
  };

  const decline = async (notification) => {
    await declineProjectInvite(notification.id, user.uid);
    fetchNotifications();
  };

  const clearAll = async () => {
    await clearNotifications(user.uid);
    setNotifications([]);
  };

  return { notifications, pending, unreadCount, loading, accept, decline, clearAll, refetch: fetchNotifications };
};

export default useNotifications;
