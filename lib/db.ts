import mysql, { type Pool } from "mysql2/promise";

const globalForHotel = globalThis as typeof globalThis & {
  hotelDbPool?: Pool;
};

export function getDbPool(): Pool {
  if (globalForHotel.hotelDbPool) return globalForHotel.hotelDbPool;

  const host = process.env.DB_HOST;
  const user = process.env.DB_USER;
  const database = process.env.DB_NAME;
  const port = Number(process.env.DB_PORT || "3306");

  if (!host || !user || !database || !Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("Database configuration is incomplete. Set DB_HOST, DB_PORT, DB_USER, and DB_NAME.");
  }

  globalForHotel.hotelDbPool = mysql.createPool({
    host,
    port,
    user,
    password: process.env.DB_PASSWORD ?? "",
    database,
    connectionLimit: 5,
    charset: "utf8mb4",
    supportBigNumbers: true,
    bigNumberStrings: true,
    waitForConnections: true,
  });
  return globalForHotel.hotelDbPool;
}
