
 // ============================================================
 // FILE: src/pages/Customers.jsx
 // PURPOSE: Display and manage the customer list
 // ============================================================

import { useEffect, useMemo, useState } from "react";

import { motion } from "motion/react";

import {
    Search,
    RefreshCw,
    Users,
    Volume2,
    AlertCircle,
    Radio,
    Plus,
    X,
    Pencil,
    Trash2
} from "lucide-react";

import useCustomers from "../hooks/useCustomers";

import {
    createCustomer,
    getPlans,
    updateCustomer,
    deleteCustomer
} from "../services/api";

// ============================================================
// SECTION 1: CUSTOMERS COMPONENT
// ============================================================

function Customers() {

    // Retrieve customer data from the custom hook.
    const {
        customers,
        loading,
        error,
        refreshCustomers
    } = useCustomers();


    // Store search text.
    const [searchText, setSearchText] = useState("");

    // Store the selected plan-status filter.
    const [statusFilter, setStatusFilter] = useState("All");


    // ========================================================
    // ADD CUSTOMER FORM STATE
    // ========================================================

    // Controls whether the Add Customer modal is visible.
    const [showAddForm, setShowAddForm] = useState(false);

    // Stores available cable plans from MongoDB.
    const [plans, setPlans] = useState([]);

    // Stores form input values.
    const [formData, setFormData] = useState({
        name: "",
        phone: "",
        stb_number: "",
        plan: "",
        tenure: "1 Month",
        start_date: new Date().toLocaleDateString("en-CA"),
        amount_paid: "0"
    });

    // Tracks form submission.
    const [submitting, setSubmitting] = useState(false);

    // Stores form validation or API errors.
    const [formError, setFormError] = useState("");

    // Displays successful customer creation.
    const [successMessage, setSuccessMessage] = useState("");

    // ------------------------------------
    // EDIT CUSTOMER FORM STATE
    // ------------------------------------

    // Controls whether the Edit Customer popup is visible
    const [showEditForm, setShowEditForm] = useState(false);

    // Stores the ID of the customer being edited
    const [editingCustomerId, setEditingCustomerId] = useState(null);

    // ------------------------------------
    // DELETE CUSTOMER STATE
    // ------------------------------------

    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    const [deletingCustomer, setDeletingCustomer] = useState(null);
    const [deleting, setDeleting] = useState(false);

    // ------------------------------------
    // FETCH AVAILABLE PLANS FROM BACKEND
    // ------------------------------------

    useEffect(() => {
        async function fetchPlans() {
            try {
                const response = await getPlans();
                setPlans(response.plans || []);
            } catch (err) {
                setFormError(err.message);
            }
        }

        fetchPlans();
    }, []);

    // ------------------------------------
    // HANDLE ADD CUSTOMER FORM INPUTS
    // ------------------------------------

    function handleFormChange(event) {
        const { name, value } = event.target;

        setFormData((previousData) => ({
            ...previousData,
            [name]: value
        }));
    }

    // ------------------------------------
    // LOAD CUSTOMER DETAILS FOR EDITING
    // ------------------------------------

    function handleEditClick(customer) {

        // Store the ID of the selected customer
        setEditingCustomerId(customer.customer_id);

        // Clear previous messages
        setFormError("");
        setSuccessMessage("");

        // Load existing customer details into the form
        setFormData({
            name: customer.name || "",
            phone: customer.phone || "",
            stb_number: customer.stb_number || "",
            plan: customer.plan || "",
            tenure: customer.tenure || "1 Month",

            // Convert date into YYYY-MM-DD format for date input
            start_date: customer.start_date
                ? customer.start_date.slice(0, 10)
                : new Date().toISOString().split("T")[0],

            amount_paid: String(
                customer.billing?.amount_paid ?? 0
            )
        });

        // Open the Edit Customer popup
        setShowEditForm(true);
    }
    // ------------------------------------
    // SUBMIT NEW CUSTOMER
    // ------------------------------------

    async function handleAddCustomer(event) {
        // Prevent the browser from refreshing the page
        event.preventDefault();

        // Clear previous messages
        setFormError("");
        setSuccessMessage("");

        // Validate phone number
        if (!/^\d{10}$/.test(formData.phone)) {
            setFormError("Please enter a valid 10-digit phone number.");
            return;
        }

        // Ensure a plan has been selected
        if (!formData.plan) {
            setFormError("Please select a customer plan.");
            return;
        }

        try {
            setSubmitting(true);

            // Convert amount_paid from string to number
            const customerData = {
                ...formData,
                amount_paid: Number(formData.amount_paid)
            };

            // Send customer details to FastAPI
            await createCustomer(customerData);

            // Refresh the customer table
            await refreshCustomers();

            // Close the form after successful creation
            setShowAddForm(false);

            // Display success message
            setSuccessMessage("Customer added successfully!");

            // Reset the form for the next customer
            setFormData({
                name: "",
                phone: "",
                stb_number: "",
                plan: "",
                tenure: "1 Month",
                start_date: new Date().toISOString().split("T")[0],
                amount_paid: "0"
            });

        } catch (err) {
            // Display backend validation or database errors
            setFormError(err.message);

        } finally {
            // Allow another submission
            setSubmitting(false);
        }
    }

    // ------------------------------------
    // UPDATE EXISTING CUSTOMER
    // ------------------------------------

    async function handleUpdateCustomer(event) {

        // Prevent browser page refresh
        event.preventDefault();

        setFormError("");
        setSuccessMessage("");

        // Validate phone number
        if (!/^\d{10}$/.test(formData.phone)) {
            setFormError("Please enter a valid 10-digit phone number.");
            return;
        }

        if (!formData.plan) {
            setFormError("Please select a customer plan.");
            return;
        }

        try {
            setSubmitting(true);

            // Convert amount_paid into a number
            const customerData = {
                ...formData,
                amount_paid: Number(formData.amount_paid)
            };

            // Send updated details to FastAPI
            await updateCustomer(
                editingCustomerId,
                customerData
            );

            // Refresh customer table
            await refreshCustomers();

            // Close Edit Customer popup
            setShowEditForm(false);

            // Clear selected customer ID
            setEditingCustomerId(null);

            // Display success notification
            setSuccessMessage("Customer updated successfully!");

        } catch (err) {

            // Display backend or validation errors
            setFormError(err.message);

        } finally {
            setSubmitting(false);
        }
    }

    // ------------------------------------
    // OPEN DELETE CONFIRMATION
    // ------------------------------------

    function handleDeleteClick(customer) {
        // Store the selected customer
        setDeletingCustomer(customer);

        // Clear previous messages
        setFormError("");
        setSuccessMessage("");

        // Open confirmation popup
        setShowDeleteConfirm(true);
    }


    // ------------------------------------
    // DELETE CUSTOMER FROM DATABASE
    // ------------------------------------

    async function handleConfirmDelete() {
        if (!deletingCustomer) return;

        try {
            setDeleting(true);
            setFormError("");

            // Delete customer using their unique ID
            await deleteCustomer(deletingCustomer.customer_id);

            // Refresh customer table
            await refreshCustomers();

            // Close confirmation popup
            setShowDeleteConfirm(false);

            // Clear selected customer
            setDeletingCustomer(null);

            // Display success notification
            setSuccessMessage("Customer deleted successfully!");

        } catch (err) {
            setFormError(err.message);

        } finally {
            setDeleting(false);
        }
    }

    // ========================================================
    // SECTION 2: FORMAT CURRENCY
    // ========================================================

    function formatCurrency(amount) {

        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 2
        }).format(amount || 0);

    }


    // ========================================================
    // SECTION 3: FILTER CUSTOMERS
    // ========================================================

    const filteredCustomers = useMemo(() => {

        return customers.filter((customer) => {

            // Search by name, ID, phone or STB number.
            const searchValue = searchText.toLowerCase();

            const matchesSearch = [

                customer.customer_id,
                customer.name,
                customer.phone,
                customer.stb_number

            ].some((value) =>
                String(value || "")
                    .toLowerCase()
                    .includes(searchValue)
            );


            // Filter by plan status.
            const matchesStatus =
                statusFilter === "All" ||
                customer.plan_status === statusFilter;


            return matchesSearch && matchesStatus;

        });

    }, [customers, searchText, statusFilter]);


    // ========================================================
    // SECTION 4: VOICE PLAYBACK
    // ========================================================

    function speakCustomer(customer) {

        // Check browser support.
        if (!("speechSynthesis" in window)) {

            alert("Voice playback is not supported in this browser.");

            return;

        }

        // Stop any previously playing voice.
        window.speechSynthesis.cancel();

        const billing = customer.billing || {};

        // Prepare a short, simple spoken message.
        const message = [
            customer.name,
            "Customer ID",
            customer.customer_id,
            "Plan",
            customer.plan,
            "Recharge status",
            customer.plan_status,
            "Payment",
            billing.payment_status || "Pending",
            "Balance due",
            billing.balance_due || 0,
            "rupees"
        ].join(", ");

        const speech = new SpeechSynthesisUtterance(message);

        speech.lang = "en-IN";
        speech.rate = 0.9;
        speech.pitch = 1;

        window.speechSynthesis.speak(speech);

    }


    // ========================================================
    // SECTION 5: STATUS STYLING
    // ========================================================

    function getStatusClass(value) {

        const status = String(value || "").toLowerCase();

        if (status === "active" || status === "paid") {
            return "status-success";
        }

        if (status === "upcoming" || status === "partial") {
            return "status-warning";
        }

        if (status === "expired" || status === "pending") {
            return "status-danger";
        }

        return "status-neutral";

    }


    // ========================================================
    // SECTION 6: RENDER CUSTOMERS PAGE
    // ========================================================

    return (

        <div className="customers-container">

            {/* PAGE INTRODUCTION */}

            <div className="customer-heading-actions">

                {/* Add Customer Button */}
                <button
                    className="add-customer-button"
                    onClick={() => {
                        setFormError("");
                        setSuccessMessage("");
                        setShowAddForm(true);
                    }}
                >
                    <Plus size={18} />
                    Add Customer
                </button>

                {/* Refresh Button */}
                <button
                    className="refresh-button"
                    onClick={refreshCustomers}
                >
                    <RefreshCw size={16} />
                    Refresh
                </button>

                {/* Success Notification */}
                {successMessage && (
                    <div className="customers-success">
                        {successMessage}
                    </div>
                )}

            </div>


            {/* CUSTOMER STATISTICS */}

            <div className="customer-count-card">

                <div className="customer-count-icon">
                    <Users size={22} />
                </div>

                <div>
                    <p>Total Registered Customers</p>
                    <h3>{customers.length}</h3>
                </div>

            </div>


            {/* SEARCH AND FILTERS */}

            <div className="customer-toolbar">

                <div className="customer-search">

                    <Search size={18} />

                    <input
                        type="text"
                        placeholder="Search name, customer ID, phone or STB..."
                        value={searchText}
                        onChange={(event) =>
                            setSearchText(event.target.value)
                        }
                    />

                </div>


                <select
                    className="customer-filter"
                    value={statusFilter}
                    onChange={(event) =>
                        setStatusFilter(event.target.value)
                    }
                >

                    <option value="All">All Connections</option>
                    <option value="Active">Active</option>
                    <option value="Upcoming">Upcoming</option>
                    <option value="Expired">Expired</option>

                </select>

            </div>


            {/* ERROR MESSAGE */}

            {error && (

                <div className="dashboard-error">

                    <AlertCircle size={18} />

                    <span>{error}</span>

                    <button onClick={refreshCustomers}>
                        Retry
                    </button>

                </div>

            )}


            {/* CUSTOMER TABLE */}

            <div className="customer-table-container">

                <div className="customer-table-heading">

                    <div>
                        <h3>All Customers</h3>

                        <p>
                            Showing {filteredCustomers.length} of{" "}
                            {customers.length} customers
                        </p>
                    </div>

                </div>


                <div className="customer-table-scroll">

                    <table className="customer-table">

                        <thead>
                            <tr>
                                <th>Customer</th>
                                <th>STB Number</th>
                                <th>Plan</th>
                                <th>Plan Status</th>
                                <th>Bill Amount</th>
                                <th>Amount Paid</th>
                                <th>Balance Due</th>
                                <th>Payment Status</th>
                                <th>Voice</th>
                            </tr>
                        </thead>


                        <tbody>

                            {loading && customers.length === 0 ? (

                                <tr>
                                    <td colSpan="9" className="table-message">
                                        Loading customers...
                                    </td>
                                </tr>

                            ) : filteredCustomers.length === 0 ? (

                                <tr>
                                    <td colSpan="9" className="table-message">

                                        <Radio size={25} />

                                        <p>No customers found.</p>

                                    </td>
                                </tr>

                            ) : (

                                filteredCustomers.map((customer, index) => {

                                    const billing = customer.billing || {};

                                    return (

                                        <motion.tr
                                            key={customer.customer_id}
                                            initial={{ opacity: 0 }}
                                            animate={{ opacity: 1 }}
                                            transition={{
                                                duration: 0.25,
                                                delay: index * 0.035
                                            }}
                                        >

                                            <td>
                                                <div className="customer-identity">

                                                    <div className="customer-avatar">
                                                        {(customer.name || "?")
                                                            .charAt(0)
                                                            .toUpperCase()}
                                                    </div>

                                                    <div>
                                                        <strong>
                                                            {customer.name}
                                                        </strong>

                                                        <span>
                                                            {customer.customer_id}
                                                        </span>

                                                        <span>
                                                            {customer.phone}
                                                        </span>
                                                    </div>

                                                </div>
                                            </td>


                                            <td>
                                                {customer.stb_number || "—"}
                                            </td>


                                            <td>
                                                {customer.plan}
                                            </td>


                                            <td>
                                                <span className={`status-badge ${getStatusClass(customer.plan_status)}`}>
                                                    {customer.plan_status || "Unknown"}
                                                </span>
                                            </td>


                                            <td>
                                                {formatCurrency(billing.bill_amount)}
                                            </td>


                                            <td>
                                                {formatCurrency(billing.amount_paid)}
                                            </td>


                                            <td className="balance-cell">
                                                {formatCurrency(billing.balance_due)}
                                            </td>


                                            <td>
                                                <span className={`status-badge ${getStatusClass(billing.payment_status)}`}>
                                                    {billing.payment_status || "Pending"}
                                                </span>
                                            </td>


                                            {/* Customer Actions */}
                                            <td>
                                                <div className="customer-row-actions">

                                                    {/* Edit Customer */}
                                                    <button
                                                        type="button"
                                                        className="edit-customer-button"
                                                        title="Edit Customer"
                                                        onClick={() => handleEditClick(customer)}
                                                    >
                                                        <Pencil size={16} />
                                                    </button>

                                                    {/* Delete Customer */}
                                                    <button
                                                        type="button"
                                                        className="delete-customer-button"
                                                        title="Delete Customer"
                                                        onClick={() => handleDeleteClick(customer)}
                                                    >
                                                        <Trash2 size={16} />
                                                    </button>

                                                    {/* Voice Assistant */}
                                                    <button
                                                        type="button"
                                                        className="voice-button"
                                                        title="Speak Customer Details"
                                                        onClick={() => speakCustomer(customer)}
                                                    >
                                                        <Volume2 size={16} />
                                                    </button>

                                                </div>
                                            </td>

                                        </motion.tr>

                                    );

                                })

                            )}

                        </tbody>

                    </table>

                </div>

            </div>

                        {/* ------------------------------------
                ADD CUSTOMER MODAL
            ------------------------------------ */}

            {showAddForm && (
                <div className="modal-overlay">

                    <motion.div
                        className="customer-modal"
                        initial={{ opacity: 0, scale: 0.9, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                    >

                        {/* Modal Header */}
                        <div className="modal-header">
                            <div>
                                <h2>Add New Customer</h2>
                                <p>Enter the customer's details below.</p>
                            </div>

                            <button
                                type="button"
                                className="modal-close"
                                onClick={() => setShowAddForm(false)}
                            >
                                <X size={20} />
                            </button>
                        </div>

                        {/* Customer Form */}
                        <form onSubmit={handleAddCustomer}>

                            <div className="customer-form-grid">

                                {/* Customer Name */}
                                <div className="form-field">
                                    <label>Customer Name</label>
                                    <input
                                        type="text"
                                        name="name"
                                        placeholder="Enter customer name"
                                        value={formData.name}
                                        onChange={handleFormChange}
                                        required
                                    />
                                </div>

                                {/* Phone Number */}
                                <div className="form-field">
                                    <label>Phone Number</label>
                                    <input
                                        type="tel"
                                        name="phone"
                                        placeholder="10-digit mobile number"
                                        value={formData.phone}
                                        onChange={handleFormChange}
                                        maxLength={10}
                                        required
                                    />
                                </div>

                                {/* STB Number */}
                                <div className="form-field">
                                    <label>STB Number</label>
                                    <input
                                        type="text"
                                        name="stb_number"
                                        placeholder="Enter STB number"
                                        value={formData.stb_number}
                                        onChange={handleFormChange}
                                        required
                                    />
                                </div>

                                {/* Select Plan */}
                                <div className="form-field">
                                    <label>Select Plan</label>
                                    <select
                                        name="plan"
                                        value={formData.plan}
                                        onChange={handleFormChange}
                                        required
                                    >
                                        <option value="">Choose a plan</option>

                                        {plans.map((plan) => (
                                            <option
                                                key={plan.name}
                                                value={plan.name}
                                            >
                                                {plan.name} - ₹{plan.price}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                {/* Plan Tenure */}
                                <div className="form-field">
                                    <label>Plan Duration</label>
                                    <select
                                        name="tenure"
                                        value={formData.tenure}
                                        onChange={handleFormChange}
                                    >
                                        <option value="1 Month">1 Month</option>
                                        <option value="3 Months">3 Months</option>
                                        <option value="6 Months">6 Months</option>
                                        <option value="12 Months">12 Months</option>
                                    </select>
                                </div>

                                {/* Start Date */}
                                <div className="form-field">
                                    <label>Connection Start Date</label>
                                    <input
                                        type="date"
                                        name="start_date"
                                        value={formData.start_date}
                                        onChange={handleFormChange}
                                        required
                                    />
                                </div>

                                {/* Amount Paid */}
                                <div className="form-field">
                                    <label>Amount Paid (₹)</label>
                                    <input
                                        type="number"
                                        name="amount_paid"
                                        min="0"
                                        placeholder="Enter amount paid"
                                        value={formData.amount_paid}
                                        onChange={handleFormChange}
                                        required
                                    />
                                    <small className="field-hint">
                                        Enter 0 if the customer hasn't paid yet.
                                    </small>
                                </div>

                            </div>

                            {/* Error Message */}
                                        {formError && (
                                            <div className="form-error">
                                                <AlertCircle size={16} />
                                                {formError}
                                            </div>
                                        )}

                                        {/* Modal Actions */}
                                        <div className="modal-actions">

                                            <button
                                                type="button"
                                                className="cancel-button"
                                                onClick={() => setShowAddForm(false)}
                                            >
                                                Cancel
                                            </button>

                                            <button
                                                type="submit"
                                                className="add-customer-button"
                                                disabled={submitting}
                                            >
                                                {submitting ? "Adding..." : "Add Customer"}
                                            </button>

                                        </div>

                                    </form>

                                </motion.div>

                            </div>
                        )}

                        {/* ------------------------------------
                            EDIT CUSTOMER MODAL
                        ------------------------------------ */}

                        {showEditForm && (
                            <div className="modal-overlay">

                                <motion.div
                                    className="customer-modal"
                                    initial={{ opacity: 0, scale: 0.9, y: 20 }}
                                    animate={{ opacity: 1, scale: 1, y: 0 }}
                                >

                                    {/* Modal Header */}
                                    <div className="modal-header">
                                        <div>
                                            <h2>Edit Customer</h2>
                                            <p>Update the customer's information.</p>
                                        </div>

                                        <button
                                            type="button"
                                            className="modal-close"
                                            onClick={() => setShowEditForm(false)}
                                        >
                                            <X size={20} />
                                        </button>
                                    </div>

                                    {/* Edit Customer Form */}
                                    <form onSubmit={handleUpdateCustomer}>

                                        <div className="customer-form-grid">

                                            {/* Customer Name */}
                                            <div className="form-field">
                                                <label>Customer Name</label>
                                                <input
                                                    type="text"
                                                    name="name"
                                                    value={formData.name}
                                                    onChange={handleFormChange}
                                                    required
                                                />
                                            </div>

                                            {/* Phone Number */}
                                            <div className="form-field">
                                                <label>Phone Number</label>
                                                <input
                                                    type="tel"
                                                    name="phone"
                                                    value={formData.phone}
                                                    onChange={handleFormChange}
                                                    maxLength={10}
                                                    required
                                                />
                                            </div>

                                            {/* STB Number */}
                                            <div className="form-field">
                                                <label>STB Number</label>
                                                <input
                                                    type="text"
                                                    name="stb_number"
                                                    value={formData.stb_number}
                                                    onChange={handleFormChange}
                                                    required
                                                />
                                            </div>

                                            {/* Plan */}
                                            <div className="form-field">
                                                <label>Select Plan</label>
                                                <select
                                                    name="plan"
                                                    value={formData.plan}
                                                    onChange={handleFormChange}
                                                    required
                                                >
                                                    <option value="">Choose a plan</option>

                                                    {plans.map((plan) => (
                                                        <option
                                                            key={plan.name}
                                                            value={plan.name}
                                                        >
                                                            {plan.name} - ₹{plan.price}
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>

                                            {/* Tenure */}
                                            <div className="form-field">
                                                <label>Plan Duration</label>
                                                <select
                                                    name="tenure"
                                                    value={formData.tenure}
                                                    onChange={handleFormChange}
                                                >
                                                    <option value="1 Month">1 Month</option>
                                                    <option value="3 Months">3 Months</option>
                                                    <option value="6 Months">6 Months</option>
                                                    <option value="12 Months">12 Months</option>
                                                </select>
                                            </div>

                                            {/* Start Date */}
                                            <div className="form-field">
                                                <label>Connection Start Date</label>
                                                <input
                                                    type="date"
                                                    name="start_date"
                                                    value={formData.start_date}
                                                    onChange={handleFormChange}
                                                    required
                                                />
                                            </div>

                                            {/* Amount Paid */}
                                            <div className="form-field">
                                                <label>Amount Paid (₹)</label>
                                                <input
                                                    type="number"
                                                    name="amount_paid"
                                                    min="0"
                                                    value={formData.amount_paid}
                                                    onChange={handleFormChange}
                                                    required
                                                />
                                            </div>

                                        </div>

                                        {/* Error Message */}
                                        {formError && (
                                            <div className="form-error">
                                                <AlertCircle size={16} />
                                                {formError}
                                            </div>
                                        )}

                                        {/* Modal Actions */}
                                        <div className="modal-actions">

                                            <button
                                                type="button"
                                                className="cancel-button"
                                                onClick={() => setShowEditForm(false)}
                                            >
                                                Cancel
                                            </button>

                                            <button
                                                type="submit"
                                                className="add-customer-button"
                                                disabled={submitting}
                                            >
                                                {submitting ? "Updating..." : "Save Changes"}
                                            </button>

                                        </div>

                                    </form>

                                </motion.div>

                            </div>
                        )}

                        {/* ------------------------------------
                            DELETE CUSTOMER CONFIRMATION
                        ------------------------------------ */}

                        {showDeleteConfirm && deletingCustomer && (
                            <div className="modal-overlay">

                                <motion.div
                                    className="customer-modal delete-confirm-modal"
                                    initial={{ opacity: 0, scale: 0.9, y: 20 }}
                                    animate={{ opacity: 1, scale: 1, y: 0 }}
                                >

                                    {/* Warning Icon */}
                                    <div className="delete-warning-icon">
                                        <Trash2 size={28} />
                                    </div>

                                    {/* Confirmation Message */}
                                    <div className="delete-confirm-content">
                                        <h2>Delete Customer?</h2>

                                        <p>
                                            Are you sure you want to delete
                                            <strong> {deletingCustomer.name} </strong>
                                            ({deletingCustomer.customer_id})?
                                        </p>

                                        <p className="delete-warning-text">
                                            This action cannot be undone.
                                        </p>
                                    </div>

                                    {/* Error Message */}
                                    {formError && (
                                        <div className="form-error">
                                            <AlertCircle size={16} />
                                            {formError}
                                        </div>
                                    )}

                                    {/* Confirmation Buttons */}
                                    <div className="modal-actions">

                                        <button
                                            type="button"
                                            className="cancel-button"
                                            disabled={deleting}
                                            onClick={() => {
                                                setShowDeleteConfirm(false);
                                                setDeletingCustomer(null);
                                                setFormError("");
                                            }}
                                        >
                                            Cancel
                                        </button>

                                        <button
                                            type="button"
                                            className="delete-confirm-button"
                                            disabled={deleting}
                                            onClick={handleConfirmDelete}
                                        >
                                            {deleting ? "Deleting..." : "Yes, Delete"}
                                        </button>

                                    </div>

                                </motion.div>

                            </div>
                        )}

                    </div>

    );

}


export default Customers;
