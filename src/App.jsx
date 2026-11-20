
import { useState } from "react";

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

const statistics = [
  {
    label: "Total Customers",
    value: "125",
    icon: Users,
    color: "purple",
    detail: "Registered customers",
  },
  {
    label: "Active Orders",
    value: "18",
    icon: ClipboardList,
    color: "blue",
    detail: "Currently in progress",
  },
  {
    label: "Ready Orders",
    value: "06",
    icon: PackageCheck,
    color: "green",
    detail: "Waiting for delivery",
  },
  {
    label: "Total Unpaid",
    value: "25,000",
    icon: Wallet,
    color: "orange",
    detail: "Remaining balance · Rs.",
  },
];

const orders = [
  {
    id: "#1001",
    customer: "Ahmad Khan",
    garment: "Shalwar Kameez",
    date: "22 Nov 2026",
    status: "In Progress",
    statusColor: "blue",
  },
  {
    id: "#1002",
    customer: "Bilal Ahmad",
    garment: "Waistcoat",
    date: "23 Nov 2026",
    status: "Ready",
    statusColor: "green",
  },
  {
    id: "#1003",
    customer: "Usman Ali",
    garment: "Formal Suit",
    date: "24 Nov 2026",
    status: "Pending",
    statusColor: "orange",
  },
  {
    id: "#1004",
    customer: "Hamza Khan",
    garment: "Kurta",
    date: "25 Nov 2026",
    status: "In Progress",
    statusColor: "blue",
  },
];

const deliveries = [
  { name: "Ahmad Khan", garment: "2 Shalwar Kameez", date: "Today" },
  { name: "Bilal Ahmad", garment: "1 Waistcoat", date: "Tomorrow" },
  { name: "Usman Ali", garment: "1 Formal Suit", date: "24 Nov" },
];

function App() {
  const [activePage, setActivePage] = useState("Dashboard");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  function handleNavigation(label) {
    setActivePage(label);
    setMobileMenuOpen(false);
  }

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
                <span>November 21, 2026</span>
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

                    <h3>{value}</h3>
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
                  onClick={() => handleNavigation("Customers")}
                >
                  <span className="quick-icon purple">
                    <UserPlus size={21} />
                  </span>
                  <span>Add Customer</span>
                  <ChevronRight size={17} />
                </button>

                <button
                  className="quick-action"
                  onClick={() => handleNavigation("Orders")}
                >
                  <span className="quick-icon blue">
                    <PlusCircle size={21} />
                  </span>
                  <span>New Order</span>
                  <ChevronRight size={17} />
                </button>

                <button
                  className="quick-action"
                  onClick={() => handleNavigation("Measurements")}
                >
                  <span className="quick-icon green">
                    <Ruler size={21} />
                  </span>
                  <span>Measurements</span>
                  <ChevronRight size={17} />
                </button>

                <button
                  className="quick-action"
                  onClick={() => handleNavigation("Payments")}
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
                    onClick={() => handleNavigation("Orders")}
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
                      {orders.map((order) => (
                        <tr key={order.id}>
                          <td className="order-id">{order.id}</td>
                          <td className="customer-name">
                            {order.customer}
                          </td>
                          <td>{order.garment}</td>
                          <td>{order.date}</td>
                          <td>
                            <span
                              className={`status-badge ${order.statusColor}`}
                            >
                              {order.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="mobile-orders">
                  {orders.map((order) => (
                    <div className="mobile-order" key={order.id}>
                      <div className="mobile-order-top">
                        <strong>{order.customer}</strong>
                        <span
                          className={`status-badge ${order.statusColor}`}
                        >
                          {order.status}
                        </span>
                      </div>

                      <div className="mobile-order-bottom">
                        <span>
                          {order.id} · {order.garment}
                        </span>
                        <span>{order.date}</span>
                      </div>
                    </div>
                  ))}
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
                  {deliveries.map((delivery, index) => (
                    <div className="delivery-item" key={delivery.name}>
                      <div className="delivery-date-icon">
                        <Clock size={19} />
                      </div>

                      <div className="delivery-info">
                        <strong>{delivery.name}</strong>
                        <span>{delivery.garment}</span>
                      </div>

                      <span
                        className={`delivery-day ${
                          index === 0 ? "today" : ""
                        }`}
                      >
                        {delivery.date}
                      </span>
                    </div>
                  ))}
                </div>

                <button
                  className="delivery-footer"
                  onClick={() => handleNavigation("Orders")}
                >
                  View delivery schedule <ChevronRight size={16} />
                </button>
              </section>
            </div>

            <footer className="dashboard-footer">
              <span>Tailor Desk © 2026</span>
              <span>Offline-first tailoring management</span>
            </footer>
          </>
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
