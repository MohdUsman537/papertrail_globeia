import { describe, it, expect } from "vitest";

import {
  addWorkingDays,
  calculateDueDate,
  isLate,
  isAtRisk
} from "../services/dateUtils.js";


describe("Date Utils", () => {

  it("should skip weekends when calculating working days", () => {
    const start = new Date("2027-01-08T00:00:00Z");

    const result = addWorkingDays(start, 1);

    expect(result.toISOString()).toContain("2027-01-11");
  });

  it("should calculate due date correctly", () => {
    const received = new Date("2027-01-08T00:00:00Z");

    const dueDate = calculateDueDate(received, 5);

    expect(dueDate.toISOString()).toContain("2027-01-15");
  });

  it("should identify late orders", () => {
    const dueDate = new Date("2027-01-08T00:00:00Z");
    const today = new Date("2027-01-11T00:00:00Z");

    expect(isLate(dueDate, "SUBMITTED", today)).toBe(true);
  });

  it("should not mark delivered orders as late", () => {
    const dueDate = new Date("2027-01-08T00:00:00Z");
    const today = new Date("2027-01-11T00:00:00Z");

    expect(isLate(dueDate, "DELIVERED", today)).toBe(false);
  });

  it("should identify orders at risk", () => {
    const dueDate = new Date("2027-01-13T00:00:00Z");
    const today = new Date("2027-01-11T00:00:00Z");

    expect(isAtRisk(dueDate, "SUBMITTED", today)).toBe(true);
  });

});