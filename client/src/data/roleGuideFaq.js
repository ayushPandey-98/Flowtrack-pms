import { ROLE_KEYS } from "./roleSettingsConfig";

// Role-wise Guide & FAQ content.
// Keys MUST stay aligned with ROLE_KEYS.
export const ROLE_GUIDE_FAQ = {
  [ROLE_KEYS.ADMIN]: {
    guide: [
      {
        title: "Administrator Overview",
        content:
          "As an Admin, you control global configuration, user/role management, and system-wide operational settings. Use Settings to manage platform policies and permissions.",
      },
      {
        title: "Manage users & roles",
        content:
          "Approve new sign-ups and change employee roles when needed. Keep role assignments aligned with what users should be able to do.",
      },
      {
        title: "Set up projects",
        content:
          "Create projects, define deadlines, and configure the team. Add Developers, QA, and Business Users so work can flow through the lifecycle.",
      },
      {
        title: "Create and assign tasks",
        content:
          "Break work into tasks and assign them to Developers. Ensure each task has the correct project and assignee so it appears in the right queue.",
      },
      {
        title: "Use sprint planning",
        content:
          "Create sprints to group tasks, define sprint dates, and track progress as tasks move through statuses.",
      },
      {
        title: "Monitor workflow movement",
        content:
          "Watch tasks transition from TODO → In Progress → QA Testing → Done. If a task is blocked, check who owns the next transition based on role permissions.",
      },
      {
        title: "Handle QA outcomes & bugs",
        content:
          "When QA reports a bug, review it and ensure the right Developer can address it. Keep the task in QA Testing until issues are resolved.",
      },
      {
        title: "Re-route tasks when necessary",
        content:
          "If priorities change, reassign tasks/projects or update deadlines so the sprint and reporting stay accurate.",
      },
      {
        title: "Close tasks & validate completion",
        content:
          "Close tasks as Done when requirements are met (especially for tasks that Developers cannot directly close, depending on how they were created/assigned).",
      },
      {
        title: "Review reports & export data",
        content:
          "Use Employee Reports and Export Center to review activity, validate sprint delivery, and share progress with stakeholders.",
      },
    ],
    faq: [
      {
        q: "Where do I manage users and roles?",
        a: "Open the Settings tab from the Admin area and use Role/User Management sections to approve accounts and manage permissions.",
      },
      {
        q: "How do I update global settings?",
        a: "Go to the System Settings area. Global configuration is Admin-only to prevent accidental workflow/security changes.",
      },
      {
        q: "Why can't some actions be performed by other roles?",
        a: "Because the system enforces role-based permissions. If a button is missing/disabled, the current role is not allowed that operation.",
      },
      {
        q: "Can I create projects and also edit any project?",
        a: "Yes. Admin can create, edit, delete, and manage projects end-to-end.",
      },
      {
        q: "Who can close tasks in general?",
        a: "Admin can close tasks as Done after the workflow is ready. Other roles have restrictions depending on whether they created/assigned the task.",
      },
      {
        q: "What happens when a Developer moves a task to QA Testing?",
        a: "QA is automatically routed based on the project’s QA setup. The task appears in the QA Testing queue.",
      },
      {
        q: "Can QA assign bugs directly to developers?",
        a: "No. QA can create bug reports and set their statuses, but the PM handles routing/assignment back to Developers.",
      },
      {
        q: "How do I resolve tasks that are stuck in QA Testing?",
        a: "Review bug reports related to the task, confirm which Developer is responsible, and ensure the bug lifecycle moves to a resolved state before closure.",
      },
      {
        q: "Where can I view all notifications?",
        a: "Use the Notifications module in your dashboard to see system activity across projects.",
      },
      {
        q: "How do employee reports work?",
        a: "Admin can view company-wide employee reports. Use Reports for activity/performance visibility and export if needed.",
      },
    ],
  },

  [ROLE_KEYS.PM]: {
    guide: [
      {
        title: "Project Manager Overview",
        content:
          "As a PM, you coordinate projects, sprints, and task distribution. Your focus is keeping the workflow moving and the team aligned.",
      },
      {
        title: "Create/manage projects",
        content:
          "Create projects and configure team members. Add Developers, QA, and Business Users so tasks have the right routing targets.",
      },
      {
        title: "Plan the sprint",
        content:
          "Create sprints to group tasks and define sprint timelines. Sprint views help you track delivery status across stages.",
      },
      {
        title: "Create and assign tasks",
        content:
          "Break work into tasks and assign Developers. If you update assignees, tasks will appear in the correct developer queues.",
      },
      {
        title: "Track task progress",
        content:
          "Monitor tasks moving from TODO to In Progress. Keep communication via task comments so blockers are visible.",
      },
      {
        title: "Send tasks to QA Testing",
        content:
          "When work is ready for verification, move the task flow so it enters QA Testing. The system routes QA automatically for that project.",
      },
      {
        title: "Review bugs raised by QA",
        content:
          "When QA reports bugs, review them and route the relevant fix back to the correct Developer.",
      },
      {
        title: "Coordinate re-verification",
        content:
          "After fixes, the task returns to QA Testing for re-verification. Make sure the team completes verification before closure.",
      },
      {
        title: "Close tasks as Done",
        content:
          "Once QA confirms, close tasks as Done. PM can close tasks as part of completing the workflow.",
      },
      {
        title: "Report progress & export",
        content:
          "Use reports and the Export Center to share status and deliverables with Admin and stakeholders.",
      },
    ],
    faq: [
      {
        q: "How do I assign QA for a task?",
        a: "Move the task into QA Testing. The system auto-selects the QA member configured for that project.",
      },
      {
        q: "Can I edit global system settings?",
        a: "No. Platform-wide configuration is restricted to Admin.",
      },
      {
        q: "Where can I see sprint progress?",
        a: "Use the Sprints module to view sprint status, task movement, and overall progress.",
      },
      {
        q: "How do I distribute tasks to developers?",
        a: "Create tasks inside your project/sprint and assign developers in the assignee list. Only configured project members receive task visibility.",
      },
      {
        q: "Why can't I close every task immediately?",
        a: "You can close tasks, but the system still expects QA verification for tasks that require QA pass. Follow the workflow to avoid premature completion.",
      },
      {
        q: "What happens to a bug after QA sets its status?",
        a: "Your job is to review it and route fixes. When the bug is resolved and the task is re-tested, you can close the task after confirmation.",
      },
      {
        q: "Can a Developer close a task that was assigned by PM?",
        a: "Typically, Developers cannot close tasks assigned to them by PM/Admin. They must move such tasks to QA Testing for verification.",
      },
      {
        q: "Can PM manage users?",
        a: "No. User creation/approval and role changes are Admin-only.",
      },
      {
        q: "How do comments help during sprint execution?",
        a: "Comments provide context and help QA/PM understand what changed, what’s blocked, and what’s ready for testing.",
      },
      {
        q: "How do deadlines affect workflow visibility?",
        a: "Deadline changes update sprint/task timelines and reporting. Keep deadlines current to avoid inaccurate status and progress expectations.",
      },
    ],
  },

  [ROLE_KEYS.DEVELOPER]: {
    guide: [
      {
        title: "Developer Overview",
        content:
          "As a Developer, you work on tasks assigned to you and keep their progress moving. Use comments to communicate changes and blockers.",
      },
      {
        title: "View your assigned tasks",
        content:
          "Open your Tasks view to see what’s assigned to you. If you’re creating personal tasks, ensure they are inside a project you belong to.",
      },
      {
        title: "Start work (TODO → In Progress)",
        content:
          "Move tasks to In Progress when development starts. Use updates/comments to keep PM/QA informed.",
      },
      {
        title: "Collaborate through comments",
        content:
          "Add clarifications and update status via task comments so QA understands expected behavior and scope.",
      },
      {
        title: "Finish your work",
        content:
          "When development is complete, determine whether you can close the task or must hand it to QA (depends on whether you created it or it was assigned to you).",
      },
      {
        title: "Hand-off to QA Testing",
        content:
          "If the task must go through verification, move it to QA Testing. QA for that project is routed automatically.",
      },
      {
        title: "Respond to bug feedback",
        content:
          "If QA reports issues, fix the reported problem and help drive the task back to QA Testing for re-check.",
      },
      {
        title: "Re-verify changes",
        content:
          "After fixes, ensure the task returns to QA Testing and wait for QA approval before considering it fully done.",
      },
      {
        title: "Close tasks you created",
        content:
          "You can close tasks only if you personally created them. For assigned tasks, you must use QA Testing hand-off instead.",
      },
      {
        title: "Track your reports & notifications",
        content:
          "Use Reports to review your activity/performance and Notifications to stay updated on changes, comments, and sprint events.",
      },
    ],
    faq: [
      {
        q: "How do I update a task status?",
        a: "Open the task view and select the next allowed status from the status control (based on your permissions and the task’s current stage).",
      },
      {
        q: "Why can I only move tasks to certain statuses?",
        a: "Workflow transitions are permission-gated. Only allowed transitions are enabled for your role.",
      },
      {
        q: "What if a task was assigned to me by Admin/PM?",
        a: "You can work on it and add comments, but you cannot directly close it. Move it to QA Testing for verification.",
      },
      {
        q: "Can I close tasks assigned to me?",
        a: "No. If the task was assigned to you by Admin/PM, you must hand it over to QA Testing. Closing such tasks is restricted to Admin/PM/QA after verification.",
      },
      {
        q: "How do comments help my team?",
        a: "Comments provide context for PM/QA, document decisions, and clarify expected outcomes. Comments are visible to the task stakeholders.",
      },
      {
        q: "How does QA hand-off routing work?",
        a: "When you move a task to QA Testing, the system routes it to the QA member already attached to that project automatically.",
      },
      {
        q: "Can I create my own tasks?",
        a: "Yes, inside projects you’re assigned to. You can manage your personal tasks and close them when appropriate.",
      },
      {
        q: "Can I see other employees’ company-wide reports?",
        a: "No. You can view only your own reports.",
      },
      {
        q: "Can I edit deadlines or projects?",
        a: "No. Project editing/deadline correction is PM/Admin responsibility. You can focus on task work and communication.",
      },
      {
        q: "Why am I not seeing some actions/buttons?",
        a: "Those actions are disabled for your role by permission rules. Use the allowed workflow steps for your role and task ownership.",
      },
    ],
  },

  [ROLE_KEYS.QA]: {
    guide: [
      {
        title: "QA Engineer Overview",
        content:
          "As QA, you verify tasks and ensure requirements are met. If issues are found, you raise bug reports and help drive resolution through re-testing.",
      },
      {
        title: "Review your QA Testing queue",
        content:
          "Open your tasks queue to see items in QA Testing that require verification.",
      },
      {
        title: "Validate requirements and behavior",
        content:
          "Test the task against expected behavior. Confirm acceptance criteria and look for defects or edge cases.",
      },
      {
        title: "Report bugs when needed",
        content:
          "If something fails, create a bug report linked to that specific task. Include severity and clear description.",
      },
      {
        title: "Set bug status as information changes",
        content:
          "Update the bug lifecycle (In Progress, Won’t Fix, Fixed, Reopened, etc.) based on what you observe during follow-up testing.",
      },
      {
        title: "Coordinate with PM/Developers via comments",
        content:
          "Use task comments to explain test results, reproduction steps, or acceptance expectations for the team.",
      },
      {
        title: "Re-test after fixes",
        content:
          "When developers address bugs, the task returns for further QA Testing. Re-verify to ensure the issue is resolved.",
      },
      {
        title: "Mark task ready for completion",
        content:
          "If everything passes and there are no open issues, move/close the task as Done according to your permission level.",
      },
      {
        title: "Stay aligned with workflow rules",
        content:
          "Don’t attempt actions outside QA responsibilities (like assigning bugs to developers). Routing is handled by PM.",
      },
      {
        title: "Review QA reports & activity",
        content:
          "Use Reports to track your QA activity and review progress across sprints.",
      },
    ],
    faq: [
      {
        q: "How do I report a bug?",
        a: "Open the related task in QA Testing and use the Bug Report option to create a bug linked to that task.",
      },
      {
        q: "What should I do if I find a bug?",
        a: "Create a bug report with enough detail for reproduction. Keep the task in QA Testing until the issue is resolved through re-test.",
      },
      {
        q: "When should I move a task to Done?",
        a: "After verification is complete and the task satisfies requirements with no open/unresolved issues.",
      },
      {
        q: "Can QA assign bugs to developers?",
        a: "No. QA can create bug reports and set their statuses, but assigning/routing fixes to developers is managed by PM.",
      },
      {
        q: "How do bug statuses work?",
        a: "Update the bug lifecycle (In Progress, Won’t Fix, Fixed, Reopened). QA uses this to reflect your testing outcomes across iterations.",
      },
      {
        q: "Can QA update global system settings?",
        a: "No. Global settings are restricted to Admin.",
      },
      {
        q: "Can QA create personal tasks?",
        a: "Yes. You can create personal tasks inside assigned projects and manage their progress/closure according to permissions.",
      },
      {
        q: "Where do I see my QA queue?",
        a: "Use the tasks area filtered for QA Testing items assigned to you.",
      },
      {
        q: "What if a task keeps coming back to QA Testing?",
        a: "That means fixes were made (or changes were required). Continue re-verifying until acceptance criteria are met.",
      },
      {
        q: "Can QA edit/delete bug reports?",
        a: "Bug deletion is restricted to Admin. QA may still update bug status and provide test feedback." ,
      },
    ],
  },

  [ROLE_KEYS.BUSINESS_USER]: {
    guide: [
      {
        title: "Business User Overview",
        content:
          "As a Business User, you monitor project progress and provide feedback. You can view reports and status, and leave comments for PM/Dev/QA.",
      },
      {
        title: "Track project status",
        content:
          "Use Projects to monitor current stage, key milestones, and overall workflow progress.",
      },
      {
        title: "Review reports & summaries",
        content:
          "Open the Reports module to view summaries and performance insights relevant to stakeholders.",
      },
      {
        title: "Leave feedback using comments",
        content:
          "Use comments on tasks/projects to clarify requirements, ask questions, or suggest adjustments.",
      },
      {
        title: "Collaborate during QA cycles",
        content:
          "When tasks enter QA Testing, review outcomes and provide product/requirements feedback via comments to ensure correctness.",
      },
      {
        title: "Stay informed via notifications",
        content:
          "Use Notifications to keep track of task updates, sprint changes, and comment activity.",
      },
      {
        title: "Confirm key deliverables",
        content:
          "As tasks move toward Done, confirm that scope and expectations match what the business needs.",
      },
      {
        title: "Report requirement gaps early",
        content:
          "If something doesn’t meet expectations, raise it through comments sooner rather than after completion.",
      },
      {
        title: "Understand role limitations",
        content:
          "Business Users are read-only for tasks/projects (no edit/delete). Your impact comes through feedback and review.",
      },
      {
        title: "Use feedback to improve quality",
        content:
          "Consistent feedback helps PM and QA tighten acceptance, resulting in fewer rework loops.",
      },
    ],
    faq: [
      {
        q: "Can I create tasks?",
        a: "No. Task creation, assignment, and task closure are restricted to PM/Admin (and workflow steps for Dev/QA).",
      },
      {
        q: "Can I edit or delete projects?",
        a: "No. Project editing/deleting is restricted to PM/Admin. Business Users can only view projects and provide comments.",
      },
      {
        q: "Where can I read reports?",
        a: "Use the Reports tab in the sidebar to view summaries and analytics available for your role.",
      },
      {
        q: "Can I comment on tasks or projects?",
        a: "Yes. You can add comments to share feedback and ask questions. PM/Dev/QA will review and act on them.",
      },
      {
        q: "Can I see company-wide employee reports?",
        a: "Typically you can view reports/summaries relevant to business stakeholders. Detailed employee performance reports are restricted to Admin/PM.",
      },
      {
        q: "How do I request a change?",
        a: "Add a comment to the relevant task/project describing what needs to change and why. PM can then adjust scope or create follow-up tasks.",
      },
      {
        q: "What if I disagree with QA results?",
        a: "Use task comments to explain the mismatch (acceptance criteria, expected behavior, screenshots/notes if available) so the team can rework.",
      },
      {
        q: "Can I access bug details?",
        a: "You can often see bug references through the related task. Exact bug management actions (edit/delete) remain restricted to Admin/PM/QA.",
      },
      {
        q: "Do notifications include comment updates?",
        a: "Yes. You’ll receive alerts for relevant activity such as task updates, comment changes, and sprint progress events.",
      },
      {
        q: "Why can’t I perform edits?",
        a: "Because your role is permissioned for read-only viewing and commenting only. Editing is restricted by role-based permissions.",
      },
    ],
  },
};


