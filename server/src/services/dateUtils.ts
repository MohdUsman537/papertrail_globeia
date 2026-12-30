// Fixed reference date for the assignment
export const TODAY = new Date("2027-01-11T00:00:00.000Z");

// Day	Number
// Sunday	0
// Monday	1
// Tuesday	2
// Wednesday 3
// Thursday	4
// Friday	5
// Saturday	6


export function addWorkingDays(startDate: Date,days: number,startDay: number = 1,endDay: number = 5):       // 1 to 5 are default values
Date {
  const result = new Date(startDate);
  let count = 0;

  while (count < days) {
    result.setUTCDate(result.getUTCDate() + 1);
    const day = result.getUTCDay();

    if (day >= startDay && day <= endDay) {
      count++;
    }
  }
  return result;
}

export function calculateDueDate(
  receivedOn: Date,
  targetWorkingDays: number,
  startDay: number = 1,
  endDay: number = 5
): Date {
  return addWorkingDays(
    receivedOn,
    targetWorkingDays,
    startDay,
    endDay
  );
}

function toDateNumber(date: Date): number {
  return Date.UTC(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate()
  );
}

export function isLate(
  dueDate: Date,
  stage: string,
  today: Date = TODAY
): boolean {
  if (stage === "DELIVERED") return false;

  return toDateNumber(dueDate) < toDateNumber(today);
}

export function isAtRisk(
  dueDate: Date,
  stage: string,
  today: Date = TODAY,
  startDay: number = 1,
  endDay: number = 5
): boolean {
  if (stage === "DELIVERED" || isLate(dueDate, stage, today)) {
    return false;
  }

  const riskDeadline = addWorkingDays(today, 2, startDay, endDay);

  return toDateNumber(dueDate) <= toDateNumber(riskDeadline);
}