import prisma from "../config/db.js";

import {
  calculateDueDate,
  isLate,
  isAtRisk,
   TODAY, 
   addWorkingDays
} from "./dateUtils.js";

export async function getAllOrders(
  stage?: string,
  status?: string
) {
  const orders = await prisma.order.findMany({
    include: { service: true },
    orderBy: {
        reference: "asc"
    }
  });

  let result = orders.map((order) => {
    const dueDate = calculateDueDate(
      order.receivedOn,
      order.service.targetWorkingDays
    );

    const late = isLate(dueDate, order.stage);
    const atRisk = isAtRisk(dueDate, order.stage);

    return {
      id: order.id,
      reference: order.reference,
      customerName: order.customerName,
      customerEmail: order.customerEmail,
      service: order.service.name,
      stage: order.stage,
      receivedOn: order.receivedOn,
      dueDate,
      neededBy: order.neededBy,
      isLate: late,
      isAtRisk: atRisk,
      status: late ? "LATE" : atRisk ? "AT_RISK" : "ON_TIME"
    };
  });

  if (stage) {
    result = result.filter((order) => order.stage === stage);
  }

  if (status) {
    result = result.filter((order) => order.status === status);
  }

  return result;
}

const nextStage: Record<string, string> = {
  RECEIVED: "DOCS_CHECKED",
  DOCS_CHECKED: "SUBMITTED",
  SUBMITTED: "ISSUED",
  ISSUED: "DELIVERED"
};

export async function advanceOrder(
  orderId: string,
  staffName: string
) {
  return await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: orderId }
    });

    if (!order) {
      throw new Error("ORDER_NOT_FOUND");
    }

    if (order.stage === "ON_HOLD") {
      throw new Error("ORDER_ON_HOLD");
    }

    if (order.stage === "DELIVERED") {
      throw new Error("ORDER_ALREADY_DELIVERED");
    }

    const newStage = nextStage[order.stage];

    if (!newStage) {
      throw new Error("INVALID_STAGE");
    }

    const updatedOrder = await tx.order.update({
      where: { id: orderId },
      data: {
        stage: newStage,
        stageSince: TODAY
      }
    });

    await tx.orderHistory.create({
      data: {
        orderId,
        action: "STAGE_ADVANCED",
        fromStage: order.stage,
        toStage: newStage,
        staffName: staffName.trim()
      }
    });

    return updatedOrder;
  });
}


export async function holdOrder(
  orderId: string,
  reason: string,
  staffName: string
) {
  return await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: orderId }
    });

    if (!order) throw new Error("ORDER_NOT_FOUND");

    if (order.stage === "DELIVERED") {
      throw new Error("ORDER_ALREADY_DELIVERED");
    }

    if (order.stage === "ON_HOLD") {
      throw new Error("ORDER_ALREADY_ON_HOLD");
    }

    const updated = await tx.order.update({
      where: { id: orderId },
      data: {
        heldFrom: order.stage,
        holdReason: reason.trim(),
        stage: "ON_HOLD",
        stageSince: TODAY
      }
    });

    await tx.orderHistory.create({
      data: {
        orderId,
        action: "ORDER_HELD",
        fromStage: order.stage,
        toStage: "ON_HOLD",
        reason: reason.trim(),
        staffName: staffName.trim()
      }
    });

    return updated;
  });
}

export async function resumeOrder(
  orderId: string,
  staffName: string
) {
  return await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: orderId }
    });

    if (!order) throw new Error("ORDER_NOT_FOUND");

    if (order.stage !== "ON_HOLD" || !order.heldFrom) {
      throw new Error("ORDER_NOT_ON_HOLD");
    }

    const previousStage = order.heldFrom;

    const updated = await tx.order.update({
      where: { id: orderId },
      data: {
        stage: previousStage,
        stageSince: TODAY,
        heldFrom: null,
        holdReason: null
      }
    });

    await tx.orderHistory.create({
      data: {
        orderId,
        action: "ORDER_RESUMED",
        fromStage: "ON_HOLD",
        toStage: previousStage,
        staffName: staffName.trim()
      }
    });

    return updated;
  });
}



export async function trackOrder(
  reference: string,
  email: string
) {
  const order = await prisma.order.findUnique({
    where: { reference: reference.trim() },
    include: { service: true }
  });

  if (
    !order ||
    order.customerEmail.trim().toLowerCase() !== email.trim().toLowerCase()
  ) {
    throw new Error("ORDER_NOT_FOUND");
  }

  const dueDate = calculateDueDate(
    order.receivedOn,
    order.service.targetWorkingDays
  );

  const late = isLate(dueDate, order.stage);
  const atRisk = isAtRisk(dueDate, order.stage);

  return {
    reference: order.reference,
    customerName: order.customerName,
    service: order.service.name,
    stage: order.stage,
    receivedOn: order.receivedOn,
    dueDate,
    neededBy: order.neededBy,
    status: late ? "LATE" : atRisk ? "AT_RISK" : "ON_TIME"
  };
}


export async function getRecommendations() {
  const orders = await getAllOrders();

  const today = TODAY;

  const dateNumber = (value: Date | string) => {
    const date = new Date(value);

    return Date.UTC(
      date.getUTCFullYear(),
      date.getUTCMonth(),
      date.getUTCDate()
    );
  };

  const tomorrow = dateNumber(addWorkingDays(today, 1));
  const dayAfter = dateNumber(addWorkingDays(today, 2));
  const todayNumber = dateNumber(today);

  const actionable = orders
    .filter(order => order.stage !== "DELIVERED" && order.stage !== "ON_HOLD")
    .map(order => {
      const due = dateNumber(order.dueDate);
      const needed = order.neededBy
        ? dateNumber(order.neededBy)
        : null;

      let score = 0;
      const reasons: string[] = [];

      if (order.isLate) {
        score += 100;
        reasons.push("Overdue");
      } else if (due <= todayNumber) {
        score += 70;
        reasons.push("Due today");
      } else if (due <= tomorrow) {
        score += 50;
        reasons.push("Due in 1 working day");
      } else if (due <= dayAfter) {
        score += 30;
        reasons.push("Due in 2 working days");
      }

      if (
        needed !== null &&
        needed >= todayNumber &&
        needed <= dayAfter
      ) {
        score += 20;
        reasons.push("Customer needed-by date approaching");
      }

      return {
        ...order,
        priorityScore: score,
        priorityReasons: reasons
      };
    });

  actionable.sort((a, b) => {
    if (b.priorityScore !== a.priorityScore) {
      return b.priorityScore - a.priorityScore;
    }

    return dateNumber(a.receivedOn) - dateNumber(b.receivedOn);
  });

  return {
    recommendations: actionable.slice(0, 10),
    blockedOrders: orders.filter(order => order.stage === "ON_HOLD").length,
    totalActionable: actionable.length
  };
}


export const getOrderHistory = async (orderId: string) => {
    const order = await prisma.order.findUnique({
        where: {
            id: orderId
        }
    });

    if (!order) {
        throw new Error("ORDER_NOT_FOUND");
    }

    const history = await prisma.orderHistory.findMany({
        where: {
            orderId
        },
        orderBy: {
            createdAt: "desc"
        }
    });

    return history;
};