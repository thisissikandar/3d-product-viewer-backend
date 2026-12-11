import { ViewerSettings } from "../models/viewerSettings.model.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const getViewerSettings = asyncHandler(async (_req, res) => {
  const settings = await ViewerSettings.findOne({ key: "default" }).lean();
  return res.status(200).json(
    new ApiResponse(200, settings ? {
      backgroundColor: settings.backgroundColor,
      wireframe: settings.wireframe,
      updatedAt: settings.updatedAt,
    } : { backgroundColor: "#eef0e9", wireframe: false }, "Viewer settings")
  );
});

export const saveViewerSettings = asyncHandler(async (req, res) => {
  const { backgroundColor, wireframe } = req.body;
  if (typeof backgroundColor !== "string" || !/^#[\da-f]{6}$/i.test(backgroundColor)) {
    throw new ApiError(400, "backgroundColor must be a six-digit hex color");
  }
  if (typeof wireframe !== "boolean") {
    throw new ApiError(400, "wireframe must be a boolean");
  }
  // const settings = await ViewerSettings.findOneAndUpdate(
  //   { key: "default" },
  //   { $set: { backgroundColor, wireframe } },
  //   { new: true, upsert: true, runValidators: true }
  // ).lean();
  const settings = await ViewerSettings.findOneAndUpdate(
  { key: "default" },
  { $set: { backgroundColor, wireframe } },
  {
    returnDocument: "after",
    upsert: true,
    runValidators: true
  }
).lean();
  return res.status(200).json(new ApiResponse(200, {
    backgroundColor: settings.backgroundColor,
    wireframe: settings.wireframe,
    updatedAt: settings.updatedAt,
  }, "Viewer settings saved"));
});

export const uploadModel = asyncHandler(async (req, res) => {
  if (!req.file) throw new ApiError(400, "Upload a .glb or .gltf file using the model field");
  const configuredOrigin = process.env.PUBLIC_API_URL?.trim().replace(/\/+$/, "");
  const requestOrigin = configuredOrigin || `${req.protocol}://${req.get("host")}`;
  const apiOrigin = process.env.NODE_ENV === "production"
    ? requestOrigin.replace(/^http:\/\//i, "https://")
    : requestOrigin;
  const url = new URL(`/uploads/${req.file.filename}`, `${apiOrigin}/`).toString();
  return res.status(201).json(new ApiResponse(201, {
    name: req.file.originalname,
    url,
    size: req.file.size,
  }, "Model uploaded"));
});
