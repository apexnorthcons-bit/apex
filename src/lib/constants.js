// Firestore collection names — never hardcode these strings elsewhere
export const COLLECTIONS = {
  USERS: "users",
  CUSTOMERS: "customers",
  PROJECTS: "projects",
  TASKS: "tasks",
  PROFILES: "profiles",
};

// Project statuses
export const PROJECT_STATUS = {
  DRAFT: "draft",
  ACTIVE: "active",
  ON_HOLD: "on_hold",
  COMPLETED: "completed",
};

// Task statuses
export const TASK_STATUS = {
  TODO: "todo",
  IN_PROGRESS: "in_progress",
  DONE: "done",
};

// Photo types
export const PHOTO_TYPE = {
  BEFORE: "before",
  AFTER: "after",
  GENERAL: "general",
};
