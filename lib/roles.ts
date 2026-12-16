export const ROLE_CODES = ["ADMIN", "MANAGER", "RESEPSIONIS"] as const;

export type RoleCode = (typeof ROLE_CODES)[number];

export const ROLE_LABELS: Record<RoleCode, string> = {
  ADMIN: "Admin",
  MANAGER: "Manager",
  RESEPSIONIS: "Resepsionis",
};

export const ROLE_TASKS: Record<RoleCode, readonly string[]> = {
  ADMIN: [
    "Kelola akun, nama, email, role, status aktif, dan password staf.",
    "Kelola konfigurasi hotel, rekening bank, QRIS, dan reset data.",
    "Memantau operasional kamar, tamu, kasir, dan seluruh riwayat.",
    "Memiliki akses paling tinggi ke seluruh fitur sistem.",
  ],
  MANAGER: [
    "Memantau ketersediaan kamar dan performa operasional hotel.",
    "Membaca laporan kamar, tamu, penjualan, dan riwayat transaksi.",
    "Membantu pengawasan check-in/out dan layanan tambahan.",
    "Tidak dapat mengelola akun staf, pengaturan, atau reset data.",
  ],
  RESEPSIONIS: [
    "Melayani check-in tamu dan mencatat identitas serta lama menginap.",
    "Memantau kamar tersedia, melayani layanan, dan check-out.",
    "Melakukan penjualan langsung melalui Kasir Cepat.",
    "Tidak dapat mengelola akun, laporan, pengaturan, atau reset data.",
  ],
};

const ROLE_TABS: Record<RoleCode, readonly string[]> = {
  ADMIN: ["kamar", "stay", "cepat", "riwayat", "set"],
  MANAGER: ["kamar", "stay", "cepat", "riwayat"],
  RESEPSIONIS: ["kamar", "stay", "cepat"],
};

const OPERATIONAL_ACTIONS = [
  "filter",
  "layout",
  "room",
  "x",
  "ci",
  "svc",
  "sadd",
  "srm",
  "out",
  "out2",
  "add",
  "dec",
  "payq",
  "pm",
  "q",
  "bk",
  "cb",
  "cpn",
  "pay",
  "cp",
];

const ROLE_ACTIONS: Record<RoleCode, readonly string[]> = {
  ADMIN: [...OPERATIONAL_ACTIONS, "rcp", "badd", "bdel", "qdel", "rs"],
  MANAGER: [...OPERATIONAL_ACTIONS, "rcp"],
  RESEPSIONIS: OPERATIONAL_ACTIONS,
};

export function isRoleCode(value: unknown): value is RoleCode {
  return typeof value === "string" && ROLE_CODES.some((role) => role === value);
}

export function tabsForRole(role: RoleCode): readonly string[] {
  return ROLE_TABS[role];
}

export function actionsForRole(role: RoleCode): readonly string[] {
  return ROLE_ACTIONS[role];
}

export function canAccessTab(role: RoleCode, tab: string): boolean {
  return ROLE_TABS[role].includes(tab);
}

export function canPerformAction(role: RoleCode, action: string): boolean {
  return ROLE_ACTIONS[role].includes(action);
}
