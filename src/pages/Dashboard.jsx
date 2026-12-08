
 // ============================================================
 // FILE: src/pages/Dashboard.jsx
 // PURPOSE: Display live customer and financial statistics
 // ============================================================

import { useEffect, useState } from "react";

import { motion } from "motion/react";

import {
    Users,
    Activity,
    Wallet,
    CalendarDays,
    CalendarRange,
    RefreshCw,
    AlertCircle
} from "lucide-react";

import { getDashboardSummary } from "../services/api";


// ============================================================
// SECTION 1: DASHBOARD COMPONENT
// ============================================================

function Dashboard() {

    // Store dashboard statistics received from FastAPI.
    const [summary, setSummary] = useState(null);

    // Track loading state.
    const [loading, setLoading] = useState(true);

    // Store any API error.
    const [error, setError] = useState("");


    // ========================================================
    // SECTION 2: FETCH DASHBOARD DATA
    // ========================================================

    async function fetchDashboardData() {

        try {

            setLoading(true);
            setError("");

            // Request dashboard statistics from FastAPI.
            const data = await getDashboardSummary();

            // Update React state with the response.
            setSummary(data);

        } catch (err) {

            setError(err.message);

        } finally {

            setLoading(false);

        }

    }


    // ========================================================
    // SECTION 3: LOAD DATA WHEN COMPONENT MOUNTS
    // ========================================================

    useEffect(() => {

        fetchDashboardData();

    }, []);


    // ========================================================
    // SECTION 4: FORMAT CURRENCY
    // ========================================================

    function formatCurrency(amount) {

        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 2
        }).format(amount || 0);

    }


    // ========================================================
    // SECTION 5: DASHBOARD CARD CONFIGURATION
    // PURPOSE: Prepare the five dashboard summary cards.
    // ========================================================

    const dashboardCards = summary ? [

        // Card 1: Total registered customers.
        {
            title: "Total Customers",
            value: summary.total_customers,
            icon: Users,
            description: "Registered customers",
            color: "orange"
        },

        // Card 2: Customers with currently active connections.
        {
            title: "Active Connections",
            value: summary.active_connections,
            icon: Activity,
            description: "Currently active plans",
            color: "green"
        },

        // Card 3: Outstanding balance from customer billing records.
        {
            title: "Pending Payments",
            value: formatCurrency(summary.pending_payments),
            icon: Wallet,
            description: "Outstanding customer balance",
            color: "blue"
        },

        // Card 4: Total receipts collected today.
        {
            title: "Received Today",
            value: formatCurrency(summary.daily_collection),
            icon: CalendarDays,
            description: "Payments collected today",
            color: "green"
        },

        // Card 5: Total receipts collected during the current month.
        {
            title: "Received This Month",
            value: formatCurrency(summary.monthly_collection),
            icon: CalendarRange,
            description: "Payments collected this month",
            color: "orange"
        }

    ] : [];


    // ========================================================
    // SECTION 6: RENDER DASHBOARD
    // ========================================================

    return (

        <div className="dashboard-container">

            {/* =================================================
                DASHBOARD INTRODUCTION
            ================================================= */}

            <div className="dashboard-heading">

                <div>

                    <h2>Business Overview</h2>

                    <p>
                        Here's what's happening with your cable
                        management business.
                    </p>

                </div>

                {/* Refresh dashboard statistics button. */}

                <button
                    className="refresh-button"
                    onClick={fetchDashboardData}
                    disabled={loading}
                >

                    <RefreshCw
                        size={16}
                        className={loading ? "refresh-spinning" : ""}
                    />

                    Refresh

                </button>

            </div>


            {/* =================================================
                ERROR MESSAGE
                Displayed when the dashboard API request fails.
            ================================================= */}

            {error && (

                <div className="dashboard-error">

                    <AlertCircle size={18} />

                    <span>{error}</span>

                    <button onClick={fetchDashboardData}>
                        Retry
                    </button>

                </div>

            )}


            {/* =================================================
                SUMMARY CARDS
                Display five cards with live backend statistics.
            ================================================= */}

            <div className="summary-grid">

                {/* Show five skeleton cards during initial loading. */}

                {loading && !summary ? (

                    [1, 2, 3, 4, 5].map((item) => (

                        <div
                            key={item}
                            className="summary-card skeleton-card"
                        >

                            <div className="skeleton-line"></div>

                            <div className="skeleton-number"></div>

                            <div className="skeleton-line small"></div>

                        </div>

                    ))

                ) : (

                    // Render dashboard cards after receiving API data.

                    dashboardCards.map((card, index) => {

                        const Icon = card.icon;

                        return (

                            <motion.div
                                key={card.title}
                                className="summary-card"

                                // Entry animation.
                                initial={{ opacity: 0, y: 20 }}

                                animate={{ opacity: 1, y: 0 }}

                                transition={{
                                    duration: 0.4,
                                    delay: index * 0.1
                                }}

                                // Hover animation.
                                whileHover={{ y: -5 }}
                            >

                                <div className="summary-card-top">

                                    <div>

                                        <p className="summary-title">
                                            {card.title}
                                        </p>

                                        <h3 className="summary-value">
                                            {card.value}
                                        </h3>

                                    </div>

                                    {/* Display the card's corresponding icon. */}

                                    <div
                                        className={`summary-icon ${card.color}`}
                                    >

                                        <Icon size={23} />

                                    </div>

                                </div>

                                <p className="summary-description">
                                    {card.description}
                                </p>

                            </motion.div>

                        );

                    })

                )}

            </div>
            
        </div>

    );

}


// ============================================================
// SECTION 7: EXPORT DASHBOARD COMPONENT
// ============================================================

export default Dashboard;
