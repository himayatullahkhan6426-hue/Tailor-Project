
import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";

import db from "./database/localDb";

import Customers from "./pages/Customers";
import Measurements from "./pages/Measurements";
import Garments from "./pages/Garments";
import Orders from "./pages/Orders";
import Payments from "./pages/Payments";
import Reports from "./pages/Reports";
import SettingsPage from "./pages/Settings";

import {
  Scissors,
  LayoutDashboard,
  Users,
  Ruler,
  Shirt,
  ClipboardList,
  Wallet,
  ChartNoAxesColumn,
  Settings as SettingsIcon,
  Search,
  Bell,
  Menu,
  X,
  UserPlus,
  PlusCircle,
  Receipt,
  PackageCheck,
  CalendarDays,
  MoreHorizontal,
  WifiOff,
  Clock,
  ChevronRight,
} from "lucide-react";

const navigation = [
  { label: "Dashboard", icon: LayoutDashboard },
  { label: "Customers", icon: Users },
  { label: "Measurements", icon: Ruler },
  { label: "Garments", icon: Shirt },
  { label: "Orders", icon: ClipboardList },
  { label: "Payments", icon: Wallet },
  { label: "Reports", icon: ChartNoAxesColumn },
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

  if (normalized === "pending") {
    return "orange";
  }

  if (normalized === "cancelled") {
    return "orange";
  }

  return "blue";
};

const getGarmentNames = (items = []) => {
  if (!items.length) return "No garment details";

  const names = items.map((item) => {
    const name = item.garmentName || "Garment";
    const quantity = Number(item.quantity) || 1;

    return `${quantity} ${name}`;
  });

  return names.join(", ");
};

function Dashboard() {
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

    const totalUnpaid = orders
      .filter(
        (order) =>
          String(order.status || "").toLowerCase() !== "cancelled"
      )
      .reduce((total, order) => {
        const orderPayments = payments.filter(
          (payment) =>
            Number(payment.orderId) === Number(order.id)
        );

        const paid =
          orderPayments.length > 0
            ? orderPayments.reduce(
                (sum, payment) =>
                  sum + (Number(payment.amount) || 0),
                0
              )
            : Number(order.advance) || 0;

        const unpaid =
          Number.isFinite(Number(order.unpaidAmount))
            ? Number(order.unpaidAmount)
            : Math.max(
                0,
                (Number(order.totalAmount) || 0) - paid
              );

        return total + Math.max(0, unpaid);
      }, 0);

    const totalCollected = payments.reduce(
      (total, payment) =>
        total + (Number(payment.amount) || 0),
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
          (item) =>
            Number(item.orderId) === Number(order.id)
        ),
      }));

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const upcomingDeliveries = orders
      .filter((order) => {
        const status = String(
          order.status || ""
        ).toLowerCase();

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
          new Date(a.deliveryDate) -
          new Date(b.deliveryDate)
      )
      .slice(0, 5)
      .map((order) => ({
        ...order,
        items: orderItems.filter(
          (item) =>
            Number(item.orderId) === Number(order.id)
        ),
      }));

    return {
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

  const stats = dashboardData?.stats;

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

  const recentOrders = dashboardData?.recentOrders || [];
  const deliveries = dashboardData?.upcomingDeliveries || [];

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

      {/* Statistics */}
      <section className="stats-grid">
        {statistics.map(
          ({ label, value, icon: Icon, color, detail }) => (
            <div className="stat-card" key={label}>
              <div className="stat-top">
                <div className={`stat-icon ${color}`}>
                  <Icon size={21} />
                </div>
                <MoreHorizontal
                  size={20}
                  className="muted-icon"
                />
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
            onClick={() => window.dispatchEvent(
              new CustomEvent("tailordesk:navigate", {
                detail: "Customers",
              })
            )}
          >
            <span className="quick-icon purple">
              <UserPlus size={21} />
            </span>
            <span>Add Customer</span>
            <ChevronRight size={17} />
          </button>

          <button
            className="quick-action"
            onClick={() => window.dispatchEvent(
              new CustomEvent("tailordesk:navigate", {
                detail: "Orders",
              })
            )}
          >
            <span className="quick-icon blue">
              <PlusCircle size={21} />
            </span>
            <span>New Order</span>
            <ChevronRight size={17} />
          </button>

          <button
            className="quick-action"
            onClick={() => window.dispatchEvent(
              new CustomEvent("tailordesk:navigate", {
                detail: "Measurements",
              })
            )}
          >
            <span className="quick-icon green">
              <Ruler size={21} />
            </span>
            <span>Measurements</span>
            <ChevronRight size={17} />
          </button>

          <button
            className="quick-action"
            onClick={() => window.dispatchEvent(
              new CustomEvent("tailordesk:navigate", {
                detail: "Payments",
              })
            )}
          >
            <span className="quick-icon orange">
              <Receipt size={21} />
            </span>
            <span>Record Payment</span>
            <ChevronRight size={17} />
          </button>
        </div>
      </section>

      {/* Orders and Deliveries */}
      <div className="dashboard-columns">
        <section className="content-card orders-card">
          <div className="card-heading">
            <div>
              <h2>Recent Orders</h2>
              <p>Latest tailoring orders</p>
            </div>

            <button
              className="view-all"
              onClick={() => window.dispatchEvent(
                new CustomEvent("tailordesk:navigate", {
                  detail: "Orders",
                })
              )}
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
                {dashboardData && recentOrders.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="empty-state">
                      No orders yet. Create your first order.
                    </td>
                  </tr>
                ) : !dashboardData ? (
                  <tr>
                    <td colSpan="5" className="empty-state">
                      Loading orders...
                    </td>
                  </tr>
                ) : (
                  recentOrders.map((order) => (
                    <tr key={order.id}>
                      <td className="order-id">
                        #{order.id}
                      </td>
                      <td className="customer-name">
                        {order.customerName || order.customer || "Customer"}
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
              <div className="mobile-order">
                Loading orders...
              </div>
            ) : recentOrders.length === 0 ? (
              <div className="mobile-order">
                No orders yet.
              </div>
            ) : (
              recentOrders.map((order) => (
                <div className="mobile-order" key={order.id}>
                  <div className="mobile-order-top">
                    <strong>
                      {order.customerName || order.customer || "Customer"}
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
              <div className="delivery-item">
                Loading deliveries...
              </div>
            ) : deliveries.length === 0 ? (
              <div className="delivery-item">
                <div className="delivery-info">
                  <strong>No upcoming deliveries</strong>
                  <span>Your schedule is clear.</span>
                </div>
              </div>
            ) : (
              deliveries.map((delivery) => (
                <div
                  className="delivery-item"
                  key={delivery.id}
                >
                  <div className="delivery-date-icon">
                    <Clock size={19} />
                  </div>

                  <div className="delivery-info">
                    <strong>
                      {delivery.customerName ||
                        delivery.customer ||
                        "Customer"}
                    </strong>

                    <span>
                      {getGarmentNames(delivery.items)}
                    </span>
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
            onClick={() => window.dispatchEvent(
              new CustomEvent("tailordesk:navigate", {
                detail: "Orders",
              })
            )}
          >
            View delivery schedule <ChevronRight size={16} />
          </button>
        </section>
      </div>

      <footer className="dashboard-footer">
        <span>Tailor Desk © {new Date().getFullYear()}</span>
        <span>Offline-first tailoring management</span>
      </footer>
    </>
  );
}

function App() {
  const [activePage, setActivePage] = useState("Dashboard");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  function handleNavigation(label) {
    setActivePage(label);
    setMobileMenuOpen(false);
  }

  // Allow dashboard quick actions to navigate to other pages
  useState(() => {
    const handleDashboardNavigation = (event) => {
      handleNavigation(event.detail);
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
  });

  function renderActivePage() {
    switch (activePage) {
      case "Customers":
        return <Customers />;

      case "Measurements":
        return <Measurements />;

      case "Garments":
        return <Garments />;

      case "Orders":
        return <Orders />;

      case "Payments":
        return <Payments />;

      case "Reports":
        return <Reports />;

      case "Settings":
        return <SettingsPage />;

      default:
        return (
          <Dashboard />
        );
    }
  }

  const mobileMoreSelected =
    activePage !== "Dashboard" &&
    !["Customers", "Orders", "Payments"].includes(activePage);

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
            onClick={(e) => e.stopPropagation()}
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
              <p>
                {activePage === "Dashboard"
                  ? "Welcome back! Here's your business overview."
                  : activePage === "Customers"
                  ? "Manage your customer information and profiles."
                  : activePage === "Measurements"
                  ? "Manage customer measurements and profiles."
                  : activePage === "Garments"
                  ? "Manage your garment types and categories."
                  : activePage === "Orders"
                  ? "Manage tailoring orders and deliveries."
                  : activePage === "Payments"
                  ? "Track customer payments and transactions."
                  : activePage === "Reports"
                  ? "View your tailoring business performance."
                  : "Manage your shop and application preferences."}
              </p>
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
