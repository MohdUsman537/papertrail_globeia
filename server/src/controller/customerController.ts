
import type { Request, Response } from "express";
import { trackOrder } from "../services/orderServices.js";


export async function trackOrderController(
  req: Request,
  res: Response
) {
  try {
    const { reference, email } = req.body;

    if (
      typeof reference !== "string" || !reference.trim() ||
      typeof email !== "string" || !email.trim()
    ) {
      res.status(400).json({
        success: false,
        message: "Reference and email are required"
      });
      return;
    }

    const order = await trackOrder(reference, email);

    res.status(200).json({
      success: true,
      data: order
    });

  } catch (error) {
    const message = error instanceof Error ? error.message : "";

    if (message === "ORDER_NOT_FOUND") {
      res.status(404).json({
        success: false,
        message: "Order not found or details do not match"
      });
      return;
    }

    res.status(500).json({
      success: false,
      message: "Tracking failed"
    });
  }
}



