import { query } from "../config/db.js";

/**
 * GET /api/activities
 * List recent activities for user
 */
export const listActivities = async (req, res, next) => {
  try {
    const userId = req.user.id;

    const result = await query(
      `
      SELECT a.*, u.name, u.email
      FROM activities a
      JOIN users u ON u.id = a.actor_id
      WHERE a.actor_id = $1
      ORDER BY a.created_at DESC
      LIMIT 50
      `,
      [userId]
    );

    res.json(result.rows);
  } catch (err) {
    next(err);
  }
};
