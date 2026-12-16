import type { RowDataPacket } from "mysql2";
import type { PoolConnection } from "mysql2/promise";
import { insertAuditLog, type AuditActor } from "@/lib/audit-log";
import { getDbPool } from "@/lib/db";
import type { RoleCode } from "@/lib/roles";

type LoginRow = RowDataPacket & {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  active: number;
  role: RoleCode;
};

export type LoginUser = {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  active: boolean;
  role: RoleCode;
};

export type StaffUser = {
  id: string;
  name: string;
  email: string;
  active: boolean;
  role: RoleCode;
  createdAt: Date;
};

async function withAuditTransaction(
  actor: AuditActor,
  operation: (connection: PoolConnection) => Promise<void>,
): Promise<void> {
  const connection = await getDbPool().getConnection();
  let transactionOpen = false;
  try {
    await connection.beginTransaction();
    transactionOpen = true;
    await operation(connection);
    await connection.commit();
    transactionOpen = false;
  } catch (error) {
    if (transactionOpen) await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function getRoleId(connection: PoolConnection, role: RoleCode): Promise<number> {
  const [rows] = await connection.execute<RowDataPacket[]>(
    "SELECT id FROM hotel_roles WHERE code = ? LIMIT 1",
    [role],
  );
  const row = rows[0];
  if (!row) throw new Error("Role tidak ditemukan.");
  return Number(row.id);
}

export async function findUserForLogin(email: string): Promise<LoginUser | null> {
  const [rows] = await getDbPool().execute<LoginRow[]>(
    `SELECT u.id, u.name, u.email, u.password_hash AS passwordHash,
            u.is_active AS active, r.code AS role
       FROM hotel_users AS u
       JOIN hotel_roles AS r ON r.id = u.role_id
      WHERE u.email = ?
      LIMIT 1`,
    [email],
  );
  const row = rows[0];
  if (!row) return null;

  return {
    id: row.id,
    name: row.name,
    email: row.email,
    passwordHash: row.passwordHash,
    active: row.active === 1,
    role: row.role,
  };
}

export async function listStaffUsers(): Promise<StaffUser[]> {
  const [rows] = await getDbPool().execute<RowDataPacket[]>(
    `SELECT u.id, u.name, u.email, u.is_active AS active,
            r.code AS role, u.created_at AS createdAt
       FROM hotel_users AS u
       JOIN hotel_roles AS r ON r.id = u.role_id
      ORDER BY u.created_at DESC, u.id DESC`,
  );

  return rows.map((row) => ({
    id: String(row.id),
    name: String(row.name),
    email: String(row.email),
    active: row.active === 1,
    role: row.role as RoleCode,
    createdAt: new Date(row.createdAt),
  }));
}

export async function createStaffUser(input: {
  name: string;
  email: string;
  passwordHash: string;
  role: RoleCode;
}, actor: AuditActor): Promise<void> {
  await withAuditTransaction(actor, async (connection) => {
    const roleId = await getRoleId(connection, input.role);
    const [result] = await connection.execute(
      `INSERT INTO hotel_users (role_id, name, email, password_hash)
       VALUES (?, ?, ?, ?)`,
      [roleId, input.name, input.email, input.passwordHash],
    );
    const userId = String((result as { insertId: number | bigint }).insertId);
    await insertAuditLog(connection, actor, "account.created", "user", userId, {
      role: input.role,
    });
  });
}

export async function updateStaffUser(input: {
  id: string;
  name: string;
  email: string;
  role: RoleCode;
  active: boolean;
}, actor: AuditActor): Promise<void> {
  await withAuditTransaction(actor, async (connection) => {
    const roleId = await getRoleId(connection, input.role);
    const [result] = await connection.execute(
      `UPDATE hotel_users
          SET role_id = ?, name = ?, email = ?, is_active = ?
        WHERE id = ?`,
      [roleId, input.name, input.email, input.active ? 1 : 0, input.id],
    );
    if ((result as { affectedRows: number }).affectedRows !== 1) {
      throw new Error("Akun tidak ditemukan.");
    }
    await insertAuditLog(connection, actor, "account.updated", "user", input.id, {
      role: input.role,
      active: input.active,
    });
  });
}

export async function updateStaffPassword(
  id: string,
  passwordHash: string,
  actor: AuditActor,
): Promise<void> {
  await withAuditTransaction(actor, async (connection) => {
    const [result] = await connection.execute(
      "UPDATE hotel_users SET password_hash = ? WHERE id = ?",
      [passwordHash, id],
    );
    if ((result as { affectedRows: number }).affectedRows !== 1) {
      throw new Error("Akun tidak ditemukan.");
    }
    await insertAuditLog(connection, actor, "account.password_reset", "user", id);
  });
}

export async function deleteStaffUser(id: string, actor: AuditActor): Promise<void> {
  await withAuditTransaction(actor, async (connection) => {
    const [rows] = await connection.execute<RowDataPacket[]>(
      "SELECT id FROM hotel_users WHERE id = ? FOR UPDATE",
      [id],
    );
    if (!rows.length) throw new Error("Akun tidak ditemukan.");
    await insertAuditLog(connection, actor, "account.deleted", "user", id);
    await connection.execute("DELETE FROM hotel_users WHERE id = ?", [id]);
  });
}
