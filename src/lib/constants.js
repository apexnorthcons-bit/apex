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

// Status badge config — single source of truth for label + className
export const PROJECT_STATUS_CONFIG = {
  [PROJECT_STATUS.DRAFT]: {
    label: "Draft",
    className: "bg-muted text-muted-foreground",
  },
  [PROJECT_STATUS.ACTIVE]: {
    label: "Active",
    className: "bg-blue-100 text-blue-700",
  },
  [PROJECT_STATUS.ON_HOLD]: {
    label: "On Hold",
    className: "bg-yellow-100 text-yellow-700",
  },
  [PROJECT_STATUS.COMPLETED]: {
    label: "Completed",
    className: "bg-green-100 text-green-700",
  },
};

export const TASK_STATUS_CONFIG = {
  [TASK_STATUS.TODO]: {
    label: "To Do",
    className: "bg-muted text-muted-foreground",
  },
  [TASK_STATUS.IN_PROGRESS]: {
    label: "In Progress",
    className: "bg-blue-100 text-blue-700",
  },
  [TASK_STATUS.DONE]: {
    label: "Done",
    className: "bg-green-100 text-green-700",
  },
};
