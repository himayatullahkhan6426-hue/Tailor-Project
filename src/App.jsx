
import { useEffect, useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";

import db from "./database/localDb";

import Customers from "./pages/Customers";
import Orders from "./pages/Orders";
import Measurements from "./pages/Measurements";
import Garments from "./pages/Garments";
import Payments from "./pages/Payments";
import SettingsPage from "./pages/Settings";

import {
  Scissors,
  LayoutDashboard,
  Users,
  ClipboardList,
  Wallet,
  Settings as SettingsIcon,
  Search,
  Bell,
  Menu,
  X,
  UserPlus,
  PlusCircle,
  PackageCheck,
  CalendarDays,
  MoreHorizontal,
  WifiOff,
  Clock,
  ChevronRight,
  TrendingUp,
  ShoppingBag,
  CheckCircle,
  AlertCircle,
} from "lucide-react";

// Navigation
const navigation = [
  { label: "Dashboard", icon: LayoutDashboard },
  { label: "Customers", icon: Users },
  { label: "Orders", icon: ClipboardList },
];

const formatCurrency = (amount) =>
  `Rs. ${Number(amount || 0).toLocaleString("en-PK")}`;

const formatDate = (dateValue) => {
  if (!dateValue) return "Not set";

  const date = new Date(dateValue);

  if (Number.isNaN(date.getTime())) return "Not set";

  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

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

  if (period === "week") {
    return value >= getWeekStart() && value <= today;
  }

  return value.slice(0, 7) === today.slice(0, 7);
};

const getDeliveryLabel = (dateValue) => {
  if (!dateValue) return "Not set";

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const deliveryDate = new Date(dateValue);
  deliveryDate.setHours(0, 0, 0, 0);

  const difference = Math.round(
    (deliveryDate - today) / (1000 * 60 * 60 * 24)
  );

  if (difference === 0) return "Today";
  if (difference === 1) return "Tomorrow";

  return formatDate(dateValue);
};

const getStatusColor = (status) => {
  const normalized = String(status || "").toLowerCase();

  if (normalized === "ready" || normalized === "delivered") {
    return "green";
  }

  if (normalized === "pending" || normalized === "cancelled") {
    return "orange";
  }

  return "blue";
};

const getGarmentNames = (items = []) => {
  if (!items.length) return "No garment details";

  return items.map((item) => {
    const name = item.garmentName || "Garment";
    const quantity = Number(item.quantity) || 1;

    return `${quantity} ${name}`;
  }).join(", ");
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

// Dashboard
function Dashboard() {
  const [period, setPeriod] = useState("month");

  const dashboardData = useLiveQuery(async () => {
    const [customers, orders, payments, orderItems] =
      await Promise.all([
        db.customers.toArray(),
        db.orders.toArray(),
        db.payments.toArray(),
        db.orderItems.toArray(),
      ]);

    const activeOrders = orders.filter((order) =>
      ["pending", "in progress"].includes(
        String(order.status || "").toLowerCase()
      )
    );

    const readyOrders = orders.filter(
      (order) =>
        String(order.status || "").toLowerCase() === "ready"
    );

    const paymentsByOrder = new Map();

    payments.forEach((payment) => {
      if (!payment.orderId) return;

      const orderId = Number(payment.orderId);

      paymentsByOrder.set(
        orderId,
        (paymentsByOrder.get(orderId) || 0) +
          Number(payment.amount || 0)
      );
    });

    const totalUnpaid = orders
      .filter(
        (order) =>
          String(order.status || "").toLowerCase() !== "cancelled"
      )
      .reduce((total, order) => {
        const orderId = Number(order.id);

        const hasPaymentRecords = payments.some(
          (payment) => Number(payment.orderId) === orderId
        );

        const paid = hasPaymentRecords
          ? paymentsByOrder.get(orderId) || 0
          : Number(order.advance) || 0;

        const unpaid = Number.isFinite(Number(order.unpaidAmount))
          ? Number(order.unpaidAmount)
          : Math.max(
              0,
              Number(order.totalAmount || 0) - paid
            );

        return total + Math.max(0, unpaid);
      }, 0);

    const totalCollected = payments.reduce(
      (total, payment) =>
        total + Number(payment.amount || 0),
      0
    );

    const recentOrders = [...orders]
      .sort(
        (a, b) =>
          new Date(b.orderDate || b.createdAt || 0) -
          new Date(a.orderDate || a.createdAt || 0)
      )
      .slice(0, 5)
      .map((order) => ({
        ...order,
        items: orderItems.filter(
          (item) => Number(item.orderId) === Number(order.id)
        ),
      }));

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const upcomingDeliveries = orders
      .filter((order) => {
        const status = String(order.status || "").toLowerCase();

        if (
          ["delivered", "cancelled"].includes(status) ||
          !order.deliveryDate
        ) {
          return false;
        }

        const deliveryDate = new Date(order.deliveryDate);
        deliveryDate.setHours(0, 0, 0, 0);

        return deliveryDate >= today;
      })
      .sort(
        (a, b) =>
          new Date(a.deliveryDate) - new Date(b.deliveryDate)
      )
      .slice(0, 5)
      .map((order) => ({
        ...order,
        items: orderItems.filter(
          (item) => Number(item.orderId) === Number(order.id)
        ),
      }));

    return {
      customers,
      orders,
      payments,
      orderItems,
      stats: {
        totalCustomers: customers.length,
        activeOrders: activeOrders.length,
        readyOrders: readyOrders.length,
        totalUnpaid,
        totalCollected,
        totalOrders: orders.length,
      },
      recentOrders,
      upcomingDeliveries,
    };
  }, []);

  // Reports calculations
  const report = useMemo(() => {
    const orders = dashboardData?.orders || [];
    const payments = dashboardData?.payments || [];
    const orderItems = dashboardData?.orderItems || [];

    const selectedOrders = orders.filter((order) =>
      isWithinPeriod(order.orderDate || order.createdAt, period)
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
      (sum, payment) =>
        sum + Number(payment.amount || 0),
      0
    );

    const customerIds = new Set(
      selectedOrders.map((order) => Number(order.customerId))
    );

    const paymentsByOrder = new Map();

    payments.forEach((payment) => {
      if (!payment.orderId) return;

      const orderId = Number(payment.orderId);

      paymentsByOrder.set(
        orderId,
        (paymentsByOrder.get(orderId) || 0) +
          Number(payment.amount || 0)
      );
    });

    const ordersWithPayments = new Set(
      payments
        .filter((payment) => payment.orderId)
        .map((payment) => Number(payment.orderId))
    );

    const totalUnpaid = orders
      .filter(
        (order) =>
          String(order.status || "").toLowerCase() !== "cancelled"
      )
      .reduce((sum, order) => {
        const orderId = Number(order.id);
        const total = Number(order.totalAmount || 0);

        const paid = ordersWithPayments.has(orderId)
          ? paymentsByOrder.get(orderId) || 0
          : Number(order.advance || 0);

        return sum + Math.max(0, total - paid);
      }, 0);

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

    const garmentMap = new Map();

    orderItems
      .filter((item) =>
        selectedOrderIds.has(Number(item.orderId))
      )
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
  }, [dashboardData, period]);

  const stats = dashboardData?.stats;
  const recentOrders = dashboardData?.recentOrders || [];
  const deliveries = dashboardData?.upcomingDeliveries || [];

  const statistics = [
    {
      label: "Total Customers",
      value: stats?.totalCustomers ?? 0,
      icon: Users,
      color: "purple",
      detail: "Registered customers",
    },
    {
      label: "Active Orders",
      value: stats?.activeOrders ?? 0,
      icon: ClipboardList,
      color: "blue",
      detail: "Currently in progress",
    },
    {
      label: "Ready Orders",
      value: stats?.readyOrders ?? 0,
      icon: PackageCheck,
      color: "green",
      detail: "Waiting for delivery",
    },
    {
      label: "Total Unpaid",
      value: stats ? formatCurrency(stats.totalUnpaid) : "Loading...",
      icon: Wallet,
      color: "orange",
      detail: "Remaining customer balance",
    },
  ];

  return (
    <>
      <div className="welcome-section">
        <div>
          <h2>Business Overview</h2>
          <p>
            Here is what's happening in your tailoring business.
          </p>
        </div>

        <div className="date-label">
          <CalendarDays size={17} />
          <span>
            {new Date().toLocaleDateString("en-GB", {
              day: "2-digit",
              month: "short",
              year: "numeric",
            })}
          </span>
        </div>
      </div>

      {/* Dashboard Statistics */}
      <section className="stats-grid">
        {statistics.map(
          ({ label, value, icon: Icon, color, detail }) => (
            <div className="stat-card" key={label}>
              <div className="stat-top">
                <div className={`stat-icon ${color}`}>
                  <Icon size={21} />
                </div>
                <MoreHorizontal size={20} className="muted-icon" />
              </div>

              <h3>
                {dashboardData
                  ? label === "Total Unpaid"
                    ? value
                    : Number(value).toLocaleString("en-PK")
                  : "—"}
              </h3>

              <strong>{label}</strong>
              <span className="stat-detail">{detail}</span>
            </div>
          )
        )}
      </section>

      {/* Quick Actions */}
      <section className="section-block">
        <div className="section-heading">
          <div>
            <h2>Quick Actions</h2>
            <p>Common tasks at your fingertips.</p>
          </div>
        </div>

        <div className="quick-actions">
          <button
            className="quick-action"
            onClick={() =>
              window.dispatchEvent(
                new CustomEvent("tailordesk:navigate", {
                  detail: {
                    page: "Customers",
                    intent: { action: "add-customer", key: Date.now() },
                  },
                })
              )
            }
          >
            <span className="quick-icon purple">
              <UserPlus size={21} />
            </span>
            <span>Add Customer</span>
            <ChevronRight size={17} />
          </button>

          <button
            className="quick-action"
            onClick={() =>
              window.dispatchEvent(
                new CustomEvent("tailordesk:navigate", {
                  detail: "Orders",
                })
              )
            }
          >
            <span className="quick-icon blue">
              <PlusCircle size={21} />
            </span>
            <span>New Order</span>
            <ChevronRight size={17} />
          </button>
        </div>
      </section>

      {/* Recent Orders and Upcoming Deliveries */}
      <div className="dashboard-columns">
        <section className="content-card orders-card">
          <div className="card-heading">
            <div>
              <h2>Recent Orders</h2>
              <p>Latest tailoring orders</p>
            </div>

            <button
              className="view-all"
              onClick={() =>
                window.dispatchEvent(
                  new CustomEvent("tailordesk:navigate", {
                    detail: "Orders",
                  })
                )
              }
            >
              View All <ChevronRight size={16} />
            </button>
          </div>

          <div className="orders-table-wrapper">
            <table className="orders-table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Garment</th>
                  <th>Delivery</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {!dashboardData ? (
                  <tr>
                    <td colSpan="5" className="empty-state">
                      Loading orders...
                    </td>
                  </tr>
                ) : recentOrders.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="empty-state">
                      No orders yet. Create your first order.
                    </td>
                  </tr>
                ) : (
                  recentOrders.map((order) => (
                    <tr key={order.id}>
                      <td className="order-id">#{order.id}</td>
                      <td className="customer-name">
                        {order.customerName ||
                          order.customer ||
                          "Customer"}
                      </td>
                      <td>{getGarmentNames(order.items)}</td>
                      <td>{formatDate(order.deliveryDate)}</td>
                      <td>
                        <span
                          className={`status-badge ${getStatusColor(
                            order.status
                          )}`}
                        >
                          {order.status || "Pending"}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="mobile-orders">
            {!dashboardData ? (
              <div className="mobile-order">Loading orders...</div>
            ) : recentOrders.length === 0 ? (
              <div className="mobile-order">No orders yet.</div>
            ) : (
              recentOrders.map((order) => (
                <div className="mobile-order" key={order.id}>
                  <div className="mobile-order-top">
                    <strong>
                      {order.customerName ||
                        order.customer ||
                        "Customer"}
                    </strong>

                    <span
                      className={`status-badge ${getStatusColor(
                        order.status
                      )}`}
                    >
                      {order.status || "Pending"}
                    </span>
                  </div>

                  <div className="mobile-order-bottom">
                    <span>
                      #{order.id} · {getGarmentNames(order.items)}
                    </span>
                    <span>{formatDate(order.deliveryDate)}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="content-card deliveries-card">
          <div className="card-heading">
            <div>
              <h2>Upcoming Deliveries</h2>
              <p>Orders to be delivered</p>
            </div>

            <CalendarDays size={19} className="muted-icon" />
          </div>

          <div className="delivery-list">
            {!dashboardData ? (
              <div className="delivery-item">Loading deliveries...</div>
            ) : deliveries.length === 0 ? (
              <div className="delivery-item">
                <div className="delivery-info">
                  <strong>No upcoming deliveries</strong>
                  <span>Your schedule is clear.</span>
                </div>
              </div>
            ) : (
              deliveries.map((delivery) => (
                <div className="delivery-item" key={delivery.id}>
                  <div className="delivery-date-icon">
                    <Clock size={19} />
                  </div>

                  <div className="delivery-info">
                    <strong>
                      {delivery.customerName ||
                        delivery.customer ||
                        "Customer"}
                    </strong>

                    <span>{getGarmentNames(delivery.items)}</span>
                  </div>

                  <span
                    className={`delivery-day ${
                      getDeliveryLabel(delivery.deliveryDate) === "Today"
                        ? "today"
                        : ""
                    }`}
                  >
                    {getDeliveryLabel(delivery.deliveryDate)}
                  </span>
                </div>
              ))
            )}
          </div>

          <button
            className="delivery-footer"
            onClick={() =>
              window.dispatchEvent(
                new CustomEvent("tailordesk:navigate", {
                  detail: "Orders",
                })
              )
            }
          >
            View delivery schedule <ChevronRight size={16} />
          </button>
        </section>
      </div>

      {/* Reports and Analytics */}
      <section className="reports-section">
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

        {!dashboardData ? (
          <div className="reports-panel">
            Loading reports...
          </div>
        ) : (
          <>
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
                      <div
                        className="report-status-item"
                        key={status.label}
                      >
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
          </>
        )}
      </section>

      <footer className="dashboard-footer">
        <span>Tailor Desk © {new Date().getFullYear()}</span>
        <span>Offline-first tailoring management</span>
      </footer>
    </>
  );
}

// Main App
function App() {
  const [activePage, setActivePage] = useState("Dashboard");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [navIntent, setNavIntent] = useState(null);

  function handleNavigation(label, intent = null) {
    setActivePage(label);
    setNavIntent(intent);
    setMobileMenuOpen(false);
  }

  // Dashboard quick-action navigation
  useEffect(() => {
    const handleDashboardNavigation = (event) => {
      const detail = event.detail;

      if (detail && typeof detail === "object") {
        handleNavigation(detail.page, detail.intent || null);
      } else {
        handleNavigation(detail);
      }
    };

    window.addEventListener(
      "tailordesk:navigate",
      handleDashboardNavigation
    );

    return () => {
      window.removeEventListener(
        "tailordesk:navigate",
        handleDashboardNavigation
      );
    };
  }, []);

  function renderActivePage() {
    switch (activePage) {
      case "Customers":
        return (
          <Customers
            initialAction={navIntent?.action || null}
            onIntentHandled={() => setNavIntent(null)}
          />
        );

      case "Measurements":
        return <Measurements />;

      case "Garments":
        return <Garments />;

      case "Orders":
        return <Orders />;

      case "Payments":
        return (
          <Payments
            initialAction={navIntent?.action || null}
            onIntentHandled={() => setNavIntent(null)}
          />
        );

      case "Settings":
        return <SettingsPage />;

      default:
        return <Dashboard />;
    }
  }

  const mobileMoreSelected = ![
    "Dashboard",
    "Customers",
    "Orders",
    "Payments",
  ].includes(activePage);

  const pageDescriptions = {
    Dashboard: "Welcome back! Here's your business overview.",
    Customers: "Manage your customer information and profiles.",
    Measurements: "Manage customer measurements and profiles.",
    Garments: "Manage your garment types and categories.",
    Orders: "Manage tailoring orders and deliveries.",
    Payments: "Track customer payments and transactions.",
    Settings: "Manage your shop and application preferences.",
  };

  return (
    <div className="app-shell">
      {/* Desktop Sidebar */}
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">
            <Scissors size={23} />
          </div>

          <div>
            <h2>Tailor Desk</h2>
            <span>MANAGEMENT SYSTEM</span>
          </div>
        </div>

        <div className="sidebar-label">MAIN MENU</div>

        <nav className="sidebar-nav">
          {navigation.map(({ label, icon: Icon }) => (
            <button
              key={label}
              className={`nav-item ${
                activePage === label ? "active" : ""
              }`}
              onClick={() => handleNavigation(label)}
            >
              <Icon size={19} />
              <span>{label}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <button
            className={`nav-item ${
              activePage === "Settings" ? "active" : ""
            }`}
            onClick={() => handleNavigation("Settings")}
          >
            <SettingsIcon size={19} />
            <span>Settings</span>
          </button>

          <div className="offline-card">
            <div className="offline-icon">
              <WifiOff size={17} />
            </div>

            <div>
              <strong>Offline Ready</strong>
              <span>Your data is stored locally</span>
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          className="mobile-overlay"
          onClick={() => setMobileMenuOpen(false)}
        >
          <aside
            className="mobile-drawer"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="drawer-header">
              <div className="brand">
                <div className="brand-icon">
                  <Scissors size={22} />
                </div>

                <div>
                  <h2>Tailor Desk</h2>
                  <span>MANAGEMENT SYSTEM</span>
                </div>
              </div>

              <button
                className="icon-button"
                onClick={() => setMobileMenuOpen(false)}
              >
                <X size={21} />
              </button>
            </div>

            <div className="sidebar-label">MAIN MENU</div>

            {navigation.map(({ label, icon: Icon }) => (
              <button
                key={label}
                className={`nav-item ${
                  activePage === label ? "active" : ""
                }`}
                onClick={() => handleNavigation(label)}
              >
                <Icon size={19} />
                <span>{label}</span>
              </button>
            ))}

            <button
              className={`nav-item ${
                activePage === "Settings" ? "active" : ""
              }`}
              onClick={() => handleNavigation("Settings")}
            >
              <SettingsIcon size={19} />
              <span>Settings</span>
            </button>

            <div className="offline-card">
              <WifiOff size={18} />
              <div>
                <strong>Offline Ready</strong>
                <span>Your data is stored locally</span>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <main className="main-content">
        <header className="topbar">
          <div className="header-left">
            <button
              className="icon-button mobile-menu-button"
              onClick={() => setMobileMenuOpen(true)}
            >
              <Menu size={23} />
            </button>

            <div>
              <h1>{activePage}</h1>
              <p>{pageDescriptions[activePage] || pageDescriptions.Dashboard}</p>
            </div>
          </div>

          <div className="header-actions">
            <div className="offline-status">
              <span className="online-dot"></span>
              Offline Ready
            </div>

            <button className="icon-button search-button">
              <Search size={20} />
            </button>

            <button className="icon-button notification-button">
              <Bell size={20} />
              <span className="notification-dot"></span>
            </button>

            <div className="profile-avatar">TD</div>
          </div>
        </header>

        <div className="dashboard-content">
          {renderActivePage()}
        </div>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="mobile-bottom-nav">
        {[
          { label: "Home", icon: LayoutDashboard, page: "Dashboard" },
          { label: "Customers", icon: Users, page: "Customers" },
          { label: "Orders", icon: ClipboardList, page: "Orders" },
          { label: "Payments", icon: Wallet, page: "Payments" },
          { label: "More", icon: MoreHorizontal, page: "More" },
        ].map(({ label, icon: Icon, page }) => (
          <button
            key={label}
            className={`bottom-nav-item ${
              activePage === page ||
              (page === "More" && mobileMoreSelected)
                ? "selected"
                : ""
            }`}
            onClick={() => {
              if (page === "More") {
                setMobileMenuOpen(true);
              } else {
                handleNavigation(page);
              }
            }}
          >
            <Icon size={21} />
            <span>{label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}

export default App;
