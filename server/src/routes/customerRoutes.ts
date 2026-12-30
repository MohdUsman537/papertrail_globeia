import { Router } from "express";
import { trackOrderController } from "../controller/customerController.js";

const router = Router();

router.post("/track", trackOrderController);

export default router;
