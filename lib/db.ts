import mysql, { type Pool, type PoolOptions } from "mysql2/promise";

const globalForHotel = globalThis as typeof globalThis & {
  hotelDbPool?: Pool;
};

function parseDatabaseUrl(value: string): Pick<PoolOptions, "host" | "port" | "user" | "password" | "database"> {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error("DATABASE_URL must be a valid MySQL connection URL.");
  }

  let user: string;
  let password: string;
  let database: string;
  try {
    user = decodeURIComponent(url.username);
    password = decodeURIComponent(url.password);
    database = decodeURIComponent(url.pathname.replace(/^\/+/, ""));
  } catch {
    throw new Error("DATABASE_URL contains invalid encoded credentials or database name.");
  }

  const port = Number(url.port || "3306");
  if (
    url.protocol !== "mysql:" ||
    !url.hostname ||
    !user ||
    !database ||
    database.includes("/") ||
    !Number.isInteger(port) ||
    port < 1 ||
    port > 65535
  ) {
    throw new Error("DATABASE_URL must include a MySQL host, user, database, and valid port.");
  }

  return {
    host: url.hostname,
    port,
    user,
    password,
    database,
  };
}

export function getDbPool(): Pool {
  if (globalForHotel.hotelDbPool) return globalForHotel.hotelDbPool;

  const databaseUrl = process.env.DATABASE_URL?.trim();
  if (databaseUrl) {
    globalForHotel.hotelDbPool = mysql.createPool({
      ...parseDatabaseUrl(databaseUrl),
      connectionLimit: 5,
      charset: "utf8mb4",
      supportBigNumbers: true,
      bigNumberStrings: true,
      waitForConnections: true,
    });
    return globalForHotel.hotelDbPool;
  }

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
