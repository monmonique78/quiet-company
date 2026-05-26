import { pgTable, text, serial, timestamp, integer, boolean, uuid } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const sessionsTable = pgTable("sessions", {
  id: uuid("id").defaultRandom().primaryKey(),
  activity: text("activity").notNull(),
  durationMinutes: integer("duration_minutes").notNull(),
  status: text("status").notNull().default("waiting"),
  language: text("language").notNull().default("en"),
  userName: text("user_name"),
  mood: text("mood"),
  companionId: uuid("companion_id"),
  endMessage: text("end_message"),
  companionEndMessage: text("companion_end_message"),
  meetSuggested: boolean("meet_suggested").notNull().default(false),
  sessionsTogether: integer("sessions_together").notNull().default(0),
  waveReceivedAt: timestamp("wave_received_at", { withTimezone: true }),
  startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
  endedAt: timestamp("ended_at", { withTimezone: true }),
  lastHeartbeat: timestamp("last_heartbeat", { withTimezone: true }).notNull().defaultNow(),
  deviceId: text("device_id"),
});

export const insertSessionSchema = createInsertSchema(sessionsTable).omit({
  id: true,
  startedAt: true,
  endedAt: true,
  companionId: true,
  companionEndMessage: true,
  meetSuggested: true,
  sessionsTogether: true,
});

export type InsertSession = z.infer<typeof insertSessionSchema>;
export type Session = typeof sessionsTable.$inferSelect;
