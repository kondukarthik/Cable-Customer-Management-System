
// ============================================================
// FILE: src/App.jsx
// PURPOSE: Main application layout and navigation
// ============================================================

import { useState } from "react";

import { motion, AnimatePresence } from "motion/react";

import {
    LayoutDashboard,
    Users,
    Sun,
    Moon,
    Radio,
    Menu,
    X,
    Receipt
} from "lucide-react";

import "./App.css";

import Dashboard from "./pages/Dashboard";
import Customers from "./pages/Customers";
import Transactions from "./pages/Transactions";


// ============================================================
// SECTION 1: MAIN APPLICATION
// ============================================================

function App() {

    // Track the currently selected page.
    const [activePage, setActivePage] = useState("Dashboard");

    // Track the selected appearance theme.
    const [darkMode, setDarkMode] = useState(false);

    // Control the mobile sidebar.
    const [sidebarOpen, setSidebarOpen] = useState(false);


    // --------------------------------------------------------
    // NAVIGATION MENU
    // --------------------------------------------------------

    const navigationItems = [
        {
            name: "Dashboard",
            icon: LayoutDashboard
        },
        {
            name: "Customers",
            icon: Users
        },
        {
            name: "Transactions",
            icon: Receipt
        }
    ];


    // --------------------------------------------------------
    // PAGE NAVIGATION HANDLER
    // --------------------------------------------------------

    function handleNavigation(pageName) {

        setActivePage(pageName);

        // Close the sidebar after selecting a page on mobile.
        setSidebarOpen(false);

    }


    // --------------------------------------------------------
    // RENDER APPLICATION
    // --------------------------------------------------------

    return (

        <div className={`app-container ${darkMode ? "dark-theme" : "light-theme"}`}>

            {/* ================================================
                SIDEBAR
            ================================================= */}

            <AnimatePresence>

                {sidebarOpen && (

                    <motion.div
                        className="mobile-overlay"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={() => setSidebarOpen(false)}
                    />

                )}

            </AnimatePresence>


            <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>

                {/* BRAND LOGO */}

                <div className="brand-section">

                    <div className="brand-logo">
                        <Radio size={23} />
                    </div>

                    <div className="brand-details">
                        <h2>CableFlow</h2>
                        <span>Customer Management</span>
                    </div>

                    <button
                        className="mobile-close"
                        onClick={() => setSidebarOpen(false)}
                        aria-label="Close navigation"
                    >
                        <X size={20} />
                    </button>

                </div>


                {/* NAVIGATION */}

                <div className="navigation-section">

                    <p className="navigation-label">
                        WORKSPACE
                    </p>

                    {navigationItems.map((item) => {

                        const Icon = item.icon;

                        return (

                            <button
                                key={item.name}
                                className={`navigation-item ${
                                    activePage === item.name
                                        ? "navigation-active"
                                        : ""
                                }`}
                                onClick={() => handleNavigation(item.name)}
                            >

                                <Icon size={19} strokeWidth={2} />

                                <span>{item.name}</span>

                                {activePage === item.name && (
                                    <motion.div
                                        className="active-indicator"
                                        layoutId="active-indicator"
                                    />
                                )}

                            </button>

                        );

                    })}

                </div>


                {/* SIDEBAR FOOTER */}

                <div className="sidebar-footer">

                    <div className="system-status">
                        <span className="status-dot"></span>

                        <div>
                            <p>System Status</p>
                            <span>Management workspace</span>
                        </div>

                    </div>

                    <p className="sidebar-version">
                        CableFlow · Version 1.0
                    </p>

                </div>

            </aside>


            {/* ================================================
                MAIN CONTENT
            ================================================= */}

            <main className="main-content">

                {/* TOP HEADER */}

                <header className="top-header">

                    <div className="header-left">

                        <button
                            className="mobile-menu"
                            onClick={() => setSidebarOpen(true)}
                            aria-label="Open navigation"
                        >
                            <Menu size={22} />
                        </button>

                        <div>
                            <p className="header-breadcrumb">
                                Workspace / {activePage}
                            </p>

                            <h1>{activePage}</h1>
                        </div>

                    </div>


                    {/* THEME SWITCH */}

                    <div className="header-actions">

                        <button
                            className="theme-toggle"
                            onClick={() => setDarkMode(!darkMode)}
                            aria-label="Toggle appearance theme"
                            title="Toggle light and dark mode"
                        >

                            {darkMode ? (
                                <Sun size={19} />
                            ) : (
                                <Moon size={19} />
                            )}

                        </button>

                        <div className="profile-avatar">
                            CF
                        </div>

                    </div>

                </header>


                {/* PAGE CONTENT */}

                <section className="page-content">

                    <AnimatePresence mode="wait">

                        <motion.div
                            key={activePage}
                            initial={{ opacity: 0, y: 12 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -8 }}
                            transition={{ duration: 0.22 }}
                            className="page-transition"
                        >

                           {activePage === "Dashboard" ? (
                                <Dashboard />
                            ) : activePage === "Customers" ? (
                                <Customers />
                            ) : (
                                <Transactions />
                            )}

                        </motion.div>

                    </AnimatePresence>

                </section>

            </main>

        </div>

    );

}

export default App;
