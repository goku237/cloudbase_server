import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";

import authRoutes from "./routes/auth.routes.js";
import folderRoutes from "./routes/folder.routes.js";
import fileRoutes from "./routes/file.routes.js";
import shareRoutes from "./routes/share.routes.js";
import searchRoutes from "./routes/search.routes.js";
import errorMiddleware from "./middleware/error.middleware.js";
import publicRoutes from "./routes/public.routes.js";
import activityRoutes from "./routes/activity.routes.js";



const app = express();

app.use(cors({
  origin: process.env.CORS_ORIGIN,
  credentials: true
}));

app.use(express.json());
app.use(cookieParser());

app.use("/api/auth", authRoutes);
app.use("/api/folders", folderRoutes);
app.use("/api/files", fileRoutes);
app.use("/api/shares", shareRoutes);
app.use("/api/search", searchRoutes);

app.use(errorMiddleware);
app.use("/api/public", publicRoutes);
app.use("/api/activities", activityRoutes);



export default app;
