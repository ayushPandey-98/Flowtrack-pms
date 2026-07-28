import mongoose from "mongoose";
import ClientGroup from "../models/clientGroupModel.js";
import Project from "../models/projectModel.js";

const CLIENT_GROUP_STATUSES = ["Planning", "Active", "Done"];
const normalizeClientGroupStatus = (status) => {
  const value = String(status || "Active").trim();
  return value === "Planing" || value === "In Progress" ? "Planning" : value;
};

const populateGroup = (query) =>
  query
    .populate(
      "projects",
      "name description status priority startDate endDate createdAt updatedAt",
    )
    .populate("createdBy", "name email")
    .lean();

export const getClientGroups = async (_req, res) => {
  try {
    const groups = await populateGroup(
      ClientGroup.find().sort({ createdAt: -1 }),
    );
    res.json({ success: true, data: groups });
  } catch (error) {
    console.error("Get client groups error:", error);
    res
      .status(500)
      .json({ success: false, message: "Unable to load client groups" });
  }
};

export const createClientGroup = async (req, res) => {
  try {
    const name = String(req.body.name || "").trim();
    const description = String(req.body.description || "").trim();
    const status = normalizeClientGroupStatus(req.body.status);
    const projects = [
      ...new Set(Array.isArray(req.body.projects) ? req.body.projects : []),
    ];

    if (!name) {
      return res
        .status(400)
        .json({ success: false, message: "Client group name is required" });
    }
    if (!CLIENT_GROUP_STATUSES.includes(status)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid client group status" });
    }
    if (name.length > 500 || description.length > 2000) {
      return res
        .status(400)
        .json({ success: false, message: "Name or description is too long" });
    }
    if (!projects.length) {
      return res
        .status(400)
        .json({ success: false, message: "Select at least one project" });
    }
    if (projects.some((id) => !mongoose.isValidObjectId(id))) {
      return res.status(400).json({
        success: false,
        message: "One or more project IDs are invalid",
      });
    }

    const projectCount = await Project.countDocuments({
      _id: { $in: projects },
    });
    if (projectCount !== projects.length) {
      return res.status(400).json({
        success: false,
        message: "One or more selected projects no longer exist",
      });
    }

    const existing = await ClientGroup.findOne({ name }).collation({
      locale: "en",
      strength: 2,
    });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: "A client group with this name already exists",
      });
    }

    const created = await ClientGroup.create({
      name,
      description,
      status,
      projects,
      createdBy: req.user.id,
    });
    const group = await populateGroup(ClientGroup.findById(created._id));
    res.status(201).json({
      success: true,
      message: "Client group created successfully",
      data: group,
    });
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "A client group with this name already exists",
      });
    }
    console.error("Create client group error:", error);
    res
      .status(500)
      .json({ success: false, message: "Unable to create client group" });
  }
};

export const updateClientGroup = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid client group ID" });
    }
    const name = String(req.body.name || "").trim();
    const description = String(req.body.description || "").trim();
    const status = normalizeClientGroupStatus(req.body.status);
    const projects = [
      ...new Set(Array.isArray(req.body.projects) ? req.body.projects : []),
    ];
    if (!name)
      return res
        .status(400)
        .json({ success: false, message: "Client group name is required" });
    if (!CLIENT_GROUP_STATUSES.includes(status))
      return res
        .status(400)
        .json({ success: false, message: "Invalid client group status" });
    if (name.length > 500 || description.length > 2000)
      return res
        .status(400)
        .json({ success: false, message: "Name or description is too long" });
    if (!projects.length)
      return res
        .status(400)
        .json({ success: false, message: "Select at least one project" });
    if (projects.some((id) => !mongoose.isValidObjectId(id)))
      return res.status(400).json({
        success: false,
        message: "One or more project IDs are invalid",
      });
    const projectCount = await Project.countDocuments({
      _id: { $in: projects },
    });
    if (projectCount !== projects.length)
      return res.status(400).json({
        success: false,
        message: "One or more selected projects no longer exist",
      });
    const duplicate = await ClientGroup.findOne({
      name,
      _id: { $ne: req.params.id },
    }).collation({ locale: "en", strength: 2 });
    if (duplicate)
      return res.status(409).json({
        success: false,
        message: "A client group with this name already exists",
      });
    const updated = await ClientGroup.findByIdAndUpdate(
      req.params.id,
      { name, description, status, projects },
      { new: true, runValidators: true },
    );
    if (!updated)
      return res
        .status(404)
        .json({ success: false, message: "Client group not found" });
    const group = await populateGroup(ClientGroup.findById(updated._id));
    res.json({
      success: true,
      message: "Client group updated successfully",
      data: group,
    });
  } catch (error) {
    if (error?.code === 11000)
      return res.status(409).json({
        success: false,
        message: "A client group with this name already exists",
      });
    console.error("Update client group error:", error);
    res
      .status(500)
      .json({ success: false, message: "Unable to update client group" });
  }
};
export const deleteClientGroup = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid client group ID" });
    }
    const group = await ClientGroup.findByIdAndDelete(req.params.id);
    if (!group) {
      return res
        .status(404)
        .json({ success: false, message: "Client group not found" });
    }
    res.json({ success: true, message: "Client group deleted successfully" });
  } catch (error) {
    console.error("Delete client group error:", error);
    res
      .status(500)
      .json({ success: false, message: "Unable to delete client group" });
  }
};
