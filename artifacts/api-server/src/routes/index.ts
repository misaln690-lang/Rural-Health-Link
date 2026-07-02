import { Router, type IRouter } from "express";
import healthRouter from "./health";
import dashboardRouter from "./dashboard";
import medicinesRouter from "./medicines";
import patientsRouter from "./patients";
import bedsRouter from "./beds";
import staffRouter from "./staff";
import alertsRouter from "./alerts";

const router: IRouter = Router();

router.use(healthRouter);
router.use(dashboardRouter);
router.use(medicinesRouter);
router.use(patientsRouter);
router.use(bedsRouter);
router.use(staffRouter);
router.use(alertsRouter);

export default router;
