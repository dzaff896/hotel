import { describe, expect, it } from "vitest";
import {
  canInitializeHotelState,
  canUpdateHotelState,
  createInitialHotelState,
  hotelStateSchema,
} from "./hotel-state";

const transaction = {
  no: "INV-0001",
  at: 1_767_000_000_000,
  lines: [{ n: "Kopi", q: 1, p: 25000 }],
  c: { sub: 25000, sv: 2500, tx: 3025, total: 30525 },
  dep: 0,
  due: 30525,
  m: "Tunai" as const,
  rcv: 30525,
  ch: 0,
  ref: "",
  guest: "",
  room: "",
};

describe("hotel operational state", () => {
  it("accepts the existing dashboard state shape", () => {
    const state = createInitialHotelState();
    state.rooms[0].s = "busy";
    state.rooms[0].st = {
      name: "Tamu",
      tel: "08123456789",
      n: 1,
      g: 2,
      dep: 0,
      in: 1_767_000_000_000,
      ch: [],
    };
    state.tx.push(transaction);
    state.seq = 2;

    expect(hotelStateSchema.parse(state)).toEqual(state);
  });

  it("only lets non-admin roles initialize the clean default state", () => {
    const initial = createInitialHotelState();
    expect(canInitializeHotelState("MANAGER", initial)).toBe(true);

    const imported = structuredClone(initial);
    imported.tx.push(transaction);
    imported.seq = 2;
    expect(canInitializeHotelState("MANAGER", imported)).toBe(false);
    expect(canInitializeHotelState("ADMIN", imported)).toBe(true);
  });

  it("allows room operations and new sales without changing settings or past invoices", () => {
    const current = createInitialHotelState();
    const next = structuredClone(current);
    next.tx.push(transaction);
    next.seq = 2;
    next.rooms[0].s = "busy";
    next.rooms[0].st = {
      name: "Tamu",
      tel: "",
      n: 1,
      g: 1,
      dep: 0,
      in: 1_767_000_000_000,
      ch: [],
      paidNo: transaction.no,
    };

    expect(canUpdateHotelState("RESEPSIONIS", current, next)).toBe(true);
    expect(canUpdateHotelState("MANAGER", current, next)).toBe(true);
  });

  it("blocks non-admin changes to settings, transaction history, and invoice sequence", () => {
    const current = createInitialHotelState();
    current.tx.push(transaction);
    current.seq = 2;

    const settingsChanged = structuredClone(current);
    settingsChanged.cfg.banks[0].no = "999";
    expect(canUpdateHotelState("MANAGER", current, settingsChanged)).toBe(false);

    const historyEdited = structuredClone(current);
    historyEdited.tx[0].due += 1;
    expect(canUpdateHotelState("RESEPSIONIS", current, historyEdited)).toBe(false);

    const historyReset = createInitialHotelState();
    expect(canUpdateHotelState("MANAGER", current, historyReset)).toBe(false);
    expect(canUpdateHotelState("ADMIN", current, historyReset)).toBe(true);

    const skippedInvoice = structuredClone(current);
    skippedInvoice.seq += 1;
    expect(canUpdateHotelState("MANAGER", current, skippedInvoice)).toBe(false);
  });

  it("rejects duplicated room or invoice identifiers", () => {
    const duplicateRoom = createInitialHotelState();
    duplicateRoom.rooms.push(structuredClone(duplicateRoom.rooms[0]));
    expect(hotelStateSchema.safeParse(duplicateRoom).success).toBe(false);

    const duplicateInvoice = createInitialHotelState();
    duplicateInvoice.tx.push(transaction, { ...transaction });
    expect(hotelStateSchema.safeParse(duplicateInvoice).success).toBe(false);
  });
});
