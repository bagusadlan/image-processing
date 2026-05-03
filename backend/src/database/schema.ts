import {
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

export const jobs = pgTable("jobs", {
  id: uuid("id").primaryKey(),
  status: varchar("status", { length: 32 }).notNull(),
  error_message: text("error_message"),
  input_path: text("input_path").notNull(),
  output_path: text("output_path"),
  original_filename: text("original_filename").notNull(),
  progress: integer("progress").notNull().default(0),
  created_at: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updated_at: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export type JobRow = typeof jobs.$inferSelect;
