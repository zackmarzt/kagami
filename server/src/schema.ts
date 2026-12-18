import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

// Single-row save for the current run (id = 1); the whole game state is a
// JSON document the client owns (story graph, flags, stats, chronicle).
export const saves = sqliteTable("saves", {
  id: integer("id").primaryKey(),
  state: text("state").notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

// Endings gallery: survives new games, one row per unlocked ending.
export const endings = sqliteTable("endings", {
  id: text("id").primaryKey(),
  unlockedAt: integer("unlocked_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

// Manual save slots (1..3), separate from the autosave row.
export const saveSlots = sqliteTable("save_slots", {
  id: integer("id").primaryKey(),
  state: text("state").notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

// Persistent meta (unlocked CGs / achievements JSON), survives new games.
export const meta = sqliteTable("meta", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});
