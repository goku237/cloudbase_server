import express from "express";
import auth from "../middleware/auth.middleware.js";
import {
  createPublicLink,
  accessPublicLink
} from "../controllers/public.controller.js";

const router = express.Router();

// Create public link (login required)
router.post("/", auth, createPublicLink);

// Access public link (NO LOGIN)
router.get("/:token", accessPublicLink);

export default router;
