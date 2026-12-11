import mongoose from "mongoose";

const viewerSettingsSchema = new mongoose.Schema(
  {
    key: { type: String, default: "default", unique: true },
    backgroundColor: { type: String, default: "#eef0e9" },
    wireframe: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const ViewerSettings = mongoose.model("ViewerSettings", viewerSettingsSchema);
