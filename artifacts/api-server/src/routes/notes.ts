import { Router } from "express";
import { db, sessionsTable } from "@workspace/db";
import { eq, isNotNull, ne, sql } from "drizzle-orm";
import { and } from "drizzle-orm";

const router = Router();

router.get("/notes/public", async (_req, res) => {
  const rows = await db
    .select({ message: sessionsTable.endMessage })
    .from(sessionsTable)
    .where(
      and(
        eq(sessionsTable.status, "ended"),
        isNotNull(sessionsTable.endMessage),
        ne(sessionsTable.endMessage, "")
      )
    )
    .orderBy(sql`${sessionsTable.endedAt} DESC NULLS LAST`)
    .limit(40);

  return res.json(rows.map((r) => ({ message: r.message as string })));
});

export default router;
