import { sql } from "drizzle-orm";
import {
  integer,
  primaryKey,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

export const users = sqliteTable("users", {
  id: text("id").primaryKey(),
  name: text("name"),
  email: text("email").unique(),
  emailVerified: integer("emailVerified", { mode: "timestamp_ms" }),
  image: text("image"),
  createdAt: integer("createdAt", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
  updatedAt: integer("updatedAt", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
});

export const accounts = sqliteTable(
  "accounts",
  {
    userId: text("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    provider: text("provider").notNull(),
    providerAccountId: text("providerAccountId").notNull(),
    refresh_token: text("refresh_token"),
    access_token: text("access_token"),
    expires_at: integer("expires_at"),
    token_type: text("token_type"),
    scope: text("scope"),
    id_token: text("id_token"),
    session_state: text("session_state"),
  },
  (table) => [primaryKey({ columns: [table.provider, table.providerAccountId] })],
);

export const sessions = sqliteTable("sessions", {
  sessionToken: text("sessionToken").primaryKey(),
  userId: text("userId")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expires: integer("expires", { mode: "timestamp_ms" }).notNull(),
});

export const verificationTokens = sqliteTable(
  "verificationToken",
  {
    identifier: text("identifier").notNull(),
    token: text("token").notNull(),
    expires: integer("expires", { mode: "timestamp_ms" }).notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.identifier, table.token] }),
    uniqueIndex("verification_token_token_idx").on(table.token),
  ],
);

export const categories = sqliteTable(
  "categories",
  {
    id: text("id").primaryKey(),
    userId: text("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    type: text("type", { enum: ["DEDUCTIBLE", "NO_DEDUCTIBLE"] })
      .notNull()
      .default("NO_DEDUCTIBLE"),
    monthlyBudgetCents: integer("monthlyBudgetCents"),
    createdAt: integer("createdAt", { mode: "timestamp_ms" })
      .notNull()
      .default(sql`(unixepoch() * 1000)`),
    updatedAt: integer("updatedAt", { mode: "timestamp_ms" })
      .notNull()
      .default(sql`(unixepoch() * 1000)`),
  },
  (table) => [uniqueIndex("category_user_name_idx").on(table.userId, table.name)],
);

export const expenses = sqliteTable("expenses", {
  id: text("id").primaryKey(),
  userId: text("userId")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  categoryId: text("categoryId").references(() => categories.id, {
    onDelete: "set null",
  }),
  merchant: text("merchant").notNull(),
  invoiceNumber: text("invoiceNumber"),
  expenseDate: integer("expenseDate", { mode: "timestamp_ms" }).notNull(),
  currency: text("currency").notNull().default("EUR"),
  subtotalCents: integer("subtotalCents").notNull(),
  taxCents: integer("taxCents").notNull(),
  totalCents: integer("totalCents").notNull(),
  notes: text("notes"),
  receiptImagePath: text("receiptImagePath"),
  ocrRawJson: text("ocrRawJson"),
  status: text("status", { enum: ["DRAFT", "CONFIRMED"] })
    .notNull()
    .default("DRAFT"),
  createdAt: integer("createdAt", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
  updatedAt: integer("updatedAt", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
});

export const budgetAlerts = sqliteTable(
  "budgetAlerts",
  {
    id: text("id").primaryKey(),
    userId: text("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    month: text("month").notNull(),
    categoryId: text("categoryId").references(() => categories.id, {
      onDelete: "set null",
    }),
    scopeKey: text("scopeKey").notNull(),
    thresholdPct: integer("thresholdPct").notNull(),
    triggeredAt: integer("triggeredAt", { mode: "timestamp_ms" })
      .notNull()
      .default(sql`(unixepoch() * 1000)`),
    message: text("message").notNull(),
    isRead: integer("isRead", { mode: "boolean" }).notNull().default(false),
  },
  (table) => [
    uniqueIndex("budget_alert_unique_idx").on(
      table.userId,
      table.month,
      table.scopeKey,
      table.thresholdPct,
    ),
  ],
);

export type CategoryType = "DEDUCTIBLE" | "NO_DEDUCTIBLE";
export type ExpenseStatus = "DRAFT" | "CONFIRMED";
