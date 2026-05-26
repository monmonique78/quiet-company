import { Router } from "express";
import { db, sessionsTable, waitlistTable } from "@workspace/db";
import { eq, sql, and, gt } from "drizzle-orm";

const router = Router();

const HEARTBEAT_TTL_MS = 60 * 1000;

router.get("/stats/active", async (_req, res) => {
  const cutoff = new Date(Date.now() - HEARTBEAT_TTL_MS);

  const rows = await db
    .select({
      activity: sessionsTable.activity,
      count: sql<number>`cast(count(*) as integer)`,
    })
    .from(sessionsTable)
    .where(
      and(
        eq(sessionsTable.status, "active"),
        gt(sessionsTable.lastHeartbeat, cutoff)
      )
    )
    .groupBy(sessionsTable.activity);

  const totalActive = rows.reduce((sum, r) => sum + Number(r.count), 0);

  return res.json({
    totalActive,
    byActivity: rows.map((r) => ({ activity: r.activity, count: Number(r.count) })),
  });
});

router.get("/stats/community", async (_req, res) => {
  const [sessionStats] = await db
    .select({
      totalSessions: sql<number>`cast(count(*) as integer)`,
      totalMatched: sql<number>`cast(count(case when companion_id is not null then 1 end) as integer)`,
    })
    .from(sessionsTable);

  const [waitlistStats] = await db
    .select({
      totalWaitlist: sql<number>`cast(count(*) as integer)`,
    })
    .from(waitlistTable);

  return res.json({
    totalSessions: Number(sessionStats?.totalSessions ?? 0),
    totalMatched: Number(sessionStats?.totalMatched ?? 0),
    totalWaitlist: Number(waitlistStats?.totalWaitlist ?? 0),
  });
});

export default router;
