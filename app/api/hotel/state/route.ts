import type { PoolConnection, RowDataPacket } from "mysql2/promise";
import { z } from "zod";
import { auth } from "@/auth";
import { getDbPool } from "@/lib/db";
import { insertAuditLog, type AuditActor } from "@/lib/audit-log";
import {
  canInitializeHotelState,
  canUpdateHotelState,
  hotelStateSchema,
  type HotelState,
} from "@/lib/hotel-state";
import { persistNormalizedHotelState, readNormalizedHotelState } from "@/lib/hotel-persistence";
import { isRoleCode } from "@/lib/roles";

export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 25 * 1024 * 1024;
const requestSchema = z.object({
  revision: z.number().int().min(0).max(Number.MAX_SAFE_INTEGER),
  state: z.unknown(),
});

type StateRow = RowDataPacket & {
  stateJson: HotelState | string;
  revision: number | string;
};

type SystemStateRow = RowDataPacket & {
  revision: number | string;
  nextInvoiceSequence: number | string;
};

type MigrationRow = RowDataPacket & { version: number };

async function getAuthorizedUser() {
  const session = await auth();
  if (!session?.user || !isRoleCode(session.user.role)) return null;
  return {
    id: session.user.id,
    email: session.user.email || "",
    role: session.user.role,
  };
}

function auditActor(user: NonNullable<Awaited<ReturnType<typeof getAuthorizedUser>>>): AuditActor {
  return { id: user.id || null, email: user.email };
}

function parseStoredState(value: StateRow["stateJson"]): HotelState {
  const raw = typeof value === "string" ? JSON.parse(value) : value;
  return hotelStateSchema.parse(raw);
}

async function lockSystemState(connection: PoolConnection): Promise<SystemStateRow> {
  await connection.execute("INSERT IGNORE INTO hotel_system_state (id) VALUES (1)");
  const [rows] = await connection.execute<SystemStateRow[]>(
    `SELECT revision, next_invoice_sequence AS nextInvoiceSequence
       FROM hotel_system_state
      WHERE id = 1
      FOR UPDATE`,
  );
  const row = rows[0];
  if (!row) throw new Error("Hotel system state row could not be initialized.");
  return row;
}

async function ensureRelationalMigration(
  connection: PoolConnection,
  user: NonNullable<Awaited<ReturnType<typeof getAuthorizedUser>>>,
): Promise<SystemStateRow> {
  let systemState = await lockSystemState(connection);
  const [migrations] = await connection.execute<MigrationRow[]>(
    "SELECT version FROM hotel_data_migrations WHERE version = 1 FOR UPDATE",
  );
  if (migrations.length) return systemState;

  const [legacyRows] = await connection.execute<StateRow[]>(
    `SELECT state_json AS stateJson, revision
       FROM hotel_operational_state
      WHERE id = 1
      LIMIT 1
      FOR UPDATE`,
  );
  const legacy = legacyRows[0];
  if (!legacy) return systemState;

  const state = parseStoredState(legacy.stateJson);
  await persistNormalizedHotelState(connection, null, state, auditActor(user));
  const revision = Math.max(1, Number(legacy.revision));
  await connection.execute(
    `UPDATE hotel_system_state
        SET revision = ?, next_invoice_sequence = ?, updated_by = ?
      WHERE id = 1`,
    [revision, state.seq, user.id],
  );
  await connection.execute(
    `INSERT INTO hotel_data_migrations (version, migration_name, applied_by)
     VALUES (1, 'operational-snapshot-to-relational', ?)`,
    [user.id],
  );
  await insertAuditLog(
    connection,
    auditActor(user),
    "hotel.snapshot.migrated",
    "hotel",
    "1",
    { rooms: state.rooms.length, transactions: state.tx.length },
  );
  systemState = { ...systemState, revision, nextInvoiceSequence: state.seq };
  return systemState;
}

export async function GET() {
  const user = await getAuthorizedUser();
  if (!user) return Response.json({ error: "Unauthorized." }, { status: 401 });

  let connection: PoolConnection | undefined;
  let transactionOpen = false;
  try {
    connection = await getDbPool().getConnection();
    await connection.beginTransaction();
    transactionOpen = true;
    const systemState = await ensureRelationalMigration(connection, user);
    const state = await readNormalizedHotelState(
      connection,
      Number(systemState.nextInvoiceSequence),
    );
    await connection.commit();
    transactionOpen = false;
    return Response.json({
      state,
      revision: Number(systemState.revision),
    });
  } catch (error) {
    console.error("Could not load hotel operational state.", error);
    return Response.json({ error: "Data operasional hotel gagal dimuat dari database." }, { status: 500 });
  } finally {
    if (transactionOpen) {
      try {
        await connection?.rollback();
      } catch (rollbackError) {
        console.error("Could not roll back hotel state migration.", rollbackError);
      }
    }
    connection?.release();
  }
}

export async function PUT(request: Request) {
  const user = await getAuthorizedUser();
  if (!user) return Response.json({ error: "Unauthorized." }, { status: 401 });

  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) {
    return Response.json({ error: "Origin tidak diizinkan." }, { status: 403 });
  }

  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > MAX_BODY_BYTES) {
    return Response.json({ error: "Ukuran data terlalu besar." }, { status: 413 });
  }

  let payload: unknown;
  try {
    const body = await request.text();
    if (new TextEncoder().encode(body).byteLength > MAX_BODY_BYTES) {
      return Response.json({ error: "Ukuran data terlalu besar." }, { status: 413 });
    }
    payload = JSON.parse(body);
  } catch {
    return Response.json({ error: "Format data tidak valid." }, { status: 400 });
  }

  const envelope = requestSchema.safeParse(payload);
  if (!envelope.success) {
    return Response.json({ error: "Format permintaan tidak valid." }, { status: 400 });
  }

  const stateResult = hotelStateSchema.safeParse(envelope.data.state);
  if (!stateResult.success) {
    return Response.json({ error: "Data kamar atau transaksi tidak valid." }, { status: 400 });
  }

  const state = stateResult.data;
  let connection: PoolConnection | undefined;
  let transactionOpen = false;

  try {
    const dbConnection = await getDbPool().getConnection();
    connection = dbConnection;
    await dbConnection.beginTransaction();
    transactionOpen = true;
    const systemState = await ensureRelationalMigration(dbConnection, user);
    const currentRevision = Number(systemState.revision);
    if (currentRevision !== envelope.data.revision) {
      await dbConnection.rollback();
      transactionOpen = false;
      return Response.json({ error: "Data berubah. Muat ulang dashboard." }, { status: 409 });
    }

    const currentState = await readNormalizedHotelState(
      dbConnection,
      Number(systemState.nextInvoiceSequence),
    );
    if (!currentState) {
      if (!canInitializeHotelState(user.role, state)) {
        await dbConnection.rollback();
        transactionOpen = false;
        return Response.json(
          { error: "Admin harus mengimpor data lama atau membuat data awal terlebih dahulu." },
          { status: 403 },
        );
      }

      await persistNormalizedHotelState(dbConnection, null, state, auditActor(user));
      const revision = currentRevision + 1;
      await dbConnection.execute(
        `UPDATE hotel_system_state
            SET revision = ?, next_invoice_sequence = ?, updated_by = ?
          WHERE id = 1`,
        [revision, state.seq, user.id],
      );
      await dbConnection.execute(
        `INSERT IGNORE INTO hotel_data_migrations (version, migration_name, applied_by)
         VALUES (1, 'operational-snapshot-to-relational', ?)`,
        [user.id],
      );
      await dbConnection.commit();
      transactionOpen = false;
      return Response.json({ revision });
    }

    if (!canUpdateHotelState(user.role, currentState, state)) {
      await dbConnection.rollback();
      transactionOpen = false;
      return Response.json({ error: "Perubahan ini tidak diizinkan untuk role Anda." }, { status: 403 });
    }

    const revision = currentRevision + 1;
    await dbConnection.execute(
      `UPDATE hotel_system_state
          SET revision = ?, next_invoice_sequence = ?, updated_by = ?
        WHERE id = 1`,
      [revision, state.seq, user.id],
    );
    await persistNormalizedHotelState(dbConnection, currentState, state, auditActor(user));
    await dbConnection.commit();
    transactionOpen = false;
    return Response.json({ revision });
  } catch (error) {
    console.error("Could not save hotel operational state.", error);
    if (transactionOpen) {
      try {
        await connection?.rollback();
      } catch (rollbackError) {
        console.error("Could not roll back hotel operational state update.", rollbackError);
      }
    }
    return Response.json({ error: "Data operasional hotel gagal disimpan ke database." }, { status: 500 });
  } finally {
    connection?.release();
  }
}
