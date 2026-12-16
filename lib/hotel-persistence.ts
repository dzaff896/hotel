import type { PoolConnection, RowDataPacket } from "mysql2/promise";
import { insertAuditLog, type AuditActor } from "@/lib/audit-log";
import {
  hotelStateSchema,
  type HotelState,
} from "@/lib/hotel-state";

type RoomRow = RowDataPacket & {
  roomNumber: string;
  typeName: HotelState["rooms"][number]["t"];
  nightlyPrice: number | string;
  status: "available" | "occupied" | "needs_cleaning";
};

type BookingRow = RowDataPacket & {
  id: number | string;
  roomNumber: string;
  guestName: string;
  phone: string;
  checkInAt: number | string;
  nights: number | string;
  guestCount: number | string;
  depositAmount: number | string;
  paidInvoiceNo: string | null;
};

type BookingServiceRow = RowDataPacket & {
  bookingId: number | string;
  serviceName: string;
  quantity: number | string;
  unitPrice: number | string;
};

type TransactionRow = RowDataPacket & {
  id: number | string;
  invoiceNo: string;
  occurredAt: number | string;
  paymentMethod: HotelState["tx"][number]["m"];
  subtotal: number | string;
  serviceCharge: number | string;
  tax: number | string;
  totalAmount: number | string;
  depositAmount: number | string;
  amountDue: number | string;
  amountReceived: number | string;
  changeGiven: number | string;
  paymentReference: string;
  guestName: string;
  roomNumber: string;
};

type TransactionLineRow = RowDataPacket & {
  transactionId: number | string;
  itemName: string;
  quantity: number | string;
  unitPrice: number | string;
};

type BankRow = RowDataPacket & {
  bankName: string;
  accountNumber: string;
  accountHolder: string;
};

type Stay = NonNullable<HotelState["rooms"][number]["st"]>;
type StayService = Stay["ch"][number];

type ActiveBookingRow = RowDataPacket & {
  id: number | string;
  roomNumber: string;
  guestId: number | string;
  guestName: string;
  phone: string;
  checkInAt: number | string;
};

const typeCodes: Record<HotelState["rooms"][number]["t"], string> = {
  Standard: "STANDARD",
  Deluxe: "DELUXE",
  Suite: "SUITE",
  Villa: "VILLA",
};

const roomStatuses: Record<HotelState["rooms"][number]["s"], RoomRow["status"]> = {
  free: "available",
  busy: "occupied",
  clean: "needs_cleaning",
};

function asNumber(value: number | string): number {
  return Number(value);
}

export async function readNormalizedHotelState(
  connection: PoolConnection,
  nextInvoiceSequence: number,
): Promise<HotelState | null> {
  const [rooms] = await connection.execute<RoomRow[]>(
    `SELECT r.room_number AS roomNumber, rt.name AS typeName,
            r.nightly_price AS nightlyPrice, r.status
       FROM hotel_rooms AS r
       JOIN hotel_room_types AS rt ON rt.code = r.room_type_code
      WHERE r.is_active = 1
      ORDER BY r.room_number`,
  );
  if (!rooms.length) return null;

  const [bookings] = await connection.execute<BookingRow[]>(
    `SELECT b.id, b.room_number AS roomNumber, g.full_name AS guestName,
            g.phone, b.check_in_at AS checkInAt, b.nights,
            b.guest_count AS guestCount, b.deposit_amount AS depositAmount,
            b.paid_invoice_no AS paidInvoiceNo
       FROM hotel_bookings AS b
       JOIN hotel_guests AS g ON g.id = b.guest_id
      WHERE b.status = 'checked_in'
      ORDER BY b.id`,
  );
  const bookingByRoom = new Map<string, BookingRow>();
  for (const booking of bookings) {
    if (bookingByRoom.has(booking.roomNumber)) {
      throw new Error(`More than one active booking exists for room ${booking.roomNumber}.`);
    }
    bookingByRoom.set(booking.roomNumber, booking);
  }

  const [services] = await connection.execute<BookingServiceRow[]>(
    `SELECT bs.booking_id AS bookingId, bs.service_name AS serviceName,
            bs.quantity, bs.unit_price AS unitPrice
       FROM hotel_booking_services AS bs
       JOIN hotel_bookings AS b ON b.id = bs.booking_id
      WHERE b.status = 'checked_in'
      ORDER BY bs.id`,
  );
  const servicesByBooking = new Map<string, StayService[]>();
  for (const service of services) {
    const bookingId = String(service.bookingId);
    const lines = servicesByBooking.get(bookingId) || [];
    lines.push({
      n: service.serviceName,
      q: asNumber(service.quantity),
      p: asNumber(service.unitPrice),
    });
    servicesByBooking.set(bookingId, lines);
  }

  const roomState = rooms.map((room) => {
    const booking = bookingByRoom.get(room.roomNumber);
    if ((room.status === "occupied") !== Boolean(booking)) {
      throw new Error(`Room status and active booking do not agree for room ${room.roomNumber}.`);
    }
    return {
      id: room.roomNumber,
      t: room.typeName,
      p: asNumber(room.nightlyPrice),
      s: room.status === "available" ? "free" : room.status === "occupied" ? "busy" : "clean",
      st: booking
        ? {
            name: booking.guestName,
            tel: booking.phone,
            n: asNumber(booking.nights),
            g: asNumber(booking.guestCount),
            dep: asNumber(booking.depositAmount),
            in: asNumber(booking.checkInAt),
            ch: servicesByBooking.get(String(booking.id)) || [],
            ...(booking.paidInvoiceNo ? { paidNo: booking.paidInvoiceNo } : {}),
          }
        : null,
    };
  });

  const [transactionRows] = await connection.execute<TransactionRow[]>(
    `SELECT id, invoice_no AS invoiceNo, occurred_at AS occurredAt,
            payment_method AS paymentMethod, subtotal, service_charge AS serviceCharge,
            tax, total_amount AS totalAmount, deposit_amount AS depositAmount,
            amount_due AS amountDue, amount_received AS amountReceived,
            change_given AS changeGiven, payment_reference AS paymentReference,
            guest_name AS guestName, room_number AS roomNumber
       FROM hotel_transactions
      ORDER BY id`,
  );
  const [transactionLines] = await connection.execute<TransactionLineRow[]>(
    `SELECT tl.transaction_id AS transactionId, tl.item_name AS itemName,
            tl.quantity, tl.unit_price AS unitPrice
       FROM hotel_transaction_lines AS tl
       JOIN hotel_transactions AS t ON t.id = tl.transaction_id
      ORDER BY tl.id`,
  );
  const linesByTransaction = new Map<string, Array<{ n: string; q: number; p: number }>>();
  for (const line of transactionLines) {
    const transactionId = String(line.transactionId);
    const lines = linesByTransaction.get(transactionId) || [];
    lines.push({
      n: line.itemName,
      q: asNumber(line.quantity),
      p: asNumber(line.unitPrice),
    });
    linesByTransaction.set(transactionId, lines);
  }
  const transactions = transactionRows.map((row) => ({
    no: row.invoiceNo,
    at: asNumber(row.occurredAt),
    lines: linesByTransaction.get(String(row.id)) || [],
    c: {
      sub: asNumber(row.subtotal),
      sv: asNumber(row.serviceCharge),
      tx: asNumber(row.tax),
      total: asNumber(row.totalAmount),
    },
    dep: asNumber(row.depositAmount),
    due: asNumber(row.amountDue),
    m: row.paymentMethod,
    rcv: asNumber(row.amountReceived),
    ch: asNumber(row.changeGiven),
    ref: row.paymentReference,
    guest: row.guestName,
    room: row.roomNumber,
  }));

  const [settings] = await connection.execute<RowDataPacket[]>(
    "SELECT qris FROM hotel_payment_settings WHERE id = 1 LIMIT 1",
  );
  const [banks] = await connection.execute<BankRow[]>(
    `SELECT bank_name AS bankName, account_number AS accountNumber,
            account_holder AS accountHolder
       FROM hotel_bank_accounts
      ORDER BY sort_order`,
  );

  return hotelStateSchema.parse({
    seq: nextInvoiceSequence,
    tx: transactions,
    rooms: roomState,
    cfg: {
      qris: settings[0]?.qris ?? "",
      banks: banks.map((bank) => ({
        b: bank.bankName,
        no: bank.accountNumber,
        an: bank.accountHolder,
      })),
    },
  });
}

async function syncRooms(connection: PoolConnection, state: HotelState): Promise<void> {
  const roomTypes = new Map<string, { name: string; price: number }>();
  for (const room of state.rooms) {
    roomTypes.set(typeCodes[room.t], { name: room.t, price: room.p });
  }
  for (const [code, type] of roomTypes) {
    await connection.execute(
      `INSERT INTO hotel_room_types (code, name, base_price)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE name = VALUES(name), base_price = VALUES(base_price)`,
      [code, type.name, type.price],
    );
  }

  await connection.execute("UPDATE hotel_rooms SET is_active = 0 WHERE is_active = 1");
  for (const room of state.rooms) {
    await connection.execute(
      `INSERT INTO hotel_rooms (room_number, room_type_code, nightly_price, status, is_active)
       VALUES (?, ?, ?, ?, 1)
       ON DUPLICATE KEY UPDATE
         room_type_code = VALUES(room_type_code),
         nightly_price = VALUES(nightly_price),
         status = VALUES(status),
         is_active = 1`,
      [room.id, typeCodes[room.t], room.p, roomStatuses[room.s]],
    );
  }
}

async function replaceBookingServices(
  connection: PoolConnection,
  bookingId: string,
  lines: StayService[],
): Promise<void> {
  await connection.execute("DELETE FROM hotel_booking_services WHERE booking_id = ?", [bookingId]);
  const serviceLines = new Map<string, StayService>();
  for (const line of lines) {
    const previous = serviceLines.get(line.n);
    serviceLines.set(line.n, {
      ...line,
      q: line.q + (previous?.q || 0),
    });
  }
  for (const line of serviceLines.values()) {
    await connection.execute(
      `INSERT INTO hotel_booking_services (booking_id, service_name, quantity, unit_price)
       VALUES (?, ?, ?, ?)`,
      [bookingId, line.n, line.q, line.p],
    );
  }
}

async function syncBookings(connection: PoolConnection, state: HotelState): Promise<void> {
  const [activeBookings] = await connection.execute<ActiveBookingRow[]>(
    `SELECT b.id, b.room_number AS roomNumber, b.guest_id AS guestId,
            g.full_name AS guestName, g.phone, b.check_in_at AS checkInAt
       FROM hotel_bookings AS b
       JOIN hotel_guests AS g ON g.id = b.guest_id
      WHERE b.status = 'checked_in'
      FOR UPDATE`,
  );
  const activeByRoom = new Map(activeBookings.map((booking) => [booking.roomNumber, booking]));
  const rooms = new Map(state.rooms.map((room) => [room.id, room]));
  const now = Date.now();

  for (const active of activeBookings) {
    const room = rooms.get(active.roomNumber);
    if (!room || room.s !== "busy" || !room.st || asNumber(active.checkInAt) !== room.st.in) {
      await connection.execute(
        `UPDATE hotel_bookings
            SET status = 'checked_out', check_out_at = ?
          WHERE id = ? AND status = 'checked_in'`,
        [now, active.id],
      );
      activeByRoom.delete(active.roomNumber);
    }
  }

  for (const room of state.rooms) {
    if (room.s !== "busy" || !room.st) continue;

    const active = activeByRoom.get(room.id);
    if (active) {
      await connection.execute(
        "UPDATE hotel_guests SET full_name = ?, phone = ? WHERE id = ?",
        [room.st.name, room.st.tel, active.guestId],
      );
      await connection.execute(
        `UPDATE hotel_bookings
            SET nights = ?, guest_count = ?, deposit_amount = ?, paid_invoice_no = ?
          WHERE id = ?`,
        [room.st.n, room.st.g, room.st.dep, room.st.paidNo || null, active.id],
      );
      await replaceBookingServices(connection, String(active.id), room.st.ch);
      continue;
    }

    const [guestResult] = await connection.execute(
      "INSERT INTO hotel_guests (full_name, phone) VALUES (?, ?)",
      [room.st.name, room.st.tel],
    );
    const guestId = String((guestResult as { insertId: number | bigint }).insertId);
    const [bookingResult] = await connection.execute(
      `INSERT INTO hotel_bookings
         (guest_id, room_number, check_in_at, nights, guest_count,
          deposit_amount, paid_invoice_no, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'checked_in')`,
      [
        guestId,
        room.id,
        room.st.in,
        room.st.n,
        room.st.g,
        room.st.dep,
        room.st.paidNo || null,
      ],
    );
    const bookingId = String((bookingResult as { insertId: number | bigint }).insertId);
    await replaceBookingServices(connection, bookingId, room.st.ch);
  }
}

async function syncTransactions(
  connection: PoolConnection,
  current: HotelState | null,
  next: HotelState,
): Promise<void> {
  const nextInvoices = new Set(next.tx.map((transaction) => transaction.no));
  const reset =
    current !== null &&
    (next.tx.length < current.tx.length ||
      next.seq < current.seq ||
      current.tx.some((transaction) => !nextInvoices.has(transaction.no)));
  if (reset) {
    await connection.execute("DELETE FROM hotel_transactions");
  }

  const currentTransactions = new Map((reset ? [] : current?.tx || []).map((transaction) => [transaction.no, transaction]));
  for (const transaction of next.tx) {
    const previous = currentTransactions.get(transaction.no);
    if (previous && JSON.stringify(previous) === JSON.stringify(transaction)) continue;

    await connection.execute(
      `INSERT INTO hotel_transactions
         (invoice_no, occurred_at, payment_method, subtotal, service_charge, tax,
          total_amount, deposit_amount, amount_due, amount_received, change_given,
          payment_reference, guest_name, room_number)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         occurred_at = VALUES(occurred_at),
         payment_method = VALUES(payment_method),
         subtotal = VALUES(subtotal),
         service_charge = VALUES(service_charge),
         tax = VALUES(tax),
         total_amount = VALUES(total_amount),
         deposit_amount = VALUES(deposit_amount),
         amount_due = VALUES(amount_due),
         amount_received = VALUES(amount_received),
         change_given = VALUES(change_given),
         payment_reference = VALUES(payment_reference),
         guest_name = VALUES(guest_name),
         room_number = VALUES(room_number)`,
      [
        transaction.no,
        transaction.at,
        transaction.m,
        transaction.c.sub,
        transaction.c.sv,
        transaction.c.tx,
        transaction.c.total,
        transaction.dep,
        transaction.due,
        transaction.rcv,
        transaction.ch,
        transaction.ref,
        transaction.guest,
        transaction.room,
      ],
    );
    const [rows] = await connection.execute<RowDataPacket[]>(
      "SELECT id FROM hotel_transactions WHERE invoice_no = ? LIMIT 1",
      [transaction.no],
    );
    const transactionId = rows[0]?.id;
    if (transactionId === undefined) throw new Error(`Could not load transaction ${transaction.no} after saving.`);
    await connection.execute("DELETE FROM hotel_transaction_lines WHERE transaction_id = ?", [transactionId]);
    for (const line of transaction.lines) {
      await connection.execute(
        `INSERT INTO hotel_transaction_lines
           (transaction_id, item_name, quantity, unit_price)
         VALUES (?, ?, ?, ?)`,
        [transactionId, line.n, line.q, line.p],
      );
    }
  }
}

async function syncPaymentSettings(connection: PoolConnection, state: HotelState): Promise<void> {
  await connection.execute(
    `INSERT INTO hotel_payment_settings (id, qris) VALUES (1, ?)
     ON DUPLICATE KEY UPDATE qris = VALUES(qris)`,
    [state.cfg.qris],
  );
  await connection.execute("DELETE FROM hotel_bank_accounts");
  for (const [index, bank] of state.cfg.banks.entries()) {
    await connection.execute(
      `INSERT INTO hotel_bank_accounts
         (sort_order, bank_name, account_number, account_holder)
       VALUES (?, ?, ?, ?)`,
      [index, bank.b, bank.no, bank.an],
    );
  }
}

function auditEvents(current: HotelState | null, next: HotelState) {
  if (!current) {
    return [
      {
        event: "hotel.data.initialized",
        entity: "hotel",
        id: "1",
        details: { rooms: next.rooms.length, transactions: next.tx.length },
      },
    ];
  }

  if (next.tx.length < current.tx.length || next.seq < current.seq) {
    return [
      {
        event: "hotel.data.reset",
        entity: "hotel",
        id: "1",
        details: { previousTransactions: current.tx.length },
      },
    ];
  }

  const events: Array<{
    event: string;
    entity: string;
    id: string;
    details: Record<string, unknown>;
  }> = [];
  const oldRooms = new Map(current.rooms.map((room) => [room.id, room]));
  const nextRooms = new Set(next.rooms.map((room) => room.id));
  for (const previous of current.rooms) {
    if (!nextRooms.has(previous.id)) {
      events.push({ event: "room.removed", entity: "room", id: previous.id, details: {} });
    }
  }
  for (const room of next.rooms) {
    const previous = oldRooms.get(room.id);
    if (!previous) {
      events.push({
        event: "room.added",
        entity: "room",
        id: room.id,
        details: { type: room.t },
      });
    } else if (previous.s !== "busy" && room.s === "busy") {
      events.push({
        event: "booking.checked_in",
        entity: "room",
        id: room.id,
        details: { guestCount: room.st?.g || 0, nights: room.st?.n || 0 },
      });
    } else if (previous.s === "busy" && room.s !== "busy") {
      events.push({ event: "booking.checked_out", entity: "room", id: room.id, details: {} });
    } else if (previous.s !== room.s) {
      events.push({
        event: "room.status_changed",
        entity: "room",
        id: room.id,
        details: { from: previous.s, to: room.s },
      });
    } else if (
      previous.st &&
      room.st &&
      JSON.stringify(previous.st.ch) !== JSON.stringify(room.st.ch)
    ) {
      events.push({
        event: "booking.services_changed",
        entity: "room",
        id: room.id,
        details: { serviceLineCount: room.st.ch.length },
      });
    } else if (
      previous.st &&
      room.st &&
      (previous.st.name !== room.st.name ||
        previous.st.tel !== room.st.tel ||
        previous.st.n !== room.st.n ||
        previous.st.g !== room.st.g ||
        previous.st.dep !== room.st.dep)
    ) {
      events.push({
        event: "booking.details_changed",
        entity: "room",
        id: room.id,
        details: { changed: ["guest", "stay"] },
      });
    }
  }

  const oldTransactions = new Set(current.tx.map((transaction) => transaction.no));
  for (const transaction of next.tx) {
    if (oldTransactions.has(transaction.no)) continue;
    events.push({
      event: "transaction.created",
      entity: "transaction",
      id: transaction.no,
      details: {
        amount: transaction.due,
        paymentMethod: transaction.m,
        room: transaction.room,
      },
    });
  }
  if (JSON.stringify(current.cfg) !== JSON.stringify(next.cfg)) {
    events.push({ event: "payment.settings_changed", entity: "settings", id: "1", details: {} });
  }
  if (!events.length) {
    events.push({ event: "hotel.data.updated", entity: "hotel", id: "1", details: {} });
  }
  return events;
}

export async function persistNormalizedHotelState(
  connection: PoolConnection,
  current: HotelState | null,
  next: HotelState,
  actor: AuditActor,
): Promise<void> {
  await syncRooms(connection, next);
  await syncBookings(connection, next);
  await syncTransactions(connection, current, next);
  await syncPaymentSettings(connection, next);

  for (const event of auditEvents(current, next)) {
    await insertAuditLog(
      connection,
      actor,
      event.event,
      event.entity,
      event.id,
      event.details,
    );
  }
}
