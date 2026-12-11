import { Router } from "express";
import { getViewerSettings, saveViewerSettings, uploadModel } from "../controllers/viewer.controllers.js";
import { uploadModelFile } from "../middlewares/modelUpload.middleware.js";

const router = Router();

router.get("/settings", getViewerSettings);
router.post("/settings", saveViewerSettings);
router.post("/models/upload", uploadModelFile, uploadModel);

export default router;
