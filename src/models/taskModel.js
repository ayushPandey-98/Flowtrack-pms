import mongoose from "mongoose";

const taskSchema = new mongoose.Schema(
  {

    title: {
      type: String,
      required: true,
      trim: true,
    },

    description: {
      type: String,
      trim: true,
      default: "",
    },

    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: true,
    },

    assignees: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User"
      },
    ],

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    status: {
      type: String,
      enum: ["TODO", "IN_PROGRESS", "QA_TESTING", "DONE"],
      default: "TODO",
    },

    assignedAt: {
      type: Date,
      default: Date.now,
    },

    priority: {
      type: String,
      enum: ["Low", "Medium", "High"],
      default: "Medium",
    },

    // startDate: {
    //   type: Date,
    // },

    dueDate: {
      type: Date,
      required: true,
    },

    comments: [
      {
        user: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
          required: true,
        },

        text: {
          type: String,
          required: true,
          trim: true,
        },

        createdAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],

    bugs: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Bug",
      },
    ],
  },
  {
    timestamps: true,
    indexes: [
      { projectId: 1, status: 1 },
      { assignees: 1, status: 1 },
      { dueDate: 1, status: 1 },
      { priority: 1, status: 1 },
      { createdBy: 1, createdAt: -1 },
    ],
  }
);


export default mongoose.model("Task", taskSchema);