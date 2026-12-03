import { Router, type IRouter } from "express";
import healthRouter from "./health";
import cardsRouter from "./cards";
import audioRouter from "./audio";

const router: IRouter = Router();

router.use(healthRouter);
router.use(cardsRouter);
router.use(audioRouter);

export default router;
