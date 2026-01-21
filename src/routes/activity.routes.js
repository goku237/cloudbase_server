import express from "express";
import auth from "../middleware/auth.middleware.js";
import { listActivities } from "../controllers/activity.controller.js";

const router = express.Router();

router.get("/", auth, listActivities);

export default router;
