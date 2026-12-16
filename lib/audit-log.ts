import type { PoolConnection } from "mysql2/promise";

export type AuditActor = {
  id: string | null;
  email: string;
};

export async function insertAuditLog(
  connection: PoolConnection,
  actor: AuditActor,
  eventCode: string,
  entityType: string,
  entityId: string,
  details: Record<string, unknown> = {},
): Promise<void> {
  await connection.execute(
    `INSERT INTO hotel_audit_logs
       (actor_user_id, actor_email, event_code, entity_type, entity_id, details)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [actor.id, actor.email, eventCode, entityType, entityId, JSON.stringify(details)],
  );
}
