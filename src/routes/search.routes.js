import express from "express";
import auth from "../middleware/auth.middleware.js";
import { search } from "../controllers/search.controller.js";

const router = express.Router();

// GET /api/search?q=term&type=file|folder
router.get("/", auth, search);

export default router;
