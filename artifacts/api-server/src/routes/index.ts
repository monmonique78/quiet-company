import { Router, type IRouter } from "express";
import healthRouter from "./health";
import sessionsRouter from "./sessions";
import waveRouter from "./wave";
import waitlistRouter from "./waitlist";
import statsRouter from "./stats";
import notesRouter from "./notes";

const router: IRouter = Router();

router.use(healthRouter);
router.use(sessionsRouter);
router.use(waveRouter);
router.use(waitlistRouter);
router.use(statsRouter);
router.use(notesRouter);

export default router;
