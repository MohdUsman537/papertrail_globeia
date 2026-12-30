
import { useEffect, useState } from "react";
import api from "./api/axios";
import "./App.css";

type HistoryItem = {
  id: string;
  action: string;
  fromStage: string | null;
  toStage: string | null;
  reason: string | null;
  staffName: string;
  createdAt: string;
};

type Order = {
  id: string;
  reference: string;
  customerName: string;
  service: { name: string } | string;
  stage: string;
  dueDate: string;
  status: string;
};

type Recommendation = {
  id: string;
  reference: string;
  customerName: string;
  customerEmail: string;
  service: string;
  stage: string;
  receivedOn: string;
  dueDate: string;
  neededBy: string | null;
  isLate: boolean;
  isAtRisk: boolean;
  status: string;
  priorityScore: number;
  priorityReasons: string[];
};

type View = "operations" | "priority";

function App() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [stage, setStage] = useState("ALL");
  const [view, setView] = useState<View>("operations");

  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [blockedOrders, setBlockedOrders] = useState(0);
  const [totalActionable, setTotalActionable] = useState(0);
  const [priorityLoading, setPriorityLoading] = useState(false);

  const [staffName, setStaffName] = useState("");
  const [reason, setReason] = useState("");

  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function fetchOrders() {
    try {
      setLoading(true);

      const response = await api.get("/orders");
      setOrders(response.data.data);
    } catch {
      setError("Unable to fetch orders.");
    } finally {
      setLoading(false);
    }
  }

  async function fetchRecommendations() {
    try {
      setPriorityLoading(true);
      setError("");

      const response = await api.get("/orders/recommendations");

      const data = response.data.data;

      setRecommendations(data.recommendations);
      setBlockedOrders(data.blockedOrders);
      setTotalActionable(data.totalActionable);
    } catch {
      setError("Unable to fetch priority recommendations.");
    } finally {
      setPriorityLoading(false);
    }
  }

  useEffect(() => {
    fetchOrders();
  }, []);

  const filteredOrders =
    stage === "ALL"
      ? orders
      : orders.filter((order) => order.stage === stage);

  const lateCount = orders.filter(
    (order) => order.status === "LATE"
  ).length;

  const riskCount = orders.filter(
    (order) => order.status === "AT_RISK"
  ).length;

  const openCount = orders.filter(
    (order) => order.stage !== "DELIVERED"
  ).length;

  function formatStage(value: string) {
    return value.replaceAll("_", " ");
  }

  function formatDate(value: string) {
    return new Date(value).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  }

  async function fetchHistory(orderId: string) {
    try {
      setHistoryLoading(true);
      setHistory([]);

      const response = await api.get(`/orders/${orderId}/history`);

      setHistory(response.data.data);
    } catch {
      setError("Unable to load order history.");
    } finally {
      setHistoryLoading(false);
    }
  }

  async function openOrder(order: Order) {
    setSelectedOrder(order);
    setError("");
    setMessage("");
    setReason("");

    await fetchHistory(order.id);
  }

  async function performAction(
    action: "advance" | "hold" | "resume"
  ) {
    if (!selectedOrder || actionLoading) return;

    setMessage("");
    setError("");

    if (!staffName.trim()) {
      setError("Please enter your staff name.");
      return;
    }

    if (action === "hold" && !reason.trim()) {
      setError("Please enter a reason for holding this order.");
      return;
    }

    try {
      setActionLoading(true);

      const body =
        action === "hold"
          ? {
              staffName: staffName.trim(),
              reason: reason.trim()
            }
          : {
              staffName: staffName.trim()
            };

      const response = await api.patch(
        `/orders/${selectedOrder.id}/${action}`,
        body
      );

      setMessage(response.data.message || "Action successful");
      setReason("");

      await fetchOrders();

      const updatedOrdersResponse = await api.get("/orders");

      const updatedOrder = updatedOrdersResponse.data.data.find(
        (order: Order) => order.id === selectedOrder.id
      );

      if (updatedOrder) {
        setSelectedOrder(updatedOrder);
        await fetchHistory(updatedOrder.id);
      }

      if (view === "priority") {
        await fetchRecommendations();
      }
    } catch (err: unknown) {
      const apiError = err as {
        response?: {
          data?: {
            message?: string;
          };
        };
      };

      setError(
        apiError.response?.data?.message || "Action failed."
      );
    } finally {
      setActionLoading(false);
    }
  }

  function getActionLabel(action: string) {
    const labels: Record<string, string> = {
      ORDER_CREATED: "Order created",
      ORDER_IMPORTED: "Order imported",
      STAGE_ADVANCED: "Stage advanced",
      ORDER_HELD: "Order put on hold",
      ORDER_RESUMED: "Order resumed"
    };

    return labels[action] || formatStage(action);
  }

  function openPriorityPage() {
    setView("priority");
    setError("");
    setMessage("");
    fetchRecommendations();
  }

  function openOperationsPage() {
    setView("operations");
    setError("");
    setMessage("");
    fetchOrders();
  }

  return (
    <div className="app">
      {/* SIDEBAR */}

      <aside className="sidebar">
        <h2 className="logo">
          PaperTrail<span>.</span>
        </h2>

        <p className="nav-heading">WORKSPACE</p>

        <div
          className={`nav-item ${
            view === "operations" ? "active" : ""
          }`}
          onClick={openOperationsPage}
        >
          ▦ &nbsp; Operations
        </div>

        <div
          className={`nav-item ${
            view === "priority" ? "active" : ""
          }`}
          onClick={openPriorityPage}
        >
          ◈ &nbsp; Priority Recommendations
        </div>

        <div className="sidebar-bottom">
          Document Operations
        </div>
      </aside>

      {/* MAIN CONTENT */}

      <main className="main">

        {/* OPERATIONS DASHBOARD */}

        {view === "operations" && (
          <>
            <header className="topbar">
              <div>
                <p className="eyebrow">
                  WORKSPACE / OPERATIONS
                </p>

                <h1>Operations Dashboard</h1>

                <p className="subtitle">
                  Monitor and manage document service orders.
                </p>
              </div>

              <div className="staff">
                👤 &nbsp; Operations Staff
              </div>
            </header>

            {/* STATISTICS */}

            <section className="stats">
              <div className="stat-card">
                <p>Total Orders</p>
                <h2>{orders.length}</h2>
                <span>All recorded orders</span>
              </div>

              <div className="stat-card">
                <p>Open Orders</p>
                <h2>{openCount}</h2>
                <span>Awaiting completion</span>
              </div>

              <div className="stat-card">
                <p>Late Orders</p>
                <h2 className="red">{lateCount}</h2>
                <span>Past their due date</span>
              </div>

              <div className="stat-card">
                <p>At Risk</p>
                <h2 className="orange">{riskCount}</h2>
                <span>Due soon</span>
              </div>
            </section>

            {/* ORDERS TABLE */}

            <section className="orders-section">
              <div className="orders-heading">
                <div>
                  <h2>All Orders</h2>
                  <p>
                    Click an order to manage its progress.
                  </p>
                </div>

                <select
                  value={stage}
                  onChange={(e) => setStage(e.target.value)}
                >
                  <option value="ALL">All stages</option>

                  {[
                    "RECEIVED",
                    "DOCS_CHECKED",
                    "SUBMITTED",
                    "ISSUED",
                    "ON_HOLD",
                    "DELIVERED"
                  ].map((item) => (
                    <option key={item} value={item}>
                      {formatStage(item)}
                    </option>
                  ))}
                </select>
              </div>

              {message && (
                <p className="success-message">{message}</p>
              )}

              {error && (
                <p className="error">{error}</p>
              )}

              {loading ? (
                <p className="message">Loading orders...</p>
              ) : (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>REFERENCE</th>
                        <th>CUSTOMER</th>
                        <th>SERVICE</th>
                        <th>STAGE</th>
                        <th>DUE DATE</th>
                        <th>STATUS</th>
                      </tr>
                    </thead>

                    <tbody>
                      {filteredOrders.map((order) => (
                        <tr
                          key={order.id}
                          className="clickable-row"
                          onClick={() => openOrder(order)}
                        >
                          <td className="reference">
                            {order.reference}
                          </td>

                          <td>{order.customerName}</td>

                          <td>
                            {typeof order.service === "string"
                              ? order.service
                              : order.service?.name}
                          </td>

                          <td>{formatStage(order.stage)}</td>

                          <td>
                            {new Date(
                              order.dueDate
                            ).toLocaleDateString("en-IN")}
                          </td>

                          <td>
                            <span
                              className={`status ${order.status?.toLowerCase()}`}
                            >
                              {formatStage(order.status || "UNKNOWN")}
                            </span>
                          </td>
                        </tr>
                      ))}

                      {filteredOrders.length === 0 && (
                        <tr>
                          <td colSpan={6} className="empty">
                            No orders found.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}

        {/* PRIORITY RECOMMENDATIONS PAGE */}

        {view === "priority" && (
          <>
            <header className="topbar">
              <div>
                <p className="eyebrow">
                  WORKSPACE / PRIORITY
                </p>

                <h1>Priority Recommendations</h1>

                <p className="subtitle">
                  Focus on the orders that need attention first.
                </p>
              </div>

              <button
                className="refresh-btn"
                onClick={fetchRecommendations}
                disabled={priorityLoading}
              >
                ↻ &nbsp; Refresh
              </button>
            </header>

            {/* PRIORITY STATISTICS */}

            <section className="stats">
              <div className="stat-card">
                <p>Total Actionable</p>
                <h2>{totalActionable}</h2>
                <span>Orders eligible for work</span>
              </div>

              <div className="stat-card">
                <p>Recommended</p>
                <h2>{recommendations.length}</h2>
                <span>Highest-priority orders</span>
              </div>

              <div className="stat-card">
                <p>Blocked Orders</p>
                <h2 className="orange">{blockedOrders}</h2>
                <span>Orders currently on hold</span>
              </div>

              <div className="stat-card">
                <p>Overdue Recommendations</p>
                <h2 className="red">
                  {
                    recommendations.filter(
                      (order) => order.status === "LATE"
                    ).length
                  }
                </h2>
                <span>Require urgent attention</span>
              </div>
            </section>

            {/* RECOMMENDATIONS TABLE */}

            <section className="orders-section">
              <div className="orders-heading">
                <div>
                  <h2>Recommended Work Queue</h2>
                  <p>
                    Ranked by urgency, customer deadlines and order age.
                  </p>
                </div>
              </div>

              {priorityLoading ? (
                <p className="message">
                  Calculating recommendations...
                </p>
              ) : error ? (
                <p className="error">{error}</p>
              ) : (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>RANK</th>
                        <th>REFERENCE</th>
                        <th>CUSTOMER</th>
                        <th>SERVICE</th>
                        <th>STAGE</th>
                        <th>DUE DATE</th>
                        <th>PRIORITY SCORE</th>
                        <th>WHY PRIORITIZED</th>
                      </tr>
                    </thead>

                    <tbody>
                      {recommendations.map((order, index) => (
                        <tr
                          key={order.id}
                          className="clickable-row"
                          onClick={() =>
                            openOrder({
                              id: order.id,
                              reference: order.reference,
                              customerName: order.customerName,
                              service: order.service,
                              stage: order.stage,
                              dueDate: order.dueDate,
                              status: order.status
                            })
                          }
                        >
                          <td>#{index + 1}</td>

                          <td className="reference">
                            {order.reference}
                          </td>

                          <td>{order.customerName}</td>

                          <td>{order.service}</td>

                          <td>{formatStage(order.stage)}</td>

                          <td>
                            {new Date(
                              order.dueDate
                            ).toLocaleDateString("en-IN")}
                          </td>

                          <td>
                            <span
                              className={`priority-score ${
                                order.priorityScore >= 90
                                  ? "high"
                                  : order.priorityScore >= 30
                                  ? "medium"
                                  : "low"
                              }`}
                            >
                              {order.priorityScore}
                            </span>
                          </td>

                          <td>
                            {order.priorityReasons.length > 0
                              ? order.priorityReasons.join(", ")
                              : "No immediate urgency"}
                          </td>
                        </tr>
                      ))}

                      {recommendations.length === 0 && (
                        <tr>
                          <td colSpan={8} className="empty">
                            No actionable recommendations available.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}

        {/* ORDER DETAILS MODAL */}

        {selectedOrder && (
          <div
            className="modal-overlay"
            onClick={() => setSelectedOrder(null)}
          >
            <div
              className="modal"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="modal-header">
                <div>
                  <p className="eyebrow">ORDER DETAILS</p>
                  <h2>{selectedOrder.reference}</h2>
                </div>

                <button
                  className="close-btn"
                  onClick={() => setSelectedOrder(null)}
                >
                  ×
                </button>
              </div>

              <div className="detail-grid">
                <div>
                  <label>Customer</label>
                  <p>{selectedOrder.customerName}</p>
                </div>

                <div>
                  <label>Service</label>
                  <p>
                    {typeof selectedOrder.service === "string"
                      ? selectedOrder.service
                      : selectedOrder.service?.name}
                  </p>
                </div>

                <div>
                  <label>Current Stage</label>
                  <p>{formatStage(selectedOrder.stage)}</p>
                </div>

                <div>
                  <label>Due Date</label>
                  <p>
                    {new Date(
                      selectedOrder.dueDate
                    ).toLocaleDateString("en-IN")}
                  </p>
                </div>
              </div>

              {/* ORDER HISTORY */}

              <div className="history-section">
                <div className="history-heading">
                  <h3>Activity Timeline</h3>
                  <span>{history.length} events</span>
                </div>

                {historyLoading ? (
                  <p className="message">Loading history...</p>
                ) : history.length === 0 ? (
                  <p className="message">
                    No history available for this order.
                  </p>
                ) : (
                  <div className="history-list">
                    {history.map((item) => (
                      <div
                        className="history-item"
                        key={item.id}
                      >
                        <div className="history-dot" />

                        <div className="history-content">
                          <h4>
                            {getActionLabel(item.action)}
                          </h4>

                          {item.fromStage && item.toStage && (
                            <p className="history-transition">
                              {formatStage(item.fromStage)}
                              <span> → </span>
                              {formatStage(item.toStage)}
                            </p>
                          )}

                          {item.reason && (
                            <p className="history-reason">
                              Reason: {item.reason}
                            </p>
                          )}

                          <span className="history-meta">
                            By {item.staffName || "System"}
                            {" · "}
                            {formatDate(item.createdAt)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* ORDER ACTIONS */}

              <div className="form-group">
                <label>Staff Name</label>

                <input
                  value={staffName}
                  onChange={(e) => setStaffName(e.target.value)}
                  placeholder="Enter your name"
                />
              </div>

              {selectedOrder.stage !== "DELIVERED" &&
                selectedOrder.stage !== "ON_HOLD" && (
                  <div className="form-group">
                    <label>Hold Reason</label>

                    <textarea
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      placeholder="Why is this order being held?"
                    />
                  </div>
                )}

              {error && (
                <p className="error">{error}</p>
              )}

              {message && (
                <p className="success-message">{message}</p>
              )}

              <div className="action-buttons">
                {selectedOrder.stage !== "DELIVERED" &&
                  selectedOrder.stage !== "ON_HOLD" && (
                    <>
                      <button
                        className="advance-btn"
                        disabled={actionLoading}
                        onClick={() => performAction("advance")}
                      >
                        {actionLoading
                          ? "Please wait..."
                          : "Advance Stage"}
                      </button>

                      <button
                        className="hold-btn"
                        disabled={actionLoading}
                        onClick={() => performAction("hold")}
                      >
                        Put on Hold
                      </button>
                    </>
                  )}

                {selectedOrder.stage === "ON_HOLD" && (
                  <button
                    className="advance-btn"
                    disabled={actionLoading}
                    onClick={() => performAction("resume")}
                  >
                    {actionLoading
                      ? "Please wait..."
                      : "Resume Order"}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
