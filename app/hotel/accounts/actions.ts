"use server";

import { hash } from "bcryptjs";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { auth } from "@/auth";
import {
  createStaffUser,
  deleteStaffUser,
  updateStaffPassword,
  updateStaffUser,
} from "@/lib/users";
import { isRoleCode } from "@/lib/roles";

async function requireAdmin() {
  const session = await auth();
  if (!session?.user || !isRoleCode(session.user.role) || session.user.role !== "ADMIN") {
    throw new Error("Akses ditolak.");
  }
  return session;
}

function auditActor(session: Awaited<ReturnType<typeof requireAdmin>>) {
  return {
    id: session.user.id,
    email: session.user.email || "",
  };
}

const createSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(254).transform((value) => value.toLowerCase()),
  password: z.string().min(12).max(72),
  role: z.enum(["ADMIN", "MANAGER", "RESEPSIONIS"]),
});

export async function createAccount(formData: FormData) {
  const session = await requireAdmin();
  const parsed = createSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
    role: formData.get("role"),
  });
  if (!parsed.success) throw new Error("Data akun tidak valid.");
  await createStaffUser({
    ...parsed.data,
    passwordHash: await hash(parsed.data.password, 12),
  }, auditActor(session));
  revalidatePath("/hotel/accounts");
}

const editSchema = z.object({
  id: z.string().regex(/^\d+$/),
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(254).transform((value) => value.toLowerCase()),
  role: z.enum(["ADMIN", "MANAGER", "RESEPSIONIS"]),
  active: z.enum(["1", "0"]),
});

export async function editAccount(formData: FormData) {
  const session = await requireAdmin();
  const parsed = editSchema.safeParse({
    id: formData.get("id"),
    name: formData.get("name"),
    email: formData.get("email"),
    role: formData.get("role"),
    active: formData.get("active"),
  });
  if (!parsed.success) throw new Error("Data akun tidak valid.");
  await updateStaffUser({
    ...parsed.data,
    active: parsed.data.active === "1",
  }, auditActor(session));
  revalidatePath("/hotel/accounts");
}

export async function resetAccountPassword(formData: FormData) {
  const session = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const password = String(formData.get("password") ?? "");
  if (!/^\d+$/.test(id) || password.length < 12 || Buffer.byteLength(password, "utf8") > 72) {
    throw new Error("Password baru minimal 12 karakter.");
  }
  await updateStaffPassword(id, await hash(password, 12), auditActor(session));
  revalidatePath("/hotel/accounts");
}

export async function deleteAccount(formData: FormData) {
  const session = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!/^\d+$/.test(id)) throw new Error("Akun tidak valid.");
  if (id === session.user.id) throw new Error("Anda tidak dapat menghapus akun yang sedang login.");
  await deleteStaffUser(id, auditActor(session));
  revalidatePath("/hotel/accounts");
}
