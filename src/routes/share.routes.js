import express from "express";
import auth from "../middleware/auth.middleware.js";
import {
  createShare,
  listShares,
  deleteShare
} from "../controllers/share.controller.js";

const router = express.Router();

// Share with a user (Viewer / Editor)
router.post("/", auth, createShare);

// List shares for a file/folder
router.get("/:resourceType/:resourceId", auth, listShares);

// Revoke share
router.delete("/:id", auth, deleteShare);

export default router;
