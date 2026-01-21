import { query } from "../config/db.js";

/**
 * POST /api/shares
 * body: { resourceType, resourceId, granteeUserId, role }
 */
export const createShare = async (req, res, next) => {
  try {
    const { resourceType, resourceId, granteeUserId, role } = req.body;
    const ownerId = req.user.id;

    // Only owner can share
    const table = resourceType === "file" ? "files" : "folders";

    const ownerCheck = await query(
      `SELECT id FROM ${table}
       WHERE id = $1 AND owner_id = $2 AND is_deleted = false`,
      [resourceId, ownerId]
    );

    if (ownerCheck.rowCount === 0) {
      return res.status(403).json({ error: "Not allowed to share" });
    }

    const result = await query(
      `
      INSERT INTO shares (resource_type, resource_id, grantee_user_id, role, created_by)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *
      `,
      [resourceType, resourceId, granteeUserId, role, ownerId]
    );

    res.status(201).json(result.rows[0]);
  } catch (err) {
    // Handle duplicate share gracefully
    if (err.code === "23505") {
      return res.status(400).json({ error: "Already shared with this user" });
    }
    next(err);
  }
};

/**
 * GET /api/shares/:resourceType/:resourceId
 */
export const listShares = async (req, res, next) => {
  try {
    const { resourceType, resourceId } = req.params;
    const userId = req.user.id;

    const table = resourceType === "file" ? "files" : "folders";

    // Only owner can view share list
    const ownerCheck = await query(
      `SELECT id FROM ${table}
       WHERE id = $1 AND owner_id = $2`,
      [resourceId, userId]
    );

    if (ownerCheck.rowCount === 0) {
      return res.status(403).json({ error: "Forbidden" });
    }

    const shares = await query(
      `
      SELECT s.*, u.email, u.name
      FROM shares s
      JOIN users u ON u.id = s.grantee_user_id
      WHERE s.resource_type = $1 AND s.resource_id = $2
      `,
      [resourceType, resourceId]
    );

    res.json(shares.rows);
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /api/shares/:id
 */
export const deleteShare = async (req, res, next) => {
  try {
    const shareId = req.params.id;
    const userId = req.user.id;

    // Only creator (owner) can revoke
    const check = await query(
      `SELECT id FROM shares WHERE id = $1 AND created_by = $2`,
      [shareId, userId]
    );

    if (check.rowCount === 0) {
      return res.status(403).json({ error: "Forbidden" });
    }

    await query(`DELETE FROM shares WHERE id = $1`, [shareId]);

    res.json({ message: "Share revoked" });
  } catch (err) {
    next(err);
  }
};
