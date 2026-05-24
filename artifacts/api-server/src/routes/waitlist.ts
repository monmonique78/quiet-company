import { Router } from "express";
import { db, waitlistTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { JoinWaitlistBody } from "@workspace/api-zod";

const router = Router();

router.post("/waitlist", async (req, res) => {
  const parsed = JoinWaitlistBody.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid request", details: parsed.error.issues });
  }

  const { email, language } = parsed.data;

  const existing = await db.select().from(waitlistTable).where(eq(waitlistTable.email, email));

  if (existing.length > 0) {
    return res.status(409).json({ error: "Email already on waitlist" });
  }

  const [entry] = await db.insert(waitlistTable).values({
    email,
    language: language ?? "en",
  }).returning();

  return res.status(201).json({
    id: entry.id,
    email: entry.email,
    createdAt: entry.createdAt.toISOString(),
  });
});

export default router;
