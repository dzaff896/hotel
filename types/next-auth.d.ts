import type { DefaultSession } from "next-auth";
import type { RoleCode } from "@/lib/roles";

declare module "next-auth" {
  interface Session {
    user: DefaultSession["user"] & {
      id: string;
      role: RoleCode;
    };
  }

  interface User {
    role: RoleCode;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    role?: RoleCode;
  }
}
