import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { isRoleCode, type RoleCode } from "@/lib/roles";

export async function requireRole(roles: readonly RoleCode[]) {
  const session = await auth();
  if (!session?.user || !isRoleCode(session.user.role)) redirect("/login");
  if (!roles.includes(session.user.role)) redirect("/hotel");
  return session;
}
