import { query } from "../config/db.js";

export const createFolder = async (req, res) => {
  const { name, parentId } = req.body;

  const result = await query(
    `INSERT INTO folders (name, owner_id, parent_id)
     VALUES ($1,$2,$3) RETURNING *`,
    [name, req.user.id, parentId || null]
  );

  res.status(201).json(result.rows[0]);
};

export const getFolder = async (req, res) => {
  const folderId = req.params.id;

  const folders = await query(
    `SELECT * FROM folders
     WHERE parent_id=$1 AND is_deleted=false`,
    [folderId]
  );

  const files = await query(
    `SELECT * FROM files
     WHERE folder_id=$1 AND is_deleted=false`,
    [folderId]
  );

  res.json({ folders: folders.rows, files: files.rows });
};
