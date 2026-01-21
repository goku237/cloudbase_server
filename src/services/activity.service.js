import { query } from "../config/db.js";

/**
 * Log an activity (append-only)
 */
export const logActivity = async ({
  actorId,
  action,
  resourceType,
  resourceId,
  context = {}
}) => {
  await query(
    `
    INSERT INTO activities
    (actor_id, action, resource_type, resource_id, context)
    VALUES ($1,$2,$3,$4,$5)
    `,
    [actorId, action, resourceType, resourceId, context]
  );
};
