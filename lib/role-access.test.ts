import { describe, expect, it } from "vitest";
import {
  ROLE_CODES,
  ROLE_TASKS,
  actionsForRole,
  canAccessTab,
  canPerformAction,
  isRoleCode,
  tabsForRole,
} from "./roles";

describe("role access", () => {
  it("defines the three hotel roles and rejects unknown role values", () => {
    expect(ROLE_CODES).toEqual(["ADMIN", "MANAGER", "RESEPSIONIS"]);
    expect(isRoleCode("MANAGER")).toBe(true);
    expect(isRoleCode("OWNER")).toBe(false);
  });

  it("limits the receptionist to room, guest, and cashier operations", () => {
    expect(tabsForRole("RESEPSIONIS")).toEqual(["kamar", "stay", "cepat"]);
  });

  it("allows managers to view history but reserves settings for admins", () => {
    expect(tabsForRole("MANAGER")).toContain("riwayat");
    expect(tabsForRole("MANAGER")).not.toContain("set");
    expect(tabsForRole("ADMIN")).toContain("set");
  });

  it("allows only Admin to change payment settings or reset operational data", () => {
    for (const role of ["MANAGER", "RESEPSIONIS"] as const) {
      expect(canPerformAction(role, "badd")).toBe(false);
      expect(canPerformAction(role, "bdel")).toBe(false);
      expect(canPerformAction(role, "qdel")).toBe(false);
      expect(canPerformAction(role, "rs")).toBe(false);
    }
    expect(canPerformAction("ADMIN", "badd")).toBe(true);
    expect(canPerformAction("ADMIN", "rs")).toBe(true);
  });

  it("keeps transaction receipts for managers and admins only", () => {
    expect(canAccessTab("MANAGER", "riwayat")).toBe(true);
    expect(canPerformAction("MANAGER", "rcp")).toBe(true);
    expect(canAccessTab("RESEPSIONIS", "riwayat")).toBe(false);
    expect(canPerformAction("RESEPSIONIS", "rcp")).toBe(false);
  });

  it("assigns each role a distinct set of operational responsibilities", () => {
    expect(ROLE_TASKS.ADMIN).toContain("Kelola akun, nama, email, role, status aktif, dan password staf.");
    expect(ROLE_TASKS.MANAGER).toContain("Membaca laporan kamar, tamu, penjualan, dan riwayat transaksi.");
    expect(ROLE_TASKS.RESEPSIONIS).toContain("Melakukan penjualan langsung melalui Kasir Cepat.");
    expect(actionsForRole("RESEPSIONIS")).toContain("ci");
    expect(actionsForRole("RESEPSIONIS")).toContain("out");
  });
});
