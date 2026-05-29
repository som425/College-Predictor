import { Router, type IRouter } from "express";
import healthRouter from "./health.js";
import csvRouter from "./csv.js";
import predictRouter from "./predict.js";
import collegesRouter from "./colleges.js";

const router: IRouter = Router();

router.use(healthRouter);
router.use(csvRouter);
router.use(predictRouter);
router.use(collegesRouter);

export default router;
