
import { useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import {
  TrendingUp,
  Users,
  ShoppingBag,
  Wallet,
  CalendarDays,
  CheckCircle,
  Clock,
  AlertCircle,
} from "lucide-react";
import { db } from "../database/localDb";
import "../styles/Reports.css";

const formatCurrency = (amount) =>
  `Rs. ${Number(amount || 0).toLocaleString("en-PK")}`;

const getToday = () => {
  const date = new Date();
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60000)
    .toISOString()
    .slice(0, 10);
};

const getWeekStart = () => {
  const today = new Date(`${getToday()}T00:00:00`);
  const day = today.getDay();
  const difference = day === 0 ? 6 : day - 1;
  today.setDate(today.getDate() - difference);

  const offset = today.getTimezoneOffset();
  return new Date(today.getTime() - offset * 60000)
    .toISOString()
    .slice(0, 10);
};

const isWithinPeriod = (date, period) => {
  if (!date) return false;

  const value = String(date).slice(0, 10);
  const today = getToday();

  if (period === "all") return true;
  if (period === "today") return value === today;
  if (period === "week") return value >= getWeekStart() && value <= today;

  return value.slice(0, 7) === today.slice(0, 7);
};

const statusConfig = [
  {
    label: "Delivered",
    color: "delivered",
    icon: CheckCircle,
  },
  {
    label: "In Progress",
    color: "progress",
    icon: Clock,
  },
  {
    label: "Pending",
    color: "pending",
    icon: AlertCircle,
  },
  {
    label: "Ready",
    color: "ready",
    icon: CheckCircle,
  },
  {
    label: "Cancelled",
    color: "pending",
    icon: AlertCircle,
  },
];

export default function Reports() {
  const [period, setPeriod] = useState("month");

  const databaseData = useLiveQuery(
    async () => {
      const [customers, orders, orderItems, payments] = await Promise.all([
        db.customers.toArray(),
        db.orders.toArray(),
        db.orderItems.toArray(),
        db.payments.toArray(),
      ]);

      return { customers, orders, orderItems, payments };
    },
    [],
    {
      customers: [],
      orders: [],
      orderItems: [],
      payments: [],
    }
  );

  const { customers, orders, orderItems, payments } = databaseData;

  const report = useMemo(() => {
    const selectedOrders = orders.filter((order) =>
      isWithinPeriod(order.orderDate, period)
    );

    const selectedOrderIds = new Set(
      selectedOrders.map((order) => Number(order.id))
    );

    const selectedPayments = payments.filter((payment) =>
      isWithinPeriod(
        payment.paymentDate || payment.date,
        period
      )
    );

    const collected = selectedPayments.reduce(
      (sum, payment) => sum + Number(payment.amount || 0),
      0
    );

    const customerIds = new Set(
      selectedOrders.map((order) => Number(order.customerId))
    );

    // Calculate current unpaid balances using payment history.
    const paymentsByOrder = new Map();

    payments.forEach((payment) => {
      if (!payment.orderId) return;

      const orderId = Number(payment.orderId);
      const current = paymentsByOrder.get(orderId) || 0;

      paymentsByOrder.set(
        orderId,
        current + Number(payment.amount || 0)
      );
    });

    const totalUnpaid = orders.reduce((sum, order) => {
      const orderId = Number(order.id);
      const total = Number(order.totalAmount || 0);

      const hasPaymentRecords = payments.some(
        (payment) => Number(payment.orderId) === orderId
      );

      const paid = hasPaymentRecords
        ? paymentsByOrder.get(orderId) || 0
        : Number(order.advance || 0);

      return sum + Math.max(0, total - paid);
    }, 0);

    // Order status counts for the selected period.
    const statuses = statusConfig.map((status) => ({
      ...status,
      count: selectedOrders.filter(
        (order) =>
          String(order.status || "Pending").toLowerCase() ===
          status.label.toLowerCase()
      ).length,
    }));

    const statusTotal = statuses.reduce(
      (sum, status) => sum + status.count,
      0
    );

    // Popular garments based on order items in the selected period.
    const garmentMap = new Map();

    orderItems
      .filter((item) => selectedOrderIds.has(Number(item.orderId)))
      .forEach((item) => {
        const name =
          item.garmentName || item.garment || "Unknown Garment";

        const quantity = Number(item.quantity || 1);
        const price = Number(item.price || 0);

        const existing = garmentMap.get(name) || {
          garment: name,
          quantity: 0,
          revenue: 0,
        };

        existing.quantity += quantity;
        existing.revenue += price * quantity;

        garmentMap.set(name, existing);
      });

    const popularGarments = Array.from(garmentMap.values()).sort(
      (a, b) => b.quantity - a.quantity
    );

    return {
      totalOrders: selectedOrders.length,
      collected,
      customerCount: customerIds.size,
      totalUnpaid,
      statuses,
      statusTotal,
      popularGarments,
    };
  }, [orders, orderItems, payments, period]);

  return (
    <div className="reports-page">
      <div className="reports-heading">
        <div>
          <h2>Reports & Analytics</h2>
          <p>Track your shop performance and financial activity.</p>
        </div>

        <div className="reports-period">
          <CalendarDays size={17} />
          <select
            value={period}
            onChange={(event) => setPeriod(event.target.value)}
          >
            <option value="today">Today</option>
            <option value="week">This Week</option>
            <option value="month">This Month</option>
            <option value="all">All Time</option>
          </select>
        </div>
      </div>

      <div className="reports-stats">
        <div className="report-stat-card">
          <div className="report-stat-icon purple">
            <ShoppingBag size={21} />
          </div>
          <span>Total Orders</span>
          <h3>{report.totalOrders}</h3>
          <small>Selected period</small>
        </div>

        <div className="report-stat-card">
          <div className="report-stat-icon green">
            <Wallet size={21} />
          </div>
          <span>Payments Collected</span>
          <h3>{formatCurrency(report.collected)}</h3>
          <small>Selected period</small>
        </div>

        <div className="report-stat-card">
          <div className="report-stat-icon blue">
            <Users size={21} />
          </div>
          <span>Customers</span>
          <h3>{report.customerCount}</h3>
          <small>With orders in selected period</small>
        </div>

        <div className="report-stat-card">
          <div className="report-stat-icon orange">
            <TrendingUp size={21} />
          </div>
          <span>Total Unpaid</span>
          <h3>{formatCurrency(report.totalUnpaid)}</h3>
          <small>Current balance across all orders</small>
        </div>
      </div>

      <div className="reports-grid">
        <section className="reports-panel">
          <div className="reports-panel-heading">
            <div>
              <h3>Order Status Overview</h3>
              <p>Orders grouped by their current status.</p>
            </div>
          </div>

          <div className="report-status-list">
            {report.statuses.map((status) => {
              const Icon = status.icon;

              const percentage =
                report.statusTotal > 0
                  ? (status.count / report.statusTotal) * 100
                  : 0;

              return (
                <div className="report-status-item" key={status.label}>
                  <div className={`report-status-icon ${status.color}`}>
                    <Icon size={18} />
                  </div>

                  <div className="report-status-info">
                    <span>{status.label}</span>
                    <div className="report-status-track">
                      <div
                        className={`report-status-fill ${status.color}`}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>

                  <strong>{status.count}</strong>
                </div>
              );
            })}
          </div>
        </section>

        <section className="reports-panel">
          <div className="reports-panel-heading">
            <div>
              <h3>Financial Summary</h3>
              <p>Overview of payments and unpaid amounts.</p>
            </div>
          </div>

          <div className="financial-summary">
            <div>
              <span>Payments Collected</span>
              <strong className="financial-positive">
                {formatCurrency(report.collected)}
              </strong>
            </div>

            <div>
              <span>Total Unpaid</span>
              <strong className="financial-negative">
                {formatCurrency(report.totalUnpaid)}
              </strong>
            </div>

            <div>
              <span>Orders Created</span>
              <strong>{report.totalOrders}</strong>
            </div>
          </div>
        </section>
      </div>

      <section className="reports-panel garment-report-panel">
        <div className="reports-panel-heading">
          <div>
            <h3>Popular Garments</h3>
            <p>Garment performance for the selected period.</p>
          </div>
        </div>

        <div className="garment-report-table-wrapper">
          <table className="garment-report-table">
            <thead>
              <tr>
                <th>Garment</th>
                <th>Quantity</th>
                <th>Revenue</th>
              </tr>
            </thead>

            <tbody>
              {report.popularGarments.map((item) => (
                <tr key={item.garment}>
                  <td>{item.garment}</td>
                  <td>{item.quantity}</td>
                  <td>{formatCurrency(item.revenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {report.popularGarments.length === 0 && (
            <div className="payments-empty">
              <ShoppingBag size={30} />
              <h3>No garment records</h3>
              <p>No order items were found for this period.</p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
