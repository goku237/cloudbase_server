import crypto from "crypto";
import bcrypt from "bcryptjs";
import { query } from "../config/db.js";
import { supabase } from "../config/supabase.js";

/**
 * CREATE PUBLIC LINK
 * POST /api/public
 */
export const createPublicLink = async (req, res, next) => {
  try {
    const { resourceType, resourceId, expiresAt, password } = req.body;
    const userId = req.user.id;

    // Only owner can create public link
    const table = resourceType === "file" ? "files" : "folders";

    const ownerCheck = await query(
      `
      SELECT id FROM ${table}
      WHERE id = $1 AND owner_id = $2 AND is_deleted = false
      `,
      [resourceId, userId]
    );

    if (ownerCheck.rowCount === 0) {
      return res.status(403).json({ error: "Not allowed" });
    }

    const token = crypto.randomBytes(24).toString("hex");
    const passwordHash = password ? await bcrypt.hash(password, 10) : null;

    const result = await query(
      `
      INSERT INTO link_shares
      (resource_type, resource_id, token, password_hash, expires_at, created_by)
      VALUES ($1,$2,$3,$4,$5,$6)
      RETURNING token
      `,
      [resourceType, resourceId, token, passwordHash, expiresAt || null, userId]
    );

    res.status(201).json({
      publicUrl: `/api/public/${result.rows[0].token}`
    });
  } catch (err) {
    next(err);
  }
};

/**
 * ACCESS PUBLIC LINK
 * GET /api/public/:token
 */
export const accessPublicLink = async (req, res, next) => {
  try {
    const { token } = req.params;
    const { password } = req.query;

    const result = await query(
      `
      SELECT * FROM link_shares
      WHERE token = $1
      `,
      [token]
    );

    const link = result.rows[0];
    if (!link) return res.status(404).json({ error: "Invalid link" });

    if (link.expires_at && new Date(link.expires_at) < new Date()) {
      return res.status(410).json({ error: "Link expired" });
    }

    if (link.password_hash) {
      if (!password) {
        return res.status(401).json({ error: "Password required" });
      }

      const valid = await bcrypt.compare(password, link.password_hash);
      if (!valid) {
        return res.status(401).json({ error: "Invalid password" });
      }
    }

    // FILE ACCESS
    if (link.resource_type === "file") {
      const fileRes = await query(
        `
        SELECT * FROM files
        WHERE id = $1 AND is_deleted = false
        `,
        [link.resource_id]
      );

      const file = fileRes.rows[0];
      if (!file) return res.status(404).json({ error: "File not found" });

      const { data, error } = await supabase.storage
        .from(process.env.SUPABASE_STORAGE_BUCKET)
        .createSignedUrl(file.storage_key, 60);

      if (error) throw error;

      return res.json({
        type: "file",
        name: file.name,
        downloadUrl: data.signedUrl
      });
    }

    // FOLDER ACCESS (metadata only for now)
    if (link.resource_type === "folder") {
      const folderRes = await query(
        `
        SELECT * FROM folders
        WHERE id = $1 AND is_deleted = false
        `,
        [link.resource_id]
      );

      const folder = folderRes.rows[0];
      if (!folder) return res.status(404).json({ error: "Folder not found" });

      return res.json({
        type: "folder",
        folder
      });
    }
  } catch (err) {
    next(err);
  }
};
