import mongoose from "mongoose";
import Story from "../models/storyModel.js";
import Sprint from "../models/sprintModel.js";
import Project from "../models/projectModel.js";

const checkSprintAccess = async (req, sprint) => {
  if (req.user.role === "ADMIN") return true;

  const project = sprint.projectId;
  if (!project) return false;

  // Same logic as sprintController.getSprintById
  const isAuthorized =
    req.user.role === "PM"
      ? project.createdBy?._id?.toString() === req.user.id ||
        project.projectLead?._id?.toString() === req.user.id ||
        project.teamMembers?.some((m) => m._id?.toString() === req.user.id)
      : project.teamMembers?.some((m) => m._id?.toString() === req.user.id);

  return !!isAuthorized;
};

export const createStory = async (req, res) => {
  try {
    if (!["ADMIN", "PM", "DEVELOPER", "QA"].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message:
          "Access denied. Only Admin and Project Managers can create stories.",
      });
    }

    const {
      title,
      description,
      storyPoints,
      priority,
      status,
      assignee,
      acceptanceCriteria,
      sprintId,
    } = req.body;

    const isNonEmptyString = (v) =>
      typeof v === "string" && v.trim().length > 0;

    // If assignee is provided, it must be a valid ObjectId.
    // Otherwise Mongoose throws a CastError and we currently return 500.
    if (assignee !== undefined && assignee !== null && assignee !== "") {
      if (!mongoose.Types.ObjectId.isValid(assignee)) {
        return res.status(400).json({
          success: false,
          message: "assignee must be a valid user id (ObjectId) or blank",
        });
      }
    }

    if (!title || !sprintId) {
      return res.status(400).json({
        success: false,
        message: "title and sprintId are required fields",
      });
    }

    if (
      storyPoints === undefined ||
      storyPoints === null ||
      Number.isNaN(Number(storyPoints))
    ) {
      return res.status(400).json({
        success: false,
        message: "storyPoints is required and must be a number",
      });
    }

    const sprint = await Sprint.findById(sprintId).populate(
      "projectId",
      "name description status priority createdBy projectLead teamMembers",
    );

    if (!sprint) {
      return res
        .status(404)
        .json({ success: false, message: "Sprint not found" });
    }

    const hasAccess = await checkSprintAccess(req, sprint);
    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        message: "Access denied to this sprint's project",
      });
    }

    console.log(
      "[createStory] req.user?.id=",
      req.user?.id,
      "isValid=",
      mongoose.Types.ObjectId.isValid(req.user?.id),
    );

    if (!req.user?.id || !mongoose.Types.ObjectId.isValid(req.user.id)) {
      return res.status(401).json({
        success: false,
        message: "Invalid user id for createdBy",
      });
    }

    const story = await Story.create({
      title: title.trim(),
      description: description || "",
      storyPoints: Number(storyPoints),
      priority,
      status,
      createdBy: new mongoose.Types.ObjectId(req.user.id),
      assignee: assignee || undefined,
      acceptanceCriteria: acceptanceCriteria || "",
      sprintId,
      // storyId auto-generated
    });

    await story.populate([
      { path: "sprintId", select: "name projectId startDate endDate" },
      { path: "createdBy", select: "name email role" },
      { path: "assignee", select: "name email role" },
    ]);

    const createdByName =
      story?.createdBy?.name || story.createdByName || undefined;

    // 🔔 NOTIFICATION: Notify sprint project users about new story
    try {
      const { default: createNotification } =
        await import("../utils/createNotification.js");
      const { getNotificationTargets } =
        await import("../utils/notificationTargets.js");

      const projectId =
        story?.sprintId?.projectId?._id || story?.sprintId?.projectId;
      const targetUserIds = await getNotificationTargets(
        projectId,
        null,
        "storyCreated",
      );

      await createNotification({
        title: `New Story Created: ${story.title}`,
        message: `${req.user.name} created story "${story.title}" in sprint "${story.sprintId?.name || "Sprint"}"`,
        type: "storyCreated",
        activityType: "create",
        targetUserIds,
        projectId,
        sprintId: story.sprintId?._id || story.sprintId,
        taskId: null,
        performedBy: req.user.id,
        metadata: {
          storyId: story._id,
          priority: story.priority,
          status: story.status,
          storyPoints: story.storyPoints,
        },
      });
    } catch (notifError) {
      console.warn("Story create notification failed:", notifError.message);
    }

    res.status(201).json({
      success: true,
      message: "Story created successfully",
      story: { ...story.toObject(), createdByName },
    });
  } catch (error) {
    console.error("STORY CREATE ERROR:", error.message);
    res.status(500).json({ success: false, error: error.message });
  }
};

export const getStoriesBySprint = async (req, res) => {
  try {
    const { sprintId } = req.query;

    if (!sprintId) {
      return res.status(400).json({
        success: false,
        message: "sprintId query param is required",
      });
    }

    const sprint = await Sprint.findById(sprintId).populate(
      "projectId",
      "name createdBy projectLead teamMembers",
    );

    if (!sprint) {
      return res
        .status(404)
        .json({ success: false, message: "Sprint not found" });
    }

    const hasAccess = await checkSprintAccess(req, sprint);
    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        message: "Access denied to this sprint's project",
      });
    }

    const stories = await Story.find({ sprintId })
      .populate("createdBy", "name email role")
      .populate("assignee", "name email role")

      .sort({ createdAt: 1 });

    // Ensure frontend can always read createdBy name
    // (frontend expects story.createdBy.name or story.createdByName)
    const storiesNormalized = stories.map((s) => {
      const obj = s.toObject();
      return {
        ...obj,
        createdByName: obj?.createdBy?.name || obj?.createdByName || undefined,
      };
    });

    res.status(200).json({ success: true, data: storiesNormalized });
  } catch (error) {
    console.error("STORY LIST ERROR:", error.message);
    res.status(500).json({ success: false, error: error.message });
  }
};

export const getStoryById = async (req, res) => {
  try {
    const { id } = req.params;
    const story = await Story.findById(id).populate("sprintId");

    if (!story) {
      return res
        .status(404)
        .json({ success: false, message: "Story not found" });
    }

    const sprint = await Sprint.findById(story.sprintId).populate(
      "projectId",
      "name createdBy projectLead teamMembers",
    );

    if (!sprint) {
      return res
        .status(404)
        .json({ success: false, message: "Sprint not found" });
    }

    const hasAccess = await checkSprintAccess(req, sprint);
    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        message: "Access denied to this sprint's project",
      });
    }

    await story.populate("createdBy", "name email role");
    await story.populate("assignee", "name email role");
    // Ensure frontend can always read createdByName
    if (story?.toObject) {
      const obj = story.toObject();
      obj.createdByName =
        story.createdBy?.name || story.createdByName || undefined;
      return res.status(200).json({ success: true, story: obj });
    }

    res.status(200).json({ success: true, story });
  } catch (error) {
    console.error("STORY GET BY ID ERROR:", error.message);
    res.status(500).json({ success: false, error: error.message });
  }
};

export const updateStory = async (req, res) => {
  try {
    const userRole = req.user.role;
    const allowedRoles = ["ADMIN", "PM", "DEVELOPER", "QA"];

    if (!allowedRoles.includes(userRole)) {
      return res.status(403).json({
        success: false,
        message: "Access denied. Your role is not allowed to update stories.",
      });
    }

    const { id } = req.params;

    const story = await Story.findById(id);
    if (!story) {
      return res
        .status(404)
        .json({ success: false, message: "Story not found" });
    }

    // Admin/PM can update any story.
    // QA/Developer can update only their own stories.
    if (!["ADMIN", "PM"].includes(userRole)) {
      const createdById =
        story?.createdBy?.toString?.() || story?.createdBy?.toString;
      const requesterId = req.user?.id?.toString?.() || req.user?.id;

      if (!createdById || !requesterId || createdById !== requesterId) {
        return res.status(403).json({
          success: false,
          message: "Access denied. You can only update your own stories.",
        });
      }
    }

    const sprint = await Sprint.findById(story.sprintId).populate(
      "projectId",
      "name createdBy projectLead teamMembers",
    );

    if (!sprint) {
      return res
        .status(404)
        .json({ success: false, message: "Sprint not found" });
    }

    const hasAccess = await checkSprintAccess(req, sprint);
    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        message: "Access denied to this sprint's project",
      });
    }

    const {
      title,
      description,
      storyPoints,
      priority,
      status,
      assignee,
      acceptanceCriteria,
      sprintId,
    } = req.body;

    // sprintId change: allow but validate it matches access
    if (sprintId && sprintId.toString() !== story.sprintId.toString()) {
      const newSprint = await Sprint.findById(sprintId).populate(
        "projectId",
        "name createdBy projectLead teamMembers",
      );
      if (!newSprint) {
        return res
          .status(404)
          .json({ success: false, message: "New sprint not found" });
      }
      const ok = await checkSprintAccess(req, newSprint);
      if (!ok) {
        return res.status(403).json({
          success: false,
          message: "Access denied to the new sprint's project",
        });
      }
      story.sprintId = sprintId;
    }

    if (title !== undefined) story.title = title;
    if (description !== undefined) story.description = description;
    if (storyPoints !== undefined) story.storyPoints = Number(storyPoints);
    if (priority !== undefined) story.priority = priority;
    if (status !== undefined) story.status = status;
    if (assignee !== undefined) story.assignee = assignee || undefined;
    if (acceptanceCriteria !== undefined)
      story.acceptanceCriteria = acceptanceCriteria;

    await story.save();
    await story.populate([
      { path: "sprintId", select: "name projectId" },
      { path: "assignee", select: "name email role" },
    ]);

    // 🔔 NOTIFICATION: Notify sprint project users about story update
    try {
      const { default: createNotification } =
        await import("../utils/createNotification.js");
      const { getNotificationTargets } =
        await import("../utils/notificationTargets.js");

      const projectId =
        story?.sprintId?.projectId?._id || story?.sprintId?.projectId;
      const targetUserIds = await getNotificationTargets(
        projectId,
        null,
        "storyUpdated",
      );

      await createNotification({
        title: `Story Updated: ${story.title}`,
        message: `${req.user.name} updated story "${story.title}"`,
        type: "storyUpdated",
        activityType: "update",
        targetUserIds,
        projectId,
        sprintId: story.sprintId?._id || story.sprintId,
        performedBy: req.user.id,
        metadata: {
          storyId: story._id,
          updatedFields: Object.keys(req.body || {}).filter(
            (k) => req.body[k] !== undefined,
          ),
        },
      });
    } catch (notifError) {
      console.warn("Story update notification failed:", notifError.message);
    }

    res
      .status(200)
      .json({ success: true, message: "Story updated successfully", story });
  } catch (error) {
    console.error("STORY UPDATE ERROR:", error.message);
    res.status(500).json({ success: false, error: error.message });
  }
};

export const deleteStory = async (req, res) => {
  try {
    if (!["ADMIN", "PM"].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message:
          "Access denied. Only Admin and Project Managers can delete stories.",
      });
    }

    const { id } = req.params;
    const story = await Story.findById(id);

    if (!story) {
      return res
        .status(404)
        .json({ success: false, message: "Story not found" });
    }

    const sprint = await Sprint.findById(story.sprintId).populate(
      "projectId",
      "name createdBy projectLead teamMembers",
    );

    if (!sprint) {
      return res
        .status(404)
        .json({ success: false, message: "Sprint not found" });
    }

    const hasAccess = await checkSprintAccess(req, sprint);
    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        message: "Access denied to this sprint's project",
      });
    }

    await Story.findByIdAndDelete(id);

    // 🔔 NOTIFICATION: Notify sprint project users about story deletion
    try {
      const { default: createNotification } =
        await import("../utils/createNotification.js");
      const { getNotificationTargets } =
        await import("../utils/notificationTargets.js");

      const projectId = sprint?.projectId?._id || sprint?.projectId;
      const targetUserIds = await getNotificationTargets(
        projectId,
        null,
        "storyDeleted",
      );

      await createNotification({
        title: `Story Deleted: ${story.title}`,
        message: `${req.user.name} deleted story "${story.title}"`,
        type: "storyDeleted",
        activityType: "delete",
        targetUserIds,
        projectId,
        sprintId: sprint?._id,
        performedBy: req.user.id,
        metadata: {
          storyId: story._id,
        },
      });
    } catch (notifError) {
      console.warn("Story delete notification failed:", notifError.message);
    }

    res
      .status(200)
      .json({ success: true, message: "Story deleted successfully" });
  } catch (error) {
    console.error("STORY DELETE ERROR:", error.message);
    res.status(500).json({ success: false, error: error.message });
  }
};

export const getSprintTotalStoryPoints = async (req, res) => {
  try {
    const { sprintId } = req.params;
    const result = await Story.aggregate([
      { $match: { sprintId } },
      { $group: { _id: "$sprintId", total: { $sum: "$storyPoints" } } },
    ]);

    const totalStoryPoints = result?.[0]?.total || 0;
    res.status(200).json({ success: true, totalStoryPoints });
  } catch (error) {
    console.error("SPRINT TOTAL STORY POINTS ERROR:", error.message);
    res.status(500).json({ success: false, error: error.message });
  }
};

export const getStoryComments = async (req, res) => {
  try {
    const { id } = req.params;
    const story = await Story.findById(id)
      .populate("comments.user", "name role")
      .populate("sprintId");

    if (!story) {
      return res
        .status(404)
        .json({ success: false, message: "Story not found" });
    }

    const sprint = await Sprint.findById(story.sprintId).populate(
      "projectId",
      "name createdBy projectLead teamMembers",
    );

    if (!sprint) {
      return res
        .status(404)
        .json({ success: false, message: "Sprint not found" });
    }

    const hasAccess = await checkSprintAccess(req, sprint);
    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        message: "Access denied to this sprint's project",
      });
    }

    res.status(200).json({ success: true, comments: story.comments || [] });
  } catch (error) {
    console.error("GET STORY COMMENTS ERROR:", error.message);
    res.status(500).json({ success: false, error: error.message });
  }
};

export const addStoryComment = async (req, res) => {
  try {
    const { id } = req.params;
    const { text } = req.body;

    if (!text || !text.trim()) {
      return res
        .status(400)
        .json({ success: false, message: "Comment text required" });
    }

    const story = await Story.findById(id).populate("sprintId");
    if (!story) {
      return res
        .status(404)
        .json({ success: false, message: "Story not found" });
    }

    const sprint = await Sprint.findById(story.sprintId).populate(
      "projectId",
      "name createdBy projectLead teamMembers",
    );

    if (!sprint) {
      return res
        .status(404)
        .json({ success: false, message: "Sprint not found" });
    }

    const hasAccess = await checkSprintAccess(req, sprint);
    if (!hasAccess) {
      return res.status(403).json({
        success: false,
        message: "Access denied to this sprint's project",
      });
    }

    story.comments = story.comments || [];
    story.comments.push({
      user: req.user.id,
      text: text.trim(),
    });

    await story.save();

    await story.populate("comments.user", "name role");

    res.status(201).json({ success: true, comments: story.comments || [] });
  } catch (error) {
    console.error("ADD STORY COMMENT ERROR:", error.message);
    res.status(500).json({ success: false, error: error.message });
  }
};
