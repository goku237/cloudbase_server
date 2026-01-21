import crypto from "crypto";
import { query } from "../config/db.js";
import { supabase } from "../config/supabase.js";
import { logActivity } from "../services/activity.service.js";


/**
 * INIT FILE UPLOAD
 * POST /api/files/init
 */
export const initUpload = async (req, res, next) => {
  try {
    const { name, mimeType, sizeBytes, folderId } = req.body;
    const userId = req.user.id;

    const fileId = crypto.randomUUID();
    const storageKey = `users/${userId}/${fileId}-${name}`;

    // Create DB placeholder
    await query(
      `
      INSERT INTO files
      (id, name, mime_type, size_bytes, owner_id, folder_id, storage_key)
      VALUES ($1,$2,$3,$4,$5,$6,$7)
      `,
      [
        fileId,
        name,
        mimeType,
        sizeBytes,
        userId,
        folderId || null,
        storageKey
      ]
    );

    await logActivity({
        actorId: userId,
        action: "upload",
        resourceType: "file",
        resourceId: fileId,
        context: { name }
        });


    // Generate signed upload URL
    const { data, error } = await supabase.storage
      .from(process.env.SUPABASE_STORAGE_BUCKET)
      .createSignedUploadUrl(storageKey);

    if (error) throw error;

    res.status(201).json({
      fileId,
      uploadUrl: data.signedUrl,
      storageKey
    });
  } catch (err) {
    next(err);
  }
};

/**
 * COMPLETE FILE UPLOAD
 * POST /api/files/complete
 */
export const completeUpload = async (req, res, next) => {
  try {
    const { fileId } = req.body;
    const userId = req.user.id;

    const result = await query(
      `
      UPDATE files
      SET updated_at = now()
      WHERE id = $1 AND owner_id = $2
      RETURNING id
      `,
      [fileId, userId]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: "File not found" });
    }

    res.json({ message: "Upload completed" });
  } catch (err) {
    next(err);
  }
};

/**
 * DOWNLOAD FILE
 * GET /api/files/:id/download
 */
export const downloadFile = async (req, res, next) => {
  try {
    const fileId = req.params.id;
    const userId = req.user.id;

    const result = await query(
      `
      SELECT * FROM files
      WHERE id = $1
        AND is_deleted = false
        AND (
          owner_id = $2 OR
          id IN (
            SELECT resource_id
            FROM shares
            WHERE grantee_user_id = $2
              AND resource_type = 'file'
          )
        )
      `,
      [fileId, userId]
    );

    const file = result.rows[0];
    if (!file) {
      return res.status(403).json({ error: "Access denied" });
    }

    const { data, error } = await supabase.storage
      .from(process.env.SUPABASE_STORAGE_BUCKET)
      .createSignedUrl(file.storage_key, 60);

    if (error) throw error;

    res.json({ downloadUrl: data.signedUrl });
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE FILE (Soft delete)
 * DELETE /api/files/:id
 */
export const deleteFile = async (req, res, next) => {
  try {
    const fileId = req.params.id;
    const userId = req.user.id;

    const result = await query(
      `
      UPDATE files
      SET is_deleted = true, updated_at = now()
      WHERE id = $1 AND owner_id = $2
      RETURNING id
      `,
      [fileId, userId]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: "File not found" });
    }

    res.json({ message: "File moved to trash" });
  } catch (err) {
    next(err);
  }
};

/**
 * RESTORE FILE
 * POST /api/files/:id/restore
 */
export const restoreFile = async (req, res, next) => {
  try {
    const fileId = req.params.id;
    const userId = req.user.id;

    const result = await query(
      `
      UPDATE files
      SET is_deleted = false, updated_at = now()
      WHERE id = $1 AND owner_id = $2
      RETURNING id
      `,
      [fileId, userId]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: "File not found" });
    }

    res.json({ message: "File restored" });
  } catch (err) {
    next(err);
  }
};

/**
 * LIST TRASH FILES
 * GET /api/files/trash
 */
export const listTrashFiles = async (req, res, next) => {
  try {
    const userId = req.user.id;

    const result = await query(
      `
      SELECT *
      FROM files
      WHERE owner_id = $1 AND is_deleted = true
      ORDER BY updated_at DESC
      `,
      [userId]
    );

    res.json(result.rows);
  } catch (err) {
    next(err);
  }
};
