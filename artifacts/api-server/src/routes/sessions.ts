import { Router } from "express";
import { db, sessionsTable } from "@workspace/db";
import { eq, and, ne, isNull, sql, or, gt } from "drizzle-orm";
import { CreateSessionBody, EndSessionBody, GetSessionParams, EndSessionParams } from "@workspace/api-zod";

const router = Router();

const HEARTBEAT_TTL_MS = 60 * 1000;

function heartbeatCutoff() {
  return new Date(Date.now() - HEARTBEAT_TTL_MS);
}

function formatSession(session: typeof sessionsTable.$inferSelect, companion?: typeof sessionsTable.$inferSelect | null) {
  return {
    id: session.id,
    activity: session.activity,
    durationMinutes: session.durationMinutes,
    status: session.status,
    startedAt: session.startedAt.toISOString(),
    endedAt: session.endedAt ? session.endedAt.toISOString() : null,
    language: session.language,
    userName: session.userName ?? null,
    mood: session.mood ?? null,
    companion: companion ? {
      id: companion.id,
      activity: companion.activity,
      name: companion.userName ?? null,
      mood: companion.mood ?? null,
    } : undefined,
    endMessage: session.endMessage ?? null,
    companionEndMessage: session.companionEndMessage ?? null,
    meetSuggested: session.meetSuggested,
    sessionsTogether: session.sessionsTogether,
    waveReceivedAt: session.waveReceivedAt ? session.waveReceivedAt.toISOString() : null,
  };
}

router.post("/sessions", async (req, res) => {
  const parsed = CreateSessionBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid request", details: parsed.error.issues });
  }

  const { activity, durationMinutes, language, userName, mood, deviceId } = parsed.data;
  const now = new Date();

  const [session] = await db.insert(sessionsTable).values({
    activity,
    durationMinutes,
    language,
    userName: userName ?? null,
    mood: mood ?? null,
    deviceId: deviceId ?? null,
    status: "waiting",
    lastHeartbeat: now,
  }).returning();

  // Find a waiting companion: same activity, active heartbeat, different session, different device
  const cutoff = heartbeatCutoff();
  const waitingConditions = [
    eq(sessionsTable.status, "waiting"),
    eq(sessionsTable.activity, activity),
    ne(sessionsTable.id, session.id),
    isNull(sessionsTable.companionId),
    gt(sessionsTable.lastHeartbeat, cutoff),
  ];

  // Exclude same device to prevent self-matching
  if (deviceId) {
    waitingConditions.push(
      or(isNull(sessionsTable.deviceId), ne(sessionsTable.deviceId, deviceId))!
    );
  }

  const waitingCompanions = await db
    .select()
    .from(sessionsTable)
    .where(and(...waitingConditions))
    .orderBy(sessionsTable.startedAt)
    .limit(1);

  if (waitingCompanions.length > 0) {
    const companion = waitingCompanions[0];

    const previousSessionsTogether = await db
      .select({ count: sql<number>`count(*)` })
      .from(sessionsTable)
      .where(
        and(
          eq(sessionsTable.companionId, companion.id),
          eq(sessionsTable.status, "ended")
        )
      );

    const togetherCount = Number(previousSessionsTogether[0]?.count ?? 0);
    const meetSuggested = togetherCount >= 2;

    await db.update(sessionsTable)
      .set({
        companionId: companion.id,
        status: "active",
        meetSuggested,
        sessionsTogether: togetherCount + 1,
      })
      .where(eq(sessionsTable.id, session.id));

    await db.update(sessionsTable)
      .set({
        companionId: session.id,
        status: "active",
        meetSuggested,
        sessionsTogether: togetherCount + 1,
      })
      .where(eq(sessionsTable.id, companion.id));

    const [updatedSession] = await db.select().from(sessionsTable).where(eq(sessionsTable.id, session.id));
    return res.status(201).json(formatSession(updatedSession, companion));
  }

  return res.status(201).json(formatSession(session));
});

router.get("/sessions/:id", async (req, res) => {
  const parsed = GetSessionParams.safeParse(req.params);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid params" });
  }

  const [session] = await db.select().from(sessionsTable).where(eq(sessionsTable.id, parsed.data.id));
  if (!session) {
    return res.status(404).json({ error: "Session not found" });
  }

  let companion = null;
  if (session.companionId) {
    const [comp] = await db.select().from(sessionsTable).where(eq(sessionsTable.id, session.companionId));
    companion = comp ?? null;
  }

  return res.json(formatSession(session, companion));
});

router.post("/sessions/:id/heartbeat", async (req, res) => {
  const parsed = GetSessionParams.safeParse(req.params);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid params" });
  }

  const [session] = await db.select().from(sessionsTable).where(eq(sessionsTable.id, parsed.data.id));
  if (!session) {
    return res.status(404).json({ error: "Session not found" });
  }

  if (session.status !== "ended") {
    await db.update(sessionsTable)
      .set({ lastHeartbeat: new Date() })
      .where(eq(sessionsTable.id, parsed.data.id));
  }

  return res.status(204).send();
});

router.post("/sessions/:id/end", async (req, res) => {
  const paramsParsed = EndSessionParams.safeParse(req.params);
  if (!paramsParsed.success) {
    return res.status(400).json({ error: "Invalid params" });
  }

  const bodyParsed = EndSessionBody.safeParse(req.body);
  if (!bodyParsed.success) {
    return res.status(400).json({ error: "Invalid request" });
  }

  const { id } = paramsParsed.data;
  const { message } = bodyParsed.data;

  const [session] = await db.select().from(sessionsTable).where(eq(sessionsTable.id, id));
  if (!session) {
    return res.status(404).json({ error: "Session not found" });
  }

  const [ended] = await db.update(sessionsTable)
    .set({
      status: "ended",
      endedAt: new Date(),
      endMessage: message ?? null,
    })
    .where(eq(sessionsTable.id, id))
    .returning();

  if (session.companionId && message) {
    await db.update(sessionsTable)
      .set({ companionEndMessage: message })
      .where(eq(sessionsTable.id, session.companionId));
  }

  let companion = null;
  if (ended.companionId) {
    const [comp] = await db.select().from(sessionsTable).where(eq(sessionsTable.id, ended.companionId));
    companion = comp ?? null;
  }

  return res.json(formatSession(ended, companion));
});

export default router;
