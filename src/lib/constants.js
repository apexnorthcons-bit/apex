// Firestore collection names — never hardcode these strings elsewhere
export const COLLECTIONS = {
  USERS: "users",
  CUSTOMERS: "customers",
  PROJECTS: "projects",
  TASKS: "tasks",
  PROFILES: "profiles",
  PROJECT_MEMBERS: "projectMembers",
  ORG_MEMBERS: "orgMembers",
  NOTIFICATIONS: "notifications",
  ADMIN_INVITES: "adminInvites",
  ORG_SETTINGS: "orgSettings",
  PUBLIC_SHARES: "publicShares",
  MATERIALS: "materials",
  PROJECT_POSTS: "projectPosts",
  SHOWCASE: "showcase",
};

// Org materials catalog — categories drive the estimator's defaults
export const MATERIAL_CATEGORY = {
  TILE: "tile",
  DRYWALL: "drywall",
  FLOORING: "flooring",
  PAINT: "paint",
  OTHER: "other",
};

export const MATERIAL_CATEGORY_CONFIG = {
  tile: { label: "Tile", defaultWaste: 10, unitHint: "box", coats: false },
  drywall: { label: "Drywall", defaultWaste: 10, unitHint: "sheet", coats: false },
  flooring: { label: "Flooring", defaultWaste: 8, unitHint: "box", coats: false },
  paint: { label: "Paint", defaultWaste: 5, unitHint: "gallon", coats: true },
  other: { label: "Other", defaultWaste: 5, unitHint: "unit", coats: false },
};

// Organisation-level roles (stored on user doc + projectMember doc)
export const ORG_ROLES = {
  ADMIN: "admin",
  PROJECT_MANAGER: "project_manager",
  STAFF: "staff",
  CLIENT: "client",
  INACTIVE: "inactive",
};

// Alias kept for backward-compat
export const ROLES = ORG_ROLES;

export const ORG_ROLE_CONFIG = {
  [ORG_ROLES.ADMIN]: { label: "Admin", className: "bg-yellow-100 text-yellow-700" },
  [ORG_ROLES.PROJECT_MANAGER]: { label: "Manager", className: "bg-blue-100 text-blue-700" },
  [ORG_ROLES.STAFF]: { label: "Staff", className: "bg-green-100 text-green-700" },
  [ORG_ROLES.CLIENT]: { label: "Client", className: "bg-purple-100 text-purple-700" },
};

// Alias kept for backward-compat
export const ROLE_CONFIG = ORG_ROLE_CONFIG;

// Roles that can manage projects and members
export const MANAGER_ROLES = [ORG_ROLES.ADMIN, ORG_ROLES.PROJECT_MANAGER];

// Worker (staff) permission keys
export const PERMISSIONS = {
  VIEW_TASKS: "view_tasks",
  UPDATE_TASK_STATUS: "update_task_status",
  ADD_PHOTOS: "add_photos",
  LOG_ASSIGNEE: "log_labor",
  VIEW_COSTS: "view_costs",
  MANAGE_MATERIALS: "manage_materials",
};

export const PERMISSION_LABELS = {
  view_tasks: "View task details",
  update_task_status: "Update task status",
  add_photos: "Upload photos",
  log_labor: "Log assignee entries",
  view_costs: "View cost breakdown",
  manage_materials: "Manage materials",
};

export const DEFAULT_STAFF_PERMISSIONS = [
  "view_tasks",
  "update_task_status",
  "add_photos",
];

// Kept for backward-compat
export const DEFAULT_WORKER_PERMISSIONS = DEFAULT_STAFF_PERMISSIONS;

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

// Task priorities
export const TASK_PRIORITY = {
  LOW: "low",
  MEDIUM: "medium",
  HIGH: "high",
  URGENT: "urgent",
};

// icon: lucide icon name to import in components
export const TASK_PRIORITY_CONFIG = {
  [TASK_PRIORITY.LOW]: { label: "Low", color: "text-slate-400", icon: "ArrowDown" },
  [TASK_PRIORITY.MEDIUM]: { label: "Medium", color: "text-yellow-500", icon: "Minus" },
  [TASK_PRIORITY.HIGH]: { label: "High", color: "text-orange-500", icon: "ArrowUp" },
  [TASK_PRIORITY.URGENT]: { label: "Urgent", color: "text-red-500", icon: "ChevronsUp" },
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

export const PAGE_ACCESS_DEFAULTS = {
  create_project: ["admin", "project_manager"],
  dashboard: ["admin", "project_manager"],
  customers: ["admin", "project_manager"],
  gallery: ["admin", "project_manager", "staff"],
  team: ["admin"],
  materials: ["admin", "project_manager"],
};

export const PAGE_LABELS = {
  create_project: "Create projects",
  dashboard: "Dashboard",
  customers: "Customers",
  gallery: "Gallery",
  team: "Team",
  materials: "Materials catalog",
};

export const PAGE_DESCRIPTIONS = {
  create_project: "Who can create new projects in this organization.",
  dashboard: "Who can view the analytics dashboard.",
  customers: "Who can view and manage the customer directory.",
  gallery: "Who can browse and upload project photos.",
  team: "Who can view and manage org members.",
  materials: "Who can view and maintain the shared materials price list.",
};

// Which keys are actions (vs page navigation items)
export const ACTION_PERMISSIONS = ["create_project"];
export const PAGE_PERMISSIONS = ["dashboard", "customers", "gallery", "team", "materials"];

// Public website showcase — project type shown on the landing page
export const SHOWCASE_CATEGORIES = {
  bathroom: "Bathroom",
  framing: "Framing",
  other: "Other",
};
export const SHOWCASE_MAX_PHOTOS = 12;
