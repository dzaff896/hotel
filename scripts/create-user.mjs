import bcrypt from "bcryptjs";
import dotenv from "dotenv";
import mysql from "mysql2/promise";
import { stdin, stdout } from "node:process";

dotenv.config({ path: ".env.local" });

const [emailArgument, nameArgument, roleArgument] = process.argv.slice(2);
const email = emailArgument?.trim().toLowerCase();
const name = nameArgument?.trim();
const role = roleArgument?.trim().toUpperCase();
const roles = new Set(["ADMIN", "MANAGER", "RESEPSIONIS"]);

if (!email || !name || !role || !roles.has(role)) {
  throw new Error(
    'Usage: npm run user:create -- <email> "<name>" <admin|manager|resepsionis>',
  );
}
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  throw new Error("Provide a valid email address.");
}
if (!stdin.isTTY || typeof stdin.setRawMode !== "function") {
  throw new Error("Create the account from an interactive terminal so the password can be entered privately.");
}

function readHidden(prompt) {
  return new Promise((resolve, reject) => {
    let value = "";
    stdout.write(prompt);
    stdin.setRawMode(true);
    stdin.resume();

    const finish = (error) => {
      stdin.setRawMode(false);
      stdin.pause();
      stdin.off("data", onData);
      stdout.write("\n");
      if (error) reject(error);
      else resolve(value);
    };

    const onData = (chunk) => {
      for (const character of chunk.toString("utf8")) {
        if (character === "\u0003") {
          finish(new Error("Account creation cancelled."));
          return;
        }
        if (character === "\r" || character === "\n") {
          finish();
          return;
        }
        if (character === "\u007f" || character === "\b") {
          value = value.slice(0, -1);
        } else {
          value += character;
        }
      }
    };

    stdin.on("data", onData);
  });
}

const password = await readHidden("Password (min. 12 characters): ");
const confirmation = await readHidden("Confirm password: ");
if (password.length < 12 || Buffer.byteLength(password, "utf8") > 72) {
  throw new Error("Password must be at least 12 characters and no more than 72 UTF-8 bytes.");
}
if (password !== confirmation) throw new Error("Passwords do not match.");

const host = process.env.DB_HOST;
const user = process.env.DB_USER;
const database = process.env.DB_NAME;
const port = Number(process.env.DB_PORT || "3306");
if (!host || !user || !database || !Number.isInteger(port)) {
  throw new Error("Database configuration is incomplete. Set DB_HOST, DB_PORT, DB_USER, and DB_NAME in .env.local.");
}

const connection = await mysql.createConnection({
  host,
  port,
  user,
  password: process.env.DB_PASSWORD ?? "",
  database,
  charset: "utf8mb4",
});

try {
  const [roleRows] = await connection.execute(
    "SELECT id FROM hotel_roles WHERE code = ? LIMIT 1",
    [role],
  );
  const roleId = roleRows[0]?.id;
  if (!roleId) throw new Error("Role row not found. Import database/schema.sql in phpMyAdmin first.");

  const [existingRows] = await connection.execute(
    "SELECT id FROM hotel_users WHERE email = ? LIMIT 1",
    [email],
  );
  if (existingRows.length) throw new Error(`An account already exists for ${email}.`);

  const passwordHash = await bcrypt.hash(password, 12);
  await connection.execute(
    "INSERT INTO hotel_users (role_id, name, email, password_hash) VALUES (?, ?, ?, ?)",
    [roleId, name, email, passwordHash],
  );
  stdout.write(`Created ${role} account for ${email}.\n`);
} finally {
  await connection.end();
}
