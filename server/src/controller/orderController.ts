import type { Request, Response } from "express";
import { getAllOrders , advanceOrder , holdOrder,
  resumeOrder} from "../services/orderServices.js";
import { getRecommendations , getOrderHistory } from "../services/orderServices.js";

export async function getOrders(req: Request, res: Response) {
  try {
    const stage = req.query.stage as string | undefined;
    const status = req.query.status as string | undefined;

    const orders = await getAllOrders(stage, status);

    res.status(200).json({
      success: true,
      count: orders.length,
      data: orders
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch orders"
    });
  }
}

export async function advanceOrderController(
  req: Request,
  res: Response
) {
  try {
    const { staffName } = req.body;
    const orderId = req.params.id;

    if (typeof orderId !== "string") {
  res.status(400).json({
    success: false,
    message: "Invalid order ID"
  });
  return;
}

    if (!staffName || !staffName.trim()) {
      res.status(400).json({
        success: false,
        message: "Staff name is required"
      });
      return;
    }

    const order = await advanceOrder(orderId, staffName);

    res.status(200).json({
      success: true,
      message: "Order advanced successfully",
      data: order
    });

  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown error";

    if (message === "ORDER_NOT_FOUND") {
      res.status(404).json({ success: false, message });
      return;
    }

    if (
      message === "ORDER_ON_HOLD" ||
      message === "ORDER_ALREADY_DELIVERED" ||
      message === "INVALID_STAGE"
    ) {
      res.status(400).json({ success: false, message });
      return;
    }

    console.error(error);
    res.status(500).json({
      success: false,
      message: "Failed to advance order"
    });
  }
}



export async function holdOrderController(
  req: Request,
  res: Response
) {
  try {
    const orderId = req.params.id;
    const { reason, staffName } = req.body;

    if (typeof orderId !== "string") {
      res.status(400).json({ success: false, message: "Invalid order ID" });
      return;
    }

    if (
      typeof reason !== "string" || !reason.trim() ||
      typeof staffName !== "string" || !staffName.trim()
    ) {
      res.status(400).json({
        success: false,
        message: "Reason and staff name are required"
      });
      return;
    }

    const order = await holdOrder(orderId, reason, staffName);

    res.status(200).json({
      success: true,
      message: "Order placed on hold",
      data: order
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";

    const status = message === "ORDER_NOT_FOUND" ? 404 : 400;

    res.status(status).json({ success: false, message });
  }
}

export async function resumeOrderController(
  req: Request,
  res: Response
) {
  try {
    const orderId = req.params.id;
    const { staffName } = req.body;

    if (typeof orderId !== "string") {
      res.status(400).json({ success: false, message: "Invalid order ID" });
      return;
    }

    if (typeof staffName !== "string" || !staffName.trim()) {
      res.status(400).json({
        success: false,
        message: "Staff name is required"
      });
      return;
    }

    const order = await resumeOrder(orderId, staffName);

    res.status(200).json({
      success: true,
      message: "Order resumed successfully",
      data: order
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";

    const status = message === "ORDER_NOT_FOUND" ? 404 : 400;

    res.status(status).json({ success: false, message });
  }
}

export async function recommendationsController(
  req: Request,
  res: Response
) {
  try {
    const result = await getRecommendations();

    res.status(200).json({
      success: true,
      data: result
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Failed to generate recommendations"
    });
  }
}

export async function orderHistoryController(
  req: Request,
  res: Response
) {
  try {
    const orderId = req.params.id;

    if (typeof orderId !== "string") {
      res.status(400).json({
        success: false,
        message: "Invalid order ID"
      });
      return;
    }

    const history = await getOrderHistory(orderId);

    res.status(200).json({
      success: true,
      count: history.length,
      data: history
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown error";

    if (message === "ORDER_NOT_FOUND") {
      res.status(404).json({
        success: false,
        message
      });
      return;
    }

    console.error(error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch order history"
    });
  }
}

