import { Router } from "express";
import { getOrders ,   advanceOrderController ,  holdOrderController, resumeOrderController , recommendationsController , orderHistoryController
} from "../controller/orderController.js";

const router = Router();

router.get("/", getOrders);
router.patch("/:id/advance", advanceOrderController);
router.patch("/:id/hold" , holdOrderController)
router.patch("/:id/resume" , resumeOrderController)
router.get("/recommendations", recommendationsController);
router.get("/:id/history", orderHistoryController);

export default router;