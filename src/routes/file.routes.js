import express from "express";
import auth from "../middleware/auth.middleware.js";
import {
  initUpload,
  completeUpload,
  downloadFile,
  deleteFile,
  restoreFile,
  listTrashFiles
} from "../controllers/file.controller.js";

const router = express.Router();

// Upload flow
router.post("/init", auth, initUpload);
router.post("/complete", auth, completeUpload);

// Download
router.get("/:id/download", auth, downloadFile);

// Trash
router.delete("/:id", auth, deleteFile);
router.post("/:id/restore", auth, restoreFile);
router.get("/trash/list", auth, listTrashFiles);

export default router;
