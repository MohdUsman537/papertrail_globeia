# PaperTrail – Document Order Tracking System

PaperTrail is a document-service order tracking application designed to help operations staff monitor customer orders, identify delayed orders, and manage their progress through different processing stages.

## Tech Stack

**Frontend**
- React
- TypeScript
- Vite
- CSS

**Backend**
- Node.js
- Express.js
- TypeScript
- Prisma ORM (Object Relational Mapping)
- SQLite

**Testing**
- Vitest

## Features

- View all document service orders in an operations dashboard.
- Filter orders by processing stage.
- Identify late and at-risk orders.
- Advance an order to its next processing stage.
- Place orders on hold with a mandatory reason.
- Resume orders from the stage where they were held.
- Customer order tracking using order reference and email.
- Priority recommendations for operational staff.

## How to Run

After cloning the repository, run these three commands from the project root:

```bash
npm install --prefix server && npm install --prefix client
```

```bash
cd server && npx prisma migrate deploy && npm run seed
```

```bash
cd server && npm run dev
```

In another terminal, start the frontend:

```bash
cd client && npm run dev
```

Open the frontend URL shown by Vite, usually `http://localhost:5173`.

**Note:** The commands above assume the environment variables and database configuration are set up. The backend uses SQLite.

### Running Tests

From the `server` directory:

```bash
npx vitest run
```

## Important Design Decisions and Assumptions

Some rules and source data required interpretation. I made the following decisions:

1. **Processing stages:** Orders move through `RECEIVED → DOCS_CHECKED → SUBMITTED → ISSUED → DELIVERED`.

2. **On-hold orders:** `ON_HOLD` is treated as a temporary state. The previous stage is stored in `heldFrom`, allowing the order to resume from the same stage.

3. **Hold restrictions:** Delivered orders cannot be put on hold, and an order already on hold cannot be held again.

4. **SLA calculation:** Due dates are calculated from the received date, not the date of the latest stage change.

5. **Working days:** Monday to Friday are considered working days. Public holidays are not excluded because no holiday calendar was provided. The first working day after the received date is counted as Day 1.

6. **Late and at-risk orders:** An order is late when its due date is before the current reference date. An order is at risk when it is due today or within the next two working days. Late status takes precedence.

7. **Hold and SLA:** Putting an order on hold does not pause its SLA clock.

8. **Duplicate customers:** Orders are identified independently by their order reference. Customers can have multiple orders, including orders with the same email address.

9. **Missing hold reason:** For PT-1009, the original source did not contain a hold reason. A placeholder reason, `Reason not recorded in source data`, was used.

10. **Reference date:** The application uses a fixed reference date of 11 January 2027 for the assignment. It is centralised in the date utility module so it can be changed easily.

## Part 2 – Priority Recommendation Logic

The application recommends up to 10 actionable orders for an operations staff member starting their workday at 9 AM.

A simple rule-based scoring system is used:

| Condition | Priority points |
|---|---:|
| Order is overdue | +100 |
| Due today | +70 |
| Due in 1 working day | +50 |
| Due in 2 working days | +30 |
| Customer requested date is within 2 working days | +20 |

### Ranking Approach

- Delivered orders are excluded because no further processing is required.
- On-hold orders are excluded from actionable recommendations and counted separately as blocked orders.
- Orders are sorted by descending priority score.
- If two orders have the same score, the older received order is ranked first.
- The top 10 actionable orders are returned, or fewer if fewer than 10 are available.
- Each recommendation includes its priority score and the reasons contributing to it.

### Where This Could Make a Bad Recommendation

A high-priority order might require very little work, while a lower-scoring order could require several hours of processing. The current scoring system does not account for estimated effort, available staff capacity, or the consequences of missing a particular customer's deadline.

### Questions Before Improving the Algorithm

- How much time does each order typically require?
- Are some document types more important than others?
- Should certain customers or urgent requests receive additional priority?
- How many orders can an employee realistically complete in a day?

## New Tool and Learning Experience

**Tool:** Prisma ORM

Prisma was new to me during this project. I learned it by following its documentation, setting up the schema, generating the database migration, and using Prisma Client to query and update SQLite records.

One thing that initially confused me was how Prisma models and generated client methods correspond to database tables and relationships. Working through the schema and testing queries helped me understand the connection.

## Use of AI
I used AI as a development assistant during this project.

**What AI helped with:**
- Understanding the assignment requirements and breaking them into smaller tasks.
- Discussing backend architecture and API design.
- Understanding Prisma, TypeScript, and date calculations.
- Debugging implementation issues.
- Improving frontend structure and styling.
- Reviewing the priority recommendation approach.

**What I checked:**
- Tested API endpoints using Postman.
- Checked stage transitions and invalid operations.
- Verified due-date calculations and working-day handling.
- Ran automated tests for date utilities.
- Checked that customer tracking responses do not expose internal operational information.


## Unfinished Work and Next Steps

The core backend operations and initial Operations dashboard have been implemented.

Remaining work:
- Display complete order history in the frontend.
- Improve the order details interface.
- Add better loading and error states.
- Improve frontend validation and responsiveness.
- Add more automated tests for advance, hold, resume, and invalid transitions.
- Complete README and final end-to-end testing.

If I had more time, I would prioritise completing the order history interface and expanding backend tests before adding further features.

## Time Spent

**Approximate time spent:** [3-4 hours]

The time included understanding requirements, database setup, backend development, testing, and frontend implementation.