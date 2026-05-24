import { Router, type IRouter } from "express";
import healthRouter from "./health";
import sessionsRouter from "./sessions";
import waitlistRouter from "./waitlist";
import statsRouter from "./stats";

const router: IRouter = Router();

router.use(healthRouter);
router.use(sessionsRouter);
router.use(waitlistRouter);
router.use(statsRouter);

export default router;
