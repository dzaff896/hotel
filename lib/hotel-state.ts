import { z } from "zod";
import type { RoleCode } from "@/lib/roles";

const amount = z.number().finite().nonnegative().max(1_000_000_000_000);
const count = z.number().int().positive().max(1_000_000);
const lineSchema = z
  .object({
    n: z.string().min(1).max(255),
    q: count,
    p: amount,
  })
  .passthrough();

const staySchema = z
  .object({
    name: z.string().min(1).max(120),
    tel: z.string().max(40),
    n: count,
    g: count,
    dep: amount,
    in: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
    ch: z.array(lineSchema).max(1_000),
    paidNo: z.string().max(40).optional(),
  })
  .passthrough();

const roomSchema = z
  .object({
    id: z.string().min(1).max(20),
    t: z.enum(["Standard", "Deluxe", "Suite", "Villa"]),
    p: amount,
    s: z.enum(["free", "busy", "clean"]),
    st: staySchema.nullable(),
  })
  .passthrough()
  .superRefine((room, context) => {
    if ((room.s === "busy") !== (room.st !== null)) {
      context.addIssue({
        code: "custom",
        message: "Room occupancy and guest data must agree.",
        path: ["st"],
      });
    }
  });

const transactionSchema = z
  .object({
    no: z.string().regex(/^INV-\d{4,}$/),
    at: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
    lines: z.array(lineSchema).min(1).max(1_000),
    c: z
      .object({ sub: amount, sv: amount, tx: amount, total: amount })
      .passthrough(),
    dep: amount,
    due: amount,
    m: z.enum(["Tunai", "QRIS", "Bank", "Kartu"]),
    rcv: amount,
    ch: amount,
    ref: z.string().max(500),
    guest: z.string().max(120),
    room: z.string().max(20),
  })
  .passthrough();

const configSchema = z
  .object({
    qris: z.string().max(15_000_000),
    banks: z
      .array(
        z
          .object({
            b: z.string().min(1).max(80),
            no: z.string().min(1).max(80),
            an: z.string().max(120),
          })
          .passthrough(),
      )
      .max(100),
  })
  .passthrough();

export const hotelStateSchema = z
  .object({
    seq: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
    tx: z.array(transactionSchema).max(100_000),
    rooms: z.array(roomSchema).min(1).max(500),
    cfg: configSchema,
  })
  .passthrough()
  .superRefine((state, context) => {
    const roomIds = state.rooms.map((room) => room.id);
    if (new Set(roomIds).size !== roomIds.length) {
      context.addIssue({
        code: "custom",
        message: "Room identifiers must be unique.",
        path: ["rooms"],
      });
    }
    const invoiceNumbers = state.tx.map((transaction) => transaction.no);
    if (new Set(invoiceNumbers).size !== invoiceNumbers.length) {
      context.addIssue({
        code: "custom",
        message: "Invoice numbers must be unique.",
        path: ["tx"],
      });
    }
  });

export type HotelState = z.infer<typeof hotelStateSchema>;

const defaultRooms = [
  ["101", "Standard", 450000],
  ["102", "Standard", 450000],
  ["103", "Standard", 450000],
  ["104", "Standard", 450000],
  ["201", "Deluxe", 650000],
  ["202", "Deluxe", 650000],
  ["203", "Deluxe", 650000],
  ["204", "Deluxe", 650000],
  ["301", "Suite", 1200000],
  ["302", "Suite", 1200000],
  ["V1", "Villa", 2500000],
  ["V2", "Villa", 2500000],
] as const;

export function createInitialHotelState(): HotelState {
  return {
    seq: 1,
    tx: [],
    rooms: defaultRooms.map(([id, t, p]) => ({
      id,
      t,
      p,
      s: "free",
      st: null,
    })),
    cfg: {
      qris: "",
      banks: [{ b: "BCA", no: "1234567890", an: "huss huss huss hotel" }],
    },
  };
}

export function canInitializeHotelState(role: RoleCode, next: HotelState): boolean {
  if (role === "ADMIN") return true;

  const initial = createInitialHotelState();
  return (
    next.seq === initial.seq &&
    next.tx.length === 0 &&
    JSON.stringify(next.rooms) === JSON.stringify(initial.rooms) &&
    JSON.stringify(next.cfg) === JSON.stringify(initial.cfg)
  );
}

export function canUpdateHotelState(
  role: RoleCode,
  current: HotelState,
  next: HotelState,
): boolean {
  if (role === "ADMIN") return true;

  const roomsUnchanged =
    current.rooms.length === next.rooms.length &&
    current.rooms.every(
      (room, index) =>
        room.id === next.rooms[index].id &&
        room.t === next.rooms[index].t &&
        room.p === next.rooms[index].p,
    );
  const settingsUnchanged = JSON.stringify(current.cfg) === JSON.stringify(next.cfg);
  const historyPreserved =
    current.tx.length <= next.tx.length &&
    current.tx.every(
      (transaction, index) =>
        JSON.stringify(transaction) === JSON.stringify(next.tx[index]),
    );
  const invoiceSequenceValid =
    next.seq === current.seq + (next.tx.length - current.tx.length);

  return roomsUnchanged && settingsUnchanged && historyPreserved && invoiceSequenceValid;
}
