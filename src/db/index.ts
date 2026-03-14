import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import * as schema from "@/db/schema";

function resolveSqlitePath() {
  const url = process.env.DATABASE_URL ?? "file:./data/demo.db";
  if (!url.startsWith("file:")) {
    throw new Error("DATABASE_URL debe ser un path SQLite con prefijo file:");
  }
  const rawPath = url.replace(/^file:/, "");
  const absolutePath = path.isAbsolute(rawPath)
    ? rawPath
    : path.join(process.cwd(), rawPath);
  fs.mkdirSync(path.dirname(absolutePath), { recursive: true });
  return absolutePath;
}

const sqlite = new Database(resolveSqlitePath());
sqlite.pragma("journal_mode = WAL");
sqlite.pragma("foreign_keys = ON");

export const db = drizzle(sqlite, { schema });

export { schema };
