import Task from "../../models/taskModel.js";
import Project from "../../models/projectModel.js";
import mongoose from "mongoose";

const TASK_STATUSES = new Set([
  "TODO",
  "IN_PROGRESS",
  "ON_HOLD",
  "QA_TESTING",
  "DONE",
]);
const getStatusCondition = (value) => {
  const statuses = String(value || "")
    .split(",")
    .map((status) => status.trim().toUpperCase())
    .filter((status) => TASK_STATUSES.has(status));
  if (statuses.length === 0) return null;
  return statuses.length === 1 ? statuses[0] : { $in: statuses };
};

const escapeRegex = (value = "") =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const matchesSearchQuery = (task, query) => {
  const q = query.trim();
  if (!q) return true;
  const regex = new RegExp(escapeRegex(q), "i");

  if (regex.test(task.title || "")) return true;
  if (regex.test(task.description || "")) return true;
  if (regex.test(task.projectId?.name || "")) return true;
  if (regex.test(task.createdBy?.name || "")) return true;
  if (regex.test(task.createdBy?.email || "")) return true;
  return task.assignees?.some(
    (a) => regex.test(a.name || "") || regex.test(a.email || ""),
  );
};

const buildAccessibleTaskFilter = async (req) => {
  const { status, priority, projectId } = req.query;
  const filter = {};

  const statusCondition = getStatusCondition(status);
  if (statusCondition) {
    filter.status = statusCondition;
  }

  if (priority && priority !== "ALL") {
    filter.priority = priority;
  }

  if (req.user.role === "ADMIN") {
    if (projectId) {
      filter.projectId = mongoose.Types.ObjectId.isValid(projectId)
        ? new mongoose.Types.ObjectId(projectId)
        : projectId;
    }
    return filter;
  }

  const userProjects = await Project.find({
    $or: [
      { createdBy: req.user.id },
      { projectLead: req.user.id },
      { teamMembers: req.user.id },
    ],
  }).select("_id");

  const userProjectIds = userProjects.map((p) => p._id);

  if (req.user.role === "PM") {
    if (projectId) {
      if (
        !userProjectIds.some((id) => id.toString() === projectId.toString())
      ) {
        throw new Error(
          "Access denied: You are not assigned to the requested project.",
        );
      }
      filter.projectId = mongoose.Types.ObjectId.isValid(projectId)
        ? new mongoose.Types.ObjectId(projectId)
        : projectId;
      return filter;
    }

    filter.projectId = { $in: userProjectIds };
    return filter;
  }

  if (projectId) {
    if (!userProjectIds.some((id) => id.toString() === projectId.toString())) {
      throw new Error(
        "Access denied: You are not assigned to the requested project.",
      );
    }
    filter.projectId = mongoose.Types.ObjectId.isValid(projectId)
      ? new mongoose.Types.ObjectId(projectId)
      : projectId;
    return filter;
  }

  return {
    ...filter,
    $or: [{ assignees: req.user.id }, { projectId: { $in: userProjectIds } }],
  };
};

const parsePaginationParams = (req) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);

  let limit;

  // If no limit provided â†’ return all data
  if (!req.query.limit) {
    limit = null;
  } else {
    limit = Math.max(parseInt(req.query.limit, 10) || 20, 1);
  }

  const skip = limit ? (page - 1) * limit : 0;

  return { page, limit, skip };
};

const filterTasksBySearch = (tasks, q) => {
  if (!q?.trim()) return tasks;
  return tasks.filter((task) => matchesSearchQuery(task, q));
};

const getCreatedAtRangeMatch = (filterCreated) => {
  if (!filterCreated || filterCreated === "ALL") return null;

  const now = new Date();
  now.setHours(0, 0, 0, 0);

  const toISODateStart = (d) => {
    const x = new Date(d);
    x.setHours(0, 0, 0, 0);
    return x;
  };

  const from = (() => {
    switch (filterCreated) {
      case "TODAY":
        return toISODateStart(now);
      case "LAST_7_DAYS": {
        const x = new Date(now);
        x.setDate(x.getDate() - 6);
        return toISODateStart(x);
      }
      case "LAST_30_DAYS": {
        const x = new Date(now);
        x.setDate(x.getDate() - 29);
        return toISODateStart(x);
      }
      case "THIS_MONTH":
        return new Date(now.getFullYear(), now.getMonth(), 1);
      default:
        return null;
    }
  })();

  if (!from) return null;

  const to = (() => {
    switch (filterCreated) {
      case "TODAY":
      case "LAST_7_DAYS":
      case "LAST_30_DAYS":
        return now;
      case "THIS_MONTH":
        return new Date(now.getFullYear(), now.getMonth() + 1, 0);
      default:
        return now;
    }
  })();

  return { $gte: from, $lte: to };
};

const buildOverdueMatch = (overdue) => {
  if (overdue !== "true" && overdue !== true) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return {
    $and: [
      { dueDate: { $ne: null } },
      { status: { $ne: "DONE" } },
      { dueDate: { $lt: today } },
    ],
  };
};

const paginateTasks = (tasks, page, limit) => {
  const total = tasks.length;
  const pages = Math.max(Math.ceil(total / limit), 1);
  const start = (page - 1) * limit;
  return {
    tasks: tasks.slice(start, start + limit),
    pagination: { page, limit, pages, total },
  };
};

// ================= GLOBAL TASK SEARCH =================
export const searchTasksGlobal = async (req, res) => {
  try {
    const { q } = req.query;
    const filter = await buildAccessibleTaskFilter(req);
    const { page, limit, skip } = parsePaginationParams(req);

    const baseMatch = {
      ...filter,
      ...buildOverdueMatch(req.query.overdue),
    };
    const range = getCreatedAtRangeMatch(
      req.query.createdAtRange || req.query.filterCreated,
    );
    if (range) baseMatch.createdAt = range;
    const pipeline = [{ $match: baseMatch }];
    if (q?.trim()) {
      const regex = new RegExp(escapeRegex(q.trim()), "i");
      pipeline.push(
        {
          $lookup: {
            from: "users",
            localField: "assignees",
            foreignField: "_id",
            as: "searchAssignees",
          },
        },
        {
          $lookup: {
            from: "projects",
            localField: "projectId",
            foreignField: "_id",
            as: "searchProjects",
          },
        },
        {
          $lookup: {
            from: "users",
            localField: "createdBy",
            foreignField: "_id",
            as: "searchCreators",
          },
        },
        {
          $match: {
            $or: [
              { title: regex },
              { description: regex },
              { "searchProjects.name": regex },
              { "searchAssignees.name": regex },
              { "searchAssignees.email": regex },
              { "searchCreators.name": regex },
              { "searchCreators.email": regex },
            ],
          },
        },
      );
    }
    pipeline.push(
      { $sort: { createdAt: -1, _id: -1 } },
      {
        $facet: {
          rows: [
            { $skip: skip },
            ...(limit ? [{ $limit: limit }] : []),
            { $project: { _id: 1 } },
          ],
          meta: [
            {
              $group: {
                _id: null,
                total: { $sum: 1 },
                todo: { $sum: { $cond: [{ $eq: ["$status", "TODO"] }, 1, 0] } },
                progress: {
                  $sum: { $cond: [{ $eq: ["$status", "IN_PROGRESS"] }, 1, 0] },
                },
                onHold: {
                  $sum: { $cond: [{ $eq: ["$status", "ON_HOLD"] }, 1, 0] },
                },
                qaTesting: {
                  $sum: { $cond: [{ $eq: ["$status", "QA_TESTING"] }, 1, 0] },
                },
                done: { $sum: { $cond: [{ $eq: ["$status", "DONE"] }, 1, 0] } },
                overdue: {
                  $sum: {
                    $cond: [
                      {
                        $and: [
                          { $ne: ["$dueDate", null] },
                          { $ne: ["$status", "DONE"] },
                          {
                            $lt: [
                              "$dueDate",
                              new Date(new Date().setHours(0, 0, 0, 0)),
                            ],
                          },
                        ],
                      },
                      1,
                      0,
                    ],
                  },
                },
              },
            },
          ],
        },
      },
    );
    const [result] = await Task.aggregate(pipeline).allowDiskUse(true);
    const ids = result?.rows?.map((row) => row._id) || [];
    const docs = ids.length
      ? await Task.find({ _id: { $in: ids } })
          .populate("assignees", "name email role")
          .populate("projectId", "name projectLead createdBy teamMembers")
          .populate("createdBy", "name email role")
          .populate("closedBy", "name email role")
          .lean()
      : [];
    const byId = new Map(docs.map((task) => [String(task._id), task]));
    const summary = result?.meta?.[0] || {
      total: 0,
      todo: 0,
      progress: 0,
      onHold: 0,
      qaTesting: 0,
      done: 0,
      overdue: 0,
    };
    delete summary._id;
    const total = summary.total;
    res.json({
      success: true,
      data: ids.map((id) => byId.get(String(id))).filter(Boolean),
      summary,
      pagination: {
        page,
        limit,
        total,
        pages: limit ? Math.max(Math.ceil(total / limit), 1) : 1,
      },
    });
  } catch (error) {
    console.error("GLOBAL TASK SEARCH ERROR:", error.message);
    res.status(500).json({ error: error.message });
  }
};

// ================= TASK SUMMARY =================
export const getTaskSummary = async (req, res) => {
  try {
    const { q, status, priority, projectId } = req.query;

    // Base RBAC filter (project/assignee access)
    const filter = await buildAccessibleTaskFilter(req);

    const statusCondition = getStatusCondition(status);
    if (statusCondition) filter.status = statusCondition;
    if (priority && priority !== "ALL") filter.priority = priority;
    if (projectId)
      filter.projectId = mongoose.Types.ObjectId.isValid(projectId)
        ? new mongoose.Types.ObjectId(projectId)
        : projectId;
    const range = getCreatedAtRangeMatch(
      req.query.createdAtRange || req.query.filterCreated,
    );
    if (range) filter.createdAt = range;

    if (
      typeof filter.projectId === "string" &&
      mongoose.Types.ObjectId.isValid(filter.projectId)
    ) {
      filter.projectId = new mongoose.Types.ObjectId(filter.projectId);
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const pipeline = [];

    // RBAC + optional filters
    pipeline.push({ $match: filter });

    // Optional search (q) using aggregation + lookups
    if (q?.trim()) {
      const regex = new RegExp(escapeRegex(q.trim()), "i");

      pipeline.push(
        {
          $lookup: {
            from: "users",
            localField: "assignees",
            foreignField: "_id",
            as: "assigneesDocs",
          },
        },
        {
          $lookup: {
            from: "projects",
            localField: "projectId",
            foreignField: "_id",
            as: "projectDocs",
          },
        },
        {
          $lookup: {
            from: "users",
            localField: "createdBy",
            foreignField: "_id",
            as: "createdByDocs",
          },
        },
        {
          $match: {
            $or: [
              { title: { $regex: regex } },
              { description: { $regex: regex } },
              { "projectDocs.name": { $regex: regex } },
              { "createdByDocs.name": { $regex: regex } },
              { "createdByDocs.email": { $regex: regex } },
              {
                $expr: {
                  $gt: [
                    {
                      $size: {
                        $filter: {
                          input: "$assigneesDocs",
                          as: "a",
                          cond: {
                            $or: [
                              {
                                $regexMatch: {
                                  input: "$$a.name",
                                  regex: regex,
                                },
                              },
                              {
                                $regexMatch: {
                                  input: "$$a.email",
                                  regex: regex,
                                },
                              },
                            ],
                          },
                        },
                      },
                    },
                    0,
                  ],
                },
              },
            ],
          },
        },
      );
    }

    // Aggregate counts in DB
    pipeline.push({
      $group: {
        _id: null,
        total: { $sum: 1 },
        todo: {
          $sum: { $cond: [{ $eq: ["$status", "TODO"] }, 1, 0] },
        },
        progress: {
          $sum: {
            $cond: [{ $eq: ["$status", "IN_PROGRESS"] }, 1, 0],
          },
        },
        onHold: {
          $sum: { $cond: [{ $eq: ["$status", "ON_HOLD"] }, 1, 0] },
        },
        qaTesting: {
          $sum: {
            $cond: [{ $eq: ["$status", "QA_TESTING"] }, 1, 0],
          },
        },
        done: {
          $sum: { $cond: [{ $eq: ["$status", "DONE"] }, 1, 0] },
        },
        overdue: {
          $sum: {
            $cond: [
              {
                $and: [
                  { $ne: ["$dueDate", null] },
                  { $ne: ["$status", "DONE"] },
                  { $lt: ["$dueDate", today] },
                ],
              },
              1,
              0,
            ],
          },
        },
      },
    });

    const result = await Task.aggregate(pipeline);
    const summary = result?.[0] || {
      total: 0,
      todo: 0,
      progress: 0,
      onHold: 0,
      qaTesting: 0,
      done: 0,
      overdue: 0,
    };

    res.json({
      success: true,
      data: summary,
    });
  } catch (error) {
    console.error("TASK SUMMARY ERROR:", error.message);
    res.status(500).json({ error: error.message });
  }
};
