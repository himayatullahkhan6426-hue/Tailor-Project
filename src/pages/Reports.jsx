
import { useState } from "react";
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
import "../styles/Reports.css";

const reportData = {
  today: {
    orders: 3,
    revenue: 8500,
    customers: 2,
    unpaid: 4200,
  },
  week: {
    orders: 18,
    revenue: 42500,
    customers: 12,
    unpaid: 18500,
  },
  month: {
    orders: 64,
    revenue: 145000,
    customers: 38,
    unpaid: 52500,
  },
  all: {
    orders: 245,
    revenue: 625000,
    customers: 132,
    unpaid: 98500,
  },
};

const sampleOrders = [
  { garment: "Shalwar Kameez", quantity: 32, revenue: 96000 },
  { garment: "Formal Shirt", quantity: 24, revenue: 36000 },
  { garment: "Waistcoat", quantity: 15, revenue: 45000 },
  { garment: "Formal Pant", quantity: 12, revenue: 24000 },
  { garment: "Kurta", quantity: 10, revenue: 20000 },
];

export default function Reports() {
  const [period, setPeriod] = useState("month");

  const data = reportData[period];

  const statuses = [
    { label: "Delivered", count: 28, color: "delivered", icon: CheckCircle },
    { label: "In Progress", count: 18, color: "progress", icon: Clock },
    { label: "Pending", count: 12, color: "pending", icon: AlertCircle },
    { label: "Ready", count: 6, color: "ready", icon: CheckCircle },
  ];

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
            onChange={(e) => setPeriod(e.target.value)}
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
          <h3>{data.orders}</h3>
          <small>Selected period</small>
        </div>

        <div className="report-stat-card">
          <div className="report-stat-icon green">
            <Wallet size={21} />
          </div>
          <span>Payments Collected</span>
          <h3>Rs. {data.revenue.toLocaleString()}</h3>
          <small>Selected period</small>
        </div>

        <div className="report-stat-card">
          <div className="report-stat-icon blue">
            <Users size={21} />
          </div>
          <span>Customers</span>
          <h3>{data.customers}</h3>
          <small>Selected period</small>
        </div>

        <div className="report-stat-card">
          <div className="report-stat-icon orange">
            <TrendingUp size={21} />
          </div>
          <span>Total Unpaid</span>
          <h3>Rs. {data.unpaid.toLocaleString()}</h3>
          <small>Current sample balance</small>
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
            {statuses.map((status) => {
              const Icon = status.icon;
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
                        style={{ width: `${(status.count / 64) * 100}%` }}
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
                Rs. {data.revenue.toLocaleString()}
              </strong>
            </div>

            <div>
              <span>Total Unpaid</span>
              <strong className="financial-negative">
                Rs. {data.unpaid.toLocaleString()}
              </strong>
            </div>

            <div>
              <span>Orders Created</span>
              <strong>{data.orders}</strong>
            </div>
          </div>
        </section>
      </div>

      <section className="reports-panel garment-report-panel">
        <div className="reports-panel-heading">
          <div>
            <h3>Popular Garments</h3>
            <p>Sample garment order performance.</p>
          </div>
        </div>

        <div className="garment-report-table-wrapper">
          <table className="garment-report-table">
            <thead>
              <tr>
                <th>Garment</th>
                <th>Orders</th>
                <th>Revenue</th>
              </tr>
            </thead>

            <tbody>
              {sampleOrders.map((item) => (
                <tr key={item.garment}>
                  <td>{item.garment}</td>
                  <td>{item.quantity}</td>
                  <td>Rs. {item.revenue.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="reports-note">
        <AlertCircle size={17} />
        <p>
          These are sample figures for the page design. Reports will use
          actual customer, order, and payment records after database
          integration.
        </p>
      </div>
    </div>
  );
}
