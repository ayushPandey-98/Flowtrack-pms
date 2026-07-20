import Task from "../../models/taskModel.js";
import User from "../../models/userModel.js";
import Project from "../../models/projectModel.js";

export const importTasks = async (req, res) => {
  try {
    if (req.user.role !== "ADMIN" && req.user.role !== "PM") {
      return res.status(403).json({
        message: "Access denied: Only Admin and PM can import tasks",
      });
    }

    const { projectId, tasks: taskRows, defaultAssigneeId } = req.body;

    if (!projectId) {
      return res.status(400).json({ message: "Project ID is required" });
    }

    if (!Array.isArray(taskRows) || taskRows.length === 0) {
      return res.status(400).json({ message: "No task rows provided" });
    }

    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }

    // Collect all assignee names and emails from rows for batch lookup
    const allIdentifiers = new Set();
    taskRows.forEach((row) => {
      if (row.assignees) {
        row.assignees
          .split(",")
          .map((e) => e.trim())
          .filter(Boolean)
          .forEach((e) => allIdentifiers.add(e));
      }
    });

    const identifierToUser = new Map();
    if (allIdentifiers.size > 0) {
      // Try to match by name OR email
      const allUsers = await User.find({}).select("_id email name role");

      for (const identifier of allIdentifiers) {
        const identifierLower = identifier.toLowerCase();

        // Try exact name match first (case-insensitive)
        let matchedUser = allUsers.find(
          (u) => u.name && u.name.toLowerCase() === identifierLower,
        );

        // If not found by name, try email match
        if (!matchedUser) {
          matchedUser = allUsers.find(
            (u) => u.email && u.email.toLowerCase() === identifierLower,
          );
        }

        if (matchedUser) {
          identifierToUser.set(identifier, matchedUser);
        }
      }
    }

    // Validate default assignee if provided
    let defaultUser = null;
    if (defaultAssigneeId) {
      defaultUser = await User.findById(defaultAssigneeId).select(
        "_id email name role",
      );
    }

    const results = [];
    const createdTasks = [];

    const { default: createNotification } =
      await import("../utils/createNotification.js");
    const { getNotificationTargets } =
      await import("../utils/notificationTargets.js");

    const parseImportDate = (value) => {
      // Accept:
      // - Date objects
      // - YYYY-MM-DD strings
      // - Excel serial date numbers (and also numeric strings)
      // - Other date strings parsable by JS Date
      if (value === null || value === undefined || value === "") return null;

      if (value instanceof Date) {
        const d = new Date(value);
        return isNaN(d.getTime()) ? null : d;
      }

      if (typeof value === "number") {
        const d = new Date(Math.round((value - 25569) * 86400 * 1000));
        return isNaN(d.getTime()) ? null : d;
      }

      const str = String(value).trim();
      if (!str) return null;

      // Excel serial sometimes comes as string
      if (/^\d+(\.\d+)?$/.test(str)) {
        const num = Number(str);
        const d = new Date(Math.round((num - 25569) * 86400 * 1000));
        return isNaN(d.getTime()) ? null : d;
      }

      // YYYY-MM-DD (avoid timezone parsing quirks by appending midnight UTC)
      if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
        const d = new Date(str + "T00:00:00.000Z");
        return isNaN(d.getTime()) ? null : d;
      }

      const d = new Date(str);
      return isNaN(d.getTime()) ? null : d;
    };

    const projectStart = project?.startDate
      ? parseImportDate(project.startDate)
      : null;

    for (let i = 0; i < taskRows.length; i++) {
      const row = taskRows[i];
      const rowNum = i + 1;
      const errors = [];

      if (!row.title || !row.title.trim()) {
        errors.push("Title is required");
      }
      if (!row.dueDate) {
        errors.push("DueDate is required");
      }

      // Validate start date format and relationships
      let startDateObj = null;
      if (row.startDate) {
        startDateObj = parseImportDate(row.startDate);
        if (!startDateObj) {
          errors.push("Invalid StartDate format. Use YYYY-MM-DD");
        } else if (projectStart && startDateObj < projectStart) {
          errors.push(
            `StartDate cannot be before project start date (${projectStart.toLocaleDateString()})`,
          );
        }
      }

      let dueDateObj = null;
      if (row.dueDate) {
        dueDateObj = parseImportDate(row.dueDate);
        if (!dueDateObj) {
          errors.push("Invalid DueDate format. Use YYYY-MM-DD");
        } else if (startDateObj && dueDateObj < startDateObj) {
          errors.push("DueDate must be on or after StartDate");
        }
      }

      let createdDateObj = null;
      if (row.createdDate) {
        createdDateObj = parseImportDate(row.createdDate);
        if (!createdDateObj) {
          errors.push("Invalid Created Date format. Use YYYY-MM-DD");
        }
      }

      // Resolve assignees (skip missing users, allow empty list)
      const assigneeIds = [];
      if (row.assignees) {
        const identifiers = row.assignees
          .split(",")
          .map((e) => e.trim())
          .filter(Boolean);

        for (const identifier of identifiers) {
          const u = identifierToUser.get(identifier);
          if (u && u.role !== "ADMIN" && u.role !== "PM") {
            assigneeIds.push(u._id.toString());
          }
        }
      }

      // Deduplicate assignees
      const uniqueAssigneeIds = [...new Set(assigneeIds)];

      // Fallback to default assignee if provided and valid
      let finalAssignees = uniqueAssigneeIds;
      if (
        finalAssignees.length === 0 &&
        defaultUser &&
        defaultUser.role !== "ADMIN" &&
        defaultUser.role !== "PM"
      ) {
        finalAssignees = [defaultUser._id.toString()];
      }

      // Validate priority
      const priority = ["Low", "Medium", "High"].includes(row.priority)
        ? row.priority
        : "Medium";

      // Validate status
      const status = [
        "TODO",
        "IN_PROGRESS",
        "ON_HOLD",
        "QA_TESTING",
        "DONE",
      ].includes(row.status)
        ? row.status
        : "TODO";

      if (errors.length > 0) {
        console.log(`Row ${rowNum}: Validation errors:`, errors);
        results.push({
          row: rowNum,
          title: row.title || "",
          status: "error",
          errors,
        });
        continue;
      }

      try {
        const task = await Task.create({
          title: row.title.trim(),
          description: (row.description || "").trim(),
          projectId,
          assignees: finalAssignees,
          createdBy: req.user.id,
          priority,
          startDate: startDateObj,
          dueDate: dueDateObj,
          status,
          assignedAt: new Date(),
          closedBy: status === "DONE" ? req.user.id : null,
          closedAt: status === "DONE" ? new Date() : null,
          ...(createdDateObj ? { createdAt: createdDateObj } : {}),
        });

        await task.populate([
          { path: "assignees", select: "name email role _id" },
          { path: "projectId", select: "name" },
          { path: "createdBy", select: "name email role" },
          { path: "closedBy", select: "name email role" },
        ]);

        // Notification
        try {
          const targetUserIds = await getNotificationTargets(
            projectId,
            task._id,
            "taskCreated",
          );

          await createNotification({
            title: `New Task Created: ${task.title}`,
            message: `${req.user.name} created "${task.title}" in "${project.name}" via import`,
            type: "taskCreated",
            activityType: "create",
            targetUserIds,
            taskId: task._id,
            projectId,
            performedBy: req.user.id,
            metadata: {
              priority: task.priority,
              dueDate: task.dueDate,
              status: task.status,
              source: "excel_import",
            },
          });
        } catch (notifErr) {
          console.warn("Import notification failed:", notifErr.message);
        }

        createdTasks.push(task);
        results.push({
          row: rowNum,
          title: task.title,
          status: "success",
          taskId: task._id,
        });
      } catch (createErr) {
        results.push({
          row: rowNum,
          title: row.title || "",
          status: "error",
          errors: [createErr.message || "Failed to create task"],
        });
      }
    }

    res.status(201).json({
      message: `Import complete: ${createdTasks.length} of ${taskRows.length} tasks created`,
      successCount: createdTasks.length,
      errorCount: taskRows.length - createdTasks.length,
      results,
      data: createdTasks,
    });
  } catch (error) {
    console.error("TASK IMPORT ERROR:", error.message);
    res.status(500).json({ error: error.message });
  }
};

