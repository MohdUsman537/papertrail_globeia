import { Router } from "express";
import { getOrders ,   advanceOrderController ,  holdOrderController, resumeOrderController , recommendationsController} from "../controller/orderController.js";

const router = Router();

router.get("/", getOrders);
router.patch("/:id/advance", advanceOrderController);
router.patch("/:id/hold" , holdOrderController)
router.patch("/:id/resume" , resumeOrderController)
router.get("/recommendations", recommendationsController);

export default router;