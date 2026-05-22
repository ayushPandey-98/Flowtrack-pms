// Shared role-based settings/access configuration used by all dashboards.
// Role keys must match what AuthContext provides (user.role or user.roles[0]).

export const ROLE_KEYS = {
  ADMIN: "ADMIN",
  PM: "PM",
  DEVELOPER: "DEVELOPER",
  QA: "QA",
  BUSINESS_USER: "BUSINESS_USER",
};

export const ROLE_SETTINGS_CONFIG = {
  [ROLE_KEYS.ADMIN]: {
    profile: {
      title: "Administrator Profile",
      badgeLabel: "ADMIN",
      fields: [
        { label: "Full Name", valueKey: "name" },
        { label: "Email", valueKey: "email" },
        { label: "Role", value: "Administrator" },
        { label: "Status", value: "Active" },
      ],
    },
    permissions: [
      {
        label: "Manage Users",
        desc: "Create, edit and manage user accounts & roles",
        allowed: true,
      },
      {
        label: "Approve Accounts",
        desc: "Approve or reject pending accounts",
        allowed: true,
      },
      {
        label: "Create Projects",
        desc: "Create new projects and configure settings",
        allowed: true,
      },
      {
        label: "Edit Projects",
        desc: "Update project details, deadlines and status",
        allowed: true,
      },
      {
        label: "Delete Projects",
        desc: "Delete projects and associated data",
        allowed: true,
      },
      {
        label: "Manage Tasks",
        desc: "Create, edit and manage all tasks",
        allowed: true,
      },
      {
        label: "Create Sprints",
        desc: "Create and manage sprint plans",
        allowed: true,
      },
      {
        label: "Assign Employees",
        desc: "Assign developers, QA and business users",
        allowed: true,
      },
      {
        label: "View Reports",
        desc: "Access system-wide reports and analytics",
        allowed: true,
      },
      {
        label: "System Notifications",
        desc: "Configure and manage system notifications",
        allowed: true,
      },
      {
        label: "Role Management",
        desc: "Assign roles and manage access policies",
        allowed: true,
      },
      {
        label: "Global Settings",
        desc: "Update global platform settings",
        allowed: true,
      },
    ],
    accessPoints: [
      "All Dashboard Modules",
      "User & Role Management",
      "Project & Task Administration",
      "Bug Reports & Resolution",
      "Sprint Planning",
      "System Settings & Notifications",
    ],
  },

  [ROLE_KEYS.PM]: {
    profile: {
      title: "Project Manager Profile",
      badgeLabel: "PM",
      fields: [
        { label: "Full Name", valueKey: "name" },
        { label: "Email", valueKey: "email" },
        { label: "Role", value: "Project Manager" },
        { label: "Status", value: "Active" },
      ],
    },
    permissions: [
      {
        label: "Create & Manage Projects",
        desc: "Create and manage new projects",
        allowed: true,
      },
      {
        label: "Edit Project Details",
        desc: "Update project details, deadlines and status",
        allowed: true,
      },
      {
        label: "Assign Developers & QA",
        desc: "Assign developers and QA to projects",
        allowed: true,
      },
      {
        label: "Create & Distribute Tasks",
        desc: "Create sprints tasks and distribute to team members",
        allowed: true,
      },
      {
        label: "Create Sprint Plans",
        desc: "Create sprint plans and track progress",
        allowed: true,
      },
      {
        label: "View Progress Reports",
        desc: "Access productivity and progress reports",
        allowed: true,
      },
      {
        label: "Approve/Reject Accounts",
        desc: "Only Admin can approve or reject accounts",
        allowed: false,
      },
      {
        label: "Change Employee Roles",
        desc: "Only Admin can change employee roles",
        allowed: false,
      },
      {
        label: "System Settings Access",
        desc: "Restricted to administrator access only",
        allowed: false,
      },
      {
        label: "Global Platform Settings",
        desc: "Only Admin can manage full system settings",
        allowed: false,
      },
    ],
    accessPoints: [
      "My Projects",
      "Team Assignments",
      "Sprint Planning",
      "Task Distribution",
      "Progress & Productivity Reports",
      "Notifications",
    ],
  },

  [ROLE_KEYS.DEVELOPER]: {
    profile: {
      title: "Developer Profile",
      badgeLabel: "DEVELOPER",
      fields: [
        { label: "Full Name", valueKey: "name" },
        { label: "Email", valueKey: "email" },
        { label: "Role", value: "Developer" },
        { label: "Status", value: "Active" },
      ],
    },
    permissions: [
      {
        label: "View Assigned Projects",
        desc: "Access projects where you are added as a team member",
        allowed: true,
      },
      {
        label: "View Assigned Tasks",
        desc: "See tasks assigned to you by Admin/PM/Team Lead",
        allowed: true,
      },
      {
        label: "Create Personal Tasks",
        desc: "Create self-managed development tasks inside assigned projects",
        allowed: true,
      },
      {
        label: "Update Task Status",
        desc: "Move tasks between TODO, In Progress, QA Testing, and Done",
        allowed: true,
      },
      {
        label: "Assign QA & Move to QA Testing",
        desc: "Select a QA tester and move the task to QA Testing",
        allowed: true,
      },
      {
        label: "Add Task Comments",
        desc: "Collaborate through task discussions and comments",
        allowed: true,
      },
      {
        label: "Sprint Access",
        desc: "View sprint progress and assigned sprint tasks",
        allowed: true,
      },
      {
        label: "View Reports",
        desc: "Access your productivity and task completion reports",
        allowed: true,
      },
      {
        label: "Receive Notifications",
        desc: "Get alerts for task updates, comments, and sprint changes",
        allowed: true,
      },
      {
        label: "Manage Team Members",
        desc: "Only Admin/PM can manage users and permissions",
        allowed: false,
      },
      {
        label: "Delete Projects",
        desc: "Restricted administrative action",
        allowed: false,
      },
      {
        label: "System Settings Access",
        desc: "Only administrators can modify platform settings",
        allowed: false,
      },
    ],
    accessPoints: [
      "View Assigned Projects",
      "View My Tasks",
      "Create Personal Tasks",
      "Update Task Status",
      "Add Task Comments",
      "Track Sprint Tasks",
      "View Performance Reports",
      "Access Notifications",
    ],
  },

  [ROLE_KEYS.QA]: {
    profile: {
      title: "QA Profile",
      badgeLabel: "QA ENGINEER",
      fields: [
        { label: "Full Name", valueKey: "name" },
        { label: "Email", valueKey: "email" },
        { label: "Role", value: "QA Engineer" },
        { label: "Status", value: "Active" },
      ],
    },
    permissions: [
      {
        label: "View Assigned Tasks",
        desc: "See tasks assigned to you by Admin/PM/Team Lead",
        allowed: true,
      },
      {
        label: "Create Personal Tasks",
        desc: "Create self-managed development tasks inside assigned projects",
        allowed: true,
      },
      {
        label: "Update Task Status",
        desc: "Move tasks between TODO, In Progress, QA Testing, and Done",
        allowed: true,
      },
      {
        label: "Sprint Access",
        desc: "View sprint progress and assigned sprint tasks",
        allowed: true,
      },

      {
        label: "Report Bugs",
        desc: "Create and submit bug reports",
        allowed: true,
      },
      {
        label: "Update Bug Status",
        desc: "Update status of bugs you reported",
        allowed: true,
      },
      {
        label: "Add Task Comments",
        desc: "Collaborate through task discussions and comments",
        allowed: true,
      },

      {
        label: "Assign Bugs",
        desc: "Cannot assign bugs to devs (PM only)",
        allowed: false,
      },

      {
        label: "Delete Bug Reports & Delete  Tasks",
        desc: "Cannot delete reports (Admin only)",
        allowed: false,
      },
      {
        label: "Manage Users/Roles",
        desc: "Cannot manage users or roles",
        allowed: false,
      },
      {
        label: "System Settings Access",
        desc: "Only Admin can change global settings",
        allowed: false,
      },
    ],
    accessPoints: [
      "View Assigned Projects",
      "View My Tasks",
      "Report Bugs",
      "Update QA Status",
      "Add Comments",
      "Create Personal Tasks",
      "Update Task Status",
      "Add Task Comments",
      "View Project Sprints",
    ],
  },

  [ROLE_KEYS.BUSINESS_USER]: {
    profile: {
      title: "Business User Profile",
      badgeLabel: "BUSINESS USER",
      fields: [
        { label: "Full Name", valueKey: "name" },
        { label: "Email", valueKey: "email" },
        { label: "Role", value: "Business User" },
        { label: "Status", value: "Active" },
      ],
    },
    permissions: [
      {
        label: "View Projects",
        desc: "View all project details and info",
        allowed: true,
      },
      {
        label: "Add Comments",
        desc: "Provide feedback on projects",
        allowed: true,
      },
      {
        label: "View Project Status",
        desc: "Track project progress and timelines",
        allowed: true,
      },
      {
        label: "Read Reports",
        desc: "Access project reports and summaries",
        allowed: true,
      },
      {
        label: "Edit Projects",
        desc: "Cannot edit project details (PM/Admin only)",
        allowed: false,
      },
      {
        label: "Manage Tasks",
        desc: "Cannot create or assign tasks",
        allowed: false,
      },
      {
        label: "Delete or Modify Data",
        desc: "Cannot delete projects (Admin only)",
        allowed: false,
      },
      {
        label: "User Management",
        desc: "Cannot manage users or roles",
        allowed: false,
      },
    ],
    accessPoints: [
      "Read-Only Project Access",
      "Comment & Feedback",
      "View Project Status",
      "Read Reports & Summaries",
    ],
  },
};

export function getRoleKeyFromUser(user) {
  if (!user) return null;
  const fromRoles = Array.isArray(user.roles) ? user.roles[0] : null;
  const fromRole = user.role || null;

  // Normalize (some parts use ADMIN/PM/DEVELOPER/QA/BUSINESS_USER; others might use human labels)
  const normalize = (v) => {
    if (!v) return null;
    const s = String(v).toUpperCase();
    if (s.includes("ADMIN")) return ROLE_KEYS.ADMIN;
    if (s === "PM" || s.includes("PROJECT MANAGER") || s.includes("MANAGER"))
      return ROLE_KEYS.PM;
    if (s.includes("QA")) return ROLE_KEYS.QA;
    if (s.includes("BUSINESS")) return ROLE_KEYS.BUSINESS_USER;
    if (s.includes("DEVELOPER") || s.includes("DEV"))
      return ROLE_KEYS.DEVELOPER;
    // If already one of the keys
    if (Object.values(ROLE_KEYS).includes(v)) return v;
    return null;
  };

  return normalize(fromRoles) || normalize(fromRole) || null;
}
