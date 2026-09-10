import { createContext, useContext, useEffect, useState } from "react";
import { useAuth } from "./AuthContext";
import { getOrgSettings } from "../firebase/orgSettings";
import { PAGE_ACCESS_DEFAULTS } from "../lib/constants";

const OrgSettingsContext = createContext({});

export const OrgSettingsProvider = ({ children }) => {
  const { userDoc } = useAuth();
  const [pageAccess, setPageAccess] = useState(PAGE_ACCESS_DEFAULTS);

  useEffect(() => {
    if (!userDoc?.orgId) return;
    getOrgSettings(userDoc.orgId).then((s) => setPageAccess(s.pageAccess || PAGE_ACCESS_DEFAULTS));
  }, [userDoc?.orgId]);

  const canAccess = (page) => {
    const allowed = pageAccess[page] ?? [];
    return allowed.includes(userDoc?.orgRole);
  };

  return (
    <OrgSettingsContext.Provider value={{ pageAccess, setPageAccess, canAccess }}>
      {children}
    </OrgSettingsContext.Provider>
  );
};

export const useOrgSettings = () => useContext(OrgSettingsContext);
