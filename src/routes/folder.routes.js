import express from "express";
import auth from "../middleware/auth.middleware.js";
import { createFolder, getFolder } from "../controllers/folder.controller.js";

const router = express.Router();

router.post("/", auth, createFolder);
router.get("/:id", auth, getFolder);

export default router;
