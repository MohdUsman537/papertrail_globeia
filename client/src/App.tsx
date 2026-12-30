
import { useEffect, useState } from "react";
import api from "./api/axios";
import "./App.css";

type Order = {
  id: string;
  reference: string;
  customerName: string;
  service: { name: string } | string;
  stage: string;
  dueDate: string;
  status: string;
};

function App() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [stage, setStage] = useState("ALL");
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [staffName, setStaffName] = useState("");
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function fetchOrders() {
    try {
      setLoading(true);
      const response = await api.get("/orders");
      setOrders(response.data.data);
    } catch {
      setError("Unable to fetch orders");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchOrders();
  }, []);

  const filteredOrders =
    stage === "ALL"
      ? orders
      : orders.filter((order) => order.stage === stage);

  const lateCount = orders.filter((o) => o.status === "LATE").length;
  const riskCount = orders.filter((o) => o.status === "AT_RISK").length;
  const openCount = orders.filter((o) => o.stage !== "DELIVERED").length;

  function formatStage(value: string) {
    return value.replaceAll("_", " ");
  }

  async function performAction(action: "advance" | "hold" | "resume") {
    if (!selectedOrder) return;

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
      const body =
        action === "hold"
          ? { staffName, reason }
          : { staffName };

      const response = await api.patch(
        `/orders/${selectedOrder.id}/${action}`,
        body
      );

      setMessage(response.data.message || "Action successful");
      setSelectedOrder(null);
      setReason("");
      await fetchOrders();
    } catch (err: any) {
      setError(err.response?.data?.message || "Action failed");
    }
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <h2 className="logo">PaperTrail<span>.</span></h2>
        <p className="nav-heading">WORKSPACE</p>
        <div className="nav-item active">▦ &nbsp; Operations</div>
        <div className="sidebar-bottom">Document Operations</div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div>
            <p className="eyebrow">WORKSPACE / OPERATIONS</p>
            <h1>Operations Dashboard</h1>
            <p className="subtitle">Monitor and manage document service orders.</p>
          </div>
          <div className="staff">👤 &nbsp; Operations Staff</div>
        </header>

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

        <section className="orders-section">
          <div className="orders-heading">
            <div>
              <h2>All Orders</h2>
              <p>Click an order to manage its progress.</p>
            </div>

            <select value={stage} onChange={(e) => setStage(e.target.value)}>
              <option value="ALL">All stages</option>
              {["RECEIVED", "DOCS_CHECKED", "SUBMITTED", "ISSUED", "ON_HOLD", "DELIVERED"].map((s) => (
                <option key={s} value={s}>{formatStage(s)}</option>
              ))}
            </select>
          </div>

          {message && <p className="success-message">{message}</p>}
          {error && <p className="error">{error}</p>}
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
                      onClick={() => {
                        setSelectedOrder(order);
                        setError("");
                        setMessage("");
                      }}
                    >
                      <td className="reference">{order.reference}</td>
                      <td>{order.customerName}</td>
                      <td>
                        {typeof order.service === "string"
                          ? order.service
                          : order.service?.name}
                      </td>
                      <td>{formatStage(order.stage)}</td>
                      <td>{new Date(order.dueDate).toLocaleDateString("en-IN")}</td>
                      <td>
                        <span className={`status ${order.status?.toLowerCase()}`}>
                          {formatStage(order.status || "UNKNOWN")}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {filteredOrders.length === 0 && (
                    <tr><td colSpan={6} className="empty">No orders found.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {selectedOrder && (
          <div className="modal-overlay" onClick={() => setSelectedOrder(null)}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <div>
                  <p className="eyebrow">ORDER DETAILS</p>
                  <h2>{selectedOrder.reference}</h2>
                </div>
                <button className="close-btn" onClick={() => setSelectedOrder(null)}>×</button>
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
                  <p>{new Date(selectedOrder.dueDate).toLocaleDateString("en-IN")}</p>
                </div>
              </div>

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
                    <label>Hold Reason (only required to hold)</label>
                    <textarea
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      placeholder="Why is this order being held?"
                    />
                  </div>
              )}

              {error && <p className="error">{error}</p>}

              <div className="action-buttons">
                {selectedOrder.stage !== "DELIVERED" &&
                  selectedOrder.stage !== "ON_HOLD" && (
                    <>
                      <button className="advance-btn" onClick={() => performAction("advance")}>
                        Advance Stage
                      </button>
                      <button className="hold-btn" onClick={() => performAction("hold")}>
                        Put on Hold
                      </button>
                    </>
                )}

                {selectedOrder.stage === "ON_HOLD" && (
                  <button className="advance-btn" onClick={() => performAction("resume")}>
                    Resume Order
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
