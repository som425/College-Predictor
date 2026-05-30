import { Router, type IRouter } from "express";
import healthRouter from "./health.js";
import authRouter from "./auth.js";
import csvRouter from "./csv.js";
import predictRouter from "./predict.js";
import collegesRouter from "./colleges.js";
import adminRouter from "./admin.js";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(csvRouter);
router.use(predictRouter);
router.use(collegesRouter);
router.use(adminRouter);

export default router;
