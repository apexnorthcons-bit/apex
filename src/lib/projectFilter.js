// Shared "active project" filter, persisted per-browser so the choice
// carries between the Gallery and Task list pages.

const KEY = "buildpro:selectedProject";

export const readSelectedProject = () => {
  try {
    return localStorage.getItem(KEY) || "all";
  } catch {
    return "all";
  }
};

export const writeSelectedProject = (id) => {
  try {
    if (!id || id === "all") localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, id);
  } catch {
    // storage unavailable — filter still works for this session
  }
};
