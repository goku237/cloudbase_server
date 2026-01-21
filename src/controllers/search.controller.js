import { query } from "../config/db.js";

export const search = async (req, res, next) => {
  try {
    const { q = "", type } = req.query;
    const userId = req.user.id;

    let results = {};

    if (!type || type === "folder") {
      const folders = await query(
        `
        SELECT * FROM folders
        WHERE owner_id = $1
          AND is_deleted = false
          AND name ILIKE $2
        `,
        [userId, `%${q}%`]
      );
      results.folders = folders.rows;
    }

    if (!type || type === "file") {
      const files = await query(
        `
        SELECT * FROM files
        WHERE owner_id = $1
          AND is_deleted = false
          AND name ILIKE $2
        `,
        [userId, `%${q}%`]
      );
      results.files = files.rows;
    }

    res.json(results);
  } catch (err) {
    next(err);
  }
};
