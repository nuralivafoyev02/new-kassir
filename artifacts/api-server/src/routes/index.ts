import { Router } from "express";
import healthRouter from "./health";
import usersRouter from "./users";
import transactionsRouter from "./transactions";
import receiptsRouter from "./receipts";
import premiumRouter from "./premium";
import categoriesRouter from "./categories";
import settingsRouter from "./settings";
import adminRouter from "./admin";
import webhookRouter from "./webhook";

const router = Router();

router.use(healthRouter);
router.use(usersRouter);
router.use(transactionsRouter);
router.use(receiptsRouter);
router.use(premiumRouter);
router.use(categoriesRouter);
router.use(settingsRouter);
router.use(adminRouter);
router.use(webhookRouter);

export default router;
