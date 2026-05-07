import { Router, type IRouter } from "express";
import healthRouter from "./health";
import ordersRouter from "./orders";
import restaurantsRouter from "./restaurants";
import driversRouter from "./drivers";
import trackingRouter from "./tracking";
import statsRouter from "./stats";
import widgetRouter from "./widget";
import authRouter from "./auth";
import publicRouter from "./public";
import ownerRouter from "./owner";
import gostoRouter from "./gosto";
import storageRouter from "./storage";

const router: IRouter = Router();

router.use(authRouter);
router.use(healthRouter);
router.use(gostoRouter);
router.use(storageRouter);
router.use(ordersRouter);
router.use(restaurantsRouter);
router.use(driversRouter);
router.use(trackingRouter);
router.use(statsRouter);
router.use(widgetRouter);
router.use(publicRouter);
router.use(ownerRouter);

export default router;
