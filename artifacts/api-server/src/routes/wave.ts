import { Router } from "express";
import { db, sessionsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { SendWaveParams } from "@workspace/api-zod";

const router = Router();

router.post("/sessions/:id/wave", async (req, res) => {
  const parsed = SendWaveParams.safeParse(req.params);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid params" });
  }

  const [session] = await db
    .select()
    .from(sessionsTable)
    .where(eq(sessionsTable.id, parsed.data.id));

  if (!session || !session.companionId) {
    return res.status(404).json({ error: "Session not found or no companion" });
  }

  await db
    .update(sessionsTable)
    .set({ waveReceivedAt: new Date() })
    .where(eq(sessionsTable.id, session.companionId));

  return res.json({ ok: true });
});

export default router;
