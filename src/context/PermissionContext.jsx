import { createContext, useContext, useEffect, useState } from "react";
import { useAuth } from "./AuthContext";
import { getMember } from "../firebase/members";
import { ROLES } from "../lib/constants";

const PermissionContext = createContext(null);

// Wrap around ProjectDetail (or any project-scoped component) after the project is loaded.
// Provides isOwner, role, permissions, and a can(permission) helper.
export const PermissionProvider = ({ projectId, ownerId, children }) => {
  const { user } = useAuth();
  const [membership, setMembership] = useState(null);
  const [loading, setLoading] = useState(true);

  const isOwner = !!(ownerId && user?.uid === ownerId);

  useEffect(() => {
    if (!projectId || !user || isOwner) {
      setLoading(false);
      return;
    }
    getMember(projectId, user.uid)
      .then(setMembership)
      .catch(() => setMembership(null))
      .finally(() => setLoading(false));
  }, [projectId, user, isOwner]);

  const role = isOwner ? ROLES.OWNER : (membership?.role ?? null);
  const permissions = isOwner ? ["*"] : (membership?.permissions || []);

  const can = (permission) => {
    if (isOwner) return true;
    return permissions.includes(permission);
  };

  return (
    <PermissionContext.Provider value={{ role, isOwner, permissions, can, loading, membership }}>
      {children}
    </PermissionContext.Provider>
  );
};

export const usePermission = () => useContext(PermissionContext);
