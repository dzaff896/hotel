import { describe, expect, it } from "vitest";
import { loginSchema, userCreateSchema } from "./validation";

describe("account input validation", () => {
  it("normalizes email casing for login", () => {
    expect(loginSchema.parse({ email: "  STAFF@HOTEL.COM ", password: "my-secret" })).toEqual({
      email: "staff@hotel.com",
      password: "my-secret",
    });
  });

  it("requires a strong password when provisioning a staff account", () => {
    const account = {
      name: "Hotel Staff",
      email: "staff@hotel.com",
      role: "RESEPSIONIS",
      password: "short",
    };

    expect(userCreateSchema.safeParse(account).success).toBe(false);
    expect(userCreateSchema.safeParse({ ...account, password: "a-secure-password-2026" }).success)
      .toBe(true);
  });
});
