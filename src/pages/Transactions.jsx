
/* ============================================
   TRANSACTIONS PAGE
   Customer monthly payment and receipt management
============================================ */

// ============================================
// 1. IMPORTS
// ============================================

import { useEffect, useMemo, useState } from "react";

import { motion } from "motion/react";

import {
    Search,
    Receipt,
    CalendarDays,
    Plus,
    RefreshCw,
    AlertCircle,
    Pencil,
    Trash2
} from "lucide-react";

import {
    getCustomers,
    getCustomerTransactions,
    addPaymentEntry,
    editPaymentEntry,
    deletePaymentEntry
} from "../services/api";


// ============================================
// 2. TRANSACTIONS COMPONENT
// ============================================

function Transactions() {

    // ----------------------------------------
    // CUSTOMER STATES
    // ----------------------------------------

    const [customers, setCustomers] = useState([]);
    const [selectedCustomer, setSelectedCustomer] = useState("");
    const [transactions, setTransactions] = useState([]);
    const [searchTerm, setSearchTerm] = useState("");

    // ----------------------------------------
    // LOADING AND ERROR STATES
    // ----------------------------------------

    const [loadingCustomers, setLoadingCustomers] = useState(true);
    const [loadingTransactions, setLoadingTransactions] = useState(false);
    const [error, setError] = useState("");

    // ----------------------------------------
    // PAYMENT FORM STATES
    // ----------------------------------------

    const [showPaymentForm, setShowPaymentForm] = useState(false);
    const [editingReceipt, setEditingReceipt] = useState(null);
    const [deletingReceipt, setDeletingReceipt] = useState(null);

    const [paymentData, setPaymentData] = useState({
        date: new Date().toISOString().split("T")[0],
        amount: ""
    });

    const [submitting, setSubmitting] = useState(false);

    const [paymentError, setPaymentError] = useState("");
    const [paymentSuccess, setPaymentSuccess] = useState("");


    // ============================================
    // 3. FETCH CUSTOMERS
    // ============================================

    async function fetchCustomers() {

        try {

            setLoadingCustomers(true);
            setError("");

            const response = await getCustomers();

            setCustomers(response.customers || []);

        } catch (err) {

            setError(err.message || "Unable to load customers.");

        } finally {

            setLoadingCustomers(false);

        }
    }


    // ============================================
    // 4. FETCH CUSTOMER TRANSACTIONS
    // ============================================

    async function fetchTransactions(customerId) {

        if (!customerId) return;

        try {

            setLoadingTransactions(true);
            setError("");

            const response = await getCustomerTransactions(customerId);

            setTransactions(response.transactions || []);

        } catch (err) {

            setError(err.message || "Unable to load transactions.");
            setTransactions([]);

        } finally {

            setLoadingTransactions(false);

        }
    }


    // ============================================
    // 5. INITIAL PAGE LOADING
    // ============================================

    useEffect(() => {

        fetchCustomers();

    }, []);


    // ============================================
    // 6. CUSTOMER SELECTION
    // ============================================

    function handleCustomerSelect(customerId) {

        setSelectedCustomer(customerId);

        setTransactions([]);

        setPaymentError("");
        setPaymentSuccess("");
        setError("");

        if (customerId) {

            fetchTransactions(customerId);

        }
    }


    // ============================================
    // 7. PAYMENT FORM INPUT HANDLING
    // ============================================

    function handlePaymentChange(event) {

        const { name, value } = event.target;

        setPaymentData((previous) => ({

            ...previous,

            [name]: value

        }));
    }


    // ============================================
    // 8. ADD NEW PAYMENT RECEIPT
    // ============================================

    async function handleAddPayment(event) {

        event.preventDefault();

        setPaymentError("");
        setPaymentSuccess("");

        // Validate customer selection
        if (!selectedCustomer) {

            setPaymentError("Please select a customer.");
            return;

        }

        // Validate required fields
        if (!paymentData.date || !paymentData.amount) {

            setPaymentError("Please enter the payment date and amount.");
            return;

        }

        const amount = Number(paymentData.amount);

        // Validate payment amount
        if (!Number.isFinite(amount) || amount <= 0) {

            setPaymentError("Please enter a valid amount greater than zero.");
            return;

        }

        // Derive billing month from payment date
        const billingMonth = paymentData.date.slice(0, 7);

        try {

            setSubmitting(true);

            // Send payment to FastAPI
            await addPaymentEntry(
                selectedCustomer,
                billingMonth,
                paymentData.date,
                amount
            );

            // Refresh transaction history
            await fetchTransactions(selectedCustomer);

            // Close payment form
            setShowPaymentForm(false);

            // Reset form
            setPaymentData({
                date: new Date().toISOString().split("T")[0],
                amount: ""
            });

            setPaymentSuccess("Payment recorded successfully!");

        } catch (err) {

            setPaymentError(
                err.message || "Unable to record payment."
            );

        } finally {

            setSubmitting(false);

        }
    }


    // ============================================
    // 9. OPEN EDIT PAYMENT FORM
    // ============================================

    function handleEditReceipt(transaction, receipt, index) {

        setPaymentError("");
        setPaymentSuccess("");

        setEditingReceipt({

            billingMonth: transaction.billing_month,

            receiptIndex: index,

            date: receipt.date,

            amount: String(receipt.amount)

        });
    }


    // ============================================
    // 10. SAVE EDITED PAYMENT
    // ============================================

    async function handleSaveEditedReceipt(event) {

        event.preventDefault();

        setPaymentError("");
        setPaymentSuccess("");

        // Validate fields
        if (!editingReceipt?.date || !editingReceipt?.amount) {

            setPaymentError("Please enter the payment date and amount.");
            return;

        }

        const amount = Number(editingReceipt.amount);

        if (!Number.isFinite(amount) || amount <= 0) {

            setPaymentError("Enter an amount greater than zero.");
            return;

        }

        // Payment must remain in its original billing month
        if (
            editingReceipt.date.slice(0, 7) !==
            editingReceipt.billingMonth
        ) {

            setPaymentError(
                "The payment date must remain within its billing month."
            );

            return;

        }

        try {

            setSubmitting(true);

            // Update receipt in backend
            await editPaymentEntry(
                selectedCustomer,
                editingReceipt.billingMonth,
                editingReceipt.receiptIndex,
                editingReceipt.date,
                amount
            );

            // Refresh transaction history
            await fetchTransactions(selectedCustomer);

            setEditingReceipt(null);

            setPaymentSuccess("Payment updated successfully!");

        } catch (err) {

            setPaymentError(
                err.message || "Unable to update payment."
            );

        } finally {

            setSubmitting(false);

        }
    }


    // ============================================
    // 11. DELETE PAYMENT RECEIPT
    // ============================================

    async function handleDeleteReceipt() {

        if (!deletingReceipt) return;

        setPaymentError("");
        setPaymentSuccess("");

        try {

            setSubmitting(true);

            // Delete selected receipt
            await deletePaymentEntry(
                selectedCustomer,
                deletingReceipt.billingMonth,
                deletingReceipt.receiptIndex
            );

            // Refresh transaction history
            await fetchTransactions(selectedCustomer);

            setDeletingReceipt(null);

            setPaymentSuccess("Payment deleted successfully!");

        } catch (err) {

            setPaymentError(
                err.message || "Unable to delete payment."
            );

        } finally {

            setSubmitting(false);

        }
    }


    // ============================================
    // 12. FILTER CUSTOMERS
    // ============================================

    const filteredCustomers = useMemo(() => {

        const search = searchTerm.toLowerCase();

        return customers.filter((customer) => {

            const name = (customer.name || "").toLowerCase();

            const customerId = (
                customer.customer_id || ""
            ).toLowerCase();

            const phone = customer.phone || "";

            return (
                name.includes(search) ||
                customerId.includes(search) ||
                phone.includes(search)
            );

        });

    }, [customers, searchTerm]);


    // ============================================
    // 13. PAGE UI
    // ============================================

    return (

        <div className="transactions-container">


            {/* =================================
                PAGE HEADING AND ACTION BUTTONS
            ================================= */}

            <div className="transactions-heading">

                <div>

                    <h1>Transactions</h1>

                    <p>
                        Manage customer monthly payments and receipts.
                    </p>

                </div>


                {/* Refresh Button */}

                <button
                    className="refresh-button"
                    onClick={() => {

                        if (selectedCustomer) {

                            fetchTransactions(selectedCustomer);

                        } else {

                            fetchCustomers();

                        }

                    }}
                >

                    <RefreshCw size={16} />

                    Refresh

                </button>


                {/* Add Payment Button */}

                <button
                    className="add-customer-button"
                    disabled={!selectedCustomer}
                    onClick={() => {

                        setPaymentError("");
                        setPaymentSuccess("");
                        setShowPaymentForm(true);

                    }}
                >

                    <Plus size={16} />

                    Add Payment

                </button>

            </div>



            {/* =================================
                CUSTOMER SELECTION PANEL
            ================================= */}

            <div className="transaction-customer-panel">


                {/* Customer Search */}

                <div className="transaction-search">

                    <Search size={18} />

                    <input
                        type="text"
                        placeholder="Search customer by name, ID or phone..."
                        value={searchTerm}
                        onChange={(event) =>
                            setSearchTerm(event.target.value)
                        }
                    />

                </div>



                {/* Customer List */}

                <div className="transaction-customer-list">

                    {loadingCustomers ? (

                        <p>Loading customers...</p>

                    ) : filteredCustomers.length === 0 ? (

                        <p>No customers found.</p>

                    ) : (

                        filteredCustomers.map((customer) => (

                            <button
                                key={customer.customer_id}
                                className={`transaction-customer-item ${
                                    selectedCustomer === customer.customer_id
                                        ? "selected"
                                        : ""
                                }`}
                                onClick={() =>
                                    handleCustomerSelect(customer.customer_id)
                                }
                            >

                                <div>

                                    <strong>{customer.name}</strong>

                                    <small>
                                        {customer.customer_id} · {customer.phone}
                                    </small>

                                </div>

                                <Receipt size={18} />

                            </button>

                        ))

                    )}

                </div>

            </div>



            {/* =================================
                SELECTED CUSTOMER TRANSACTION
                HISTORY
            ================================= */}

            <div className="transaction-history-panel">


                {/* Success Message */}

                {paymentSuccess && (

                    <div className="customers-success">
                        {paymentSuccess}
                    </div>

                )}


                {/* Payment Error Message */}

                {paymentError && !showPaymentForm && !editingReceipt && !deletingReceipt && (

                    <div className="form-error">
                        <AlertCircle size={18} />
                        {paymentError}
                    </div>

                )}



                {/* No Customer Selected */}

                {!selectedCustomer ? (

                    <div className="transaction-empty-state">

                        <Receipt size={40} />

                        <h3>Select a Customer</h3>

                        <p>
                            Choose a customer to view their monthly transactions.
                        </p>

                    </div>


                ) : loadingTransactions ? (

                    /* Loading State */

                    <p>Loading transactions...</p>


                ) : error ? (

                    /* Error State */

                    <div className="form-error">

                        <AlertCircle size={18} />

                        {error}

                    </div>


                ) : transactions.length === 0 ? (

                    /* Empty Transaction State */

                    <div className="transaction-empty-state">

                        <CalendarDays size={40} />

                        <h3>No Transactions Yet</h3>

                        <p>
                            No monthly payments have been recorded for this customer.
                        </p>

                        <p>
                            Use the Add Payment button to record the first payment.
                        </p>

                    </div>


                ) : (

                    /* =================================
                       MONTHLY TRANSACTION LIST
                    ================================= */

                    <div>

                        <h2>Monthly Transaction History</h2>


                        {transactions.map((transaction) => (

                            /* =================================
                               INDIVIDUAL MONTHLY TRANSACTION
                            ================================= */

                            <div
                                key={transaction.billing_month}
                                className="monthly-transaction-card"
                            >


                                {/* Monthly Transaction Heading */}

                                <h3>
                                    {transaction.billing_month}
                                </h3>


                                {/* Monthly Bill Summary */}

                                <p>
                                    Bill Amount: ₹
                                    {Number(transaction.bill_amount).toLocaleString("en-IN")}
                                </p>

                                <p>
                                    Received: ₹
                                    {Number(transaction.amount_received).toLocaleString("en-IN")}
                                </p>

                                <p>
                                    Balance: ₹
                                    {Number(transaction.balance_due).toLocaleString("en-IN")}
                                </p>

                                <p>
                                    Status: {transaction.payment_status}
                                </p>



                                {/* =================================
                                    INDIVIDUAL PAYMENT RECEIPTS

                                    IMPORTANT:
                                    This section must remain INSIDE
                                    transactions.map() because it
                                    uses the transaction variable.
                                ================================= */}

                                <div className="transaction-receipts">

                                    <h4>Payment History</h4>


                                    {transaction.receipts?.length > 0 ? (

                                        transaction.receipts.map(
                                            (receipt, index) => (

                                                <div
                                                    className="receipt-row"
                                                    key={index}
                                                >


                                                    {/* Receipt Date and Amount */}

                                                    <div className="receipt-info">

                                                        <div>

                                                            <span>
                                                                Payment {index + 1}
                                                            </span>

                                                            <small>
                                                                {receipt.date}
                                                            </small>

                                                        </div>

                                                        <strong>
                                                            ₹
                                                            {Number(receipt.amount).toLocaleString("en-IN")}
                                                        </strong>

                                                    </div>



                                                    {/* Receipt Actions */}

                                                    <div className="receipt-actions">


                                                        {/* Edit Receipt */}

                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                handleEditReceipt(
                                                                    transaction,
                                                                    receipt,
                                                                    index
                                                                )
                                                            }
                                                            title="Edit payment"
                                                        >

                                                            <Pencil size={16} />

                                                        </button>



                                                        {/* Delete Receipt */}

                                                        <button
                                                            type="button"
                                                            onClick={() => {

                                                                setPaymentError("");
                                                                setPaymentSuccess("");

                                                                setDeletingReceipt({

                                                                    billingMonth:
                                                                        transaction.billing_month,

                                                                    receiptIndex: index

                                                                });

                                                            }}
                                                            title="Delete payment"
                                                        >

                                                            <Trash2 size={16} />

                                                        </button>

                                                    </div>

                                                </div>

                                            )

                                        )

                                    ) : (

                                        <p className="no-receipts">
                                            No payments recorded for this month.
                                        </p>

                                    )}

                                </div>

                            </div>

                        ))}

                    </div>

                )}

            </div>



            {/* ============================================
                14. ADD PAYMENT MODAL
            ============================================ */}

            {showPaymentForm && (

                <div className="modal-overlay">

                    <motion.div
                        className="customer-modal"
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                    >


                        {/* Modal Heading */}

                        <div className="modal-header">

                            <div>

                                <h2>Record Payment</h2>

                                <p>
                                    Enter the payment details below.
                                </p>

                            </div>


                            <button
                                className="modal-close"
                                type="button"
                                onClick={() => {

                                    setShowPaymentForm(false);
                                    setPaymentError("");

                                }}
                            >

                                ×

                            </button>

                        </div>



                        {/* Add Payment Form */}

                        <form onSubmit={handleAddPayment}>


                            {/* Payment Date */}

                            <div className="form-field">

                                <label>Payment Date</label>

                                <input
                                    type="date"
                                    name="date"
                                    value={paymentData.date}
                                    onChange={handlePaymentChange}
                                    required
                                />

                            </div>



                            {/* Payment Amount */}

                            <div className="form-field">

                                <label>Amount Received (₹)</label>

                                <input
                                    type="number"
                                    name="amount"
                                    value={paymentData.amount}
                                    onChange={handlePaymentChange}
                                    placeholder="Enter amount"
                                    min="0.01"
                                    step="0.01"
                                    required
                                />

                            </div>



                            {/* Validation Error */}

                            {paymentError && (

                                <p className="form-error">
                                    {paymentError}
                                </p>

                            )}



                            {/* Modal Buttons */}

                            <div className="modal-actions">

                                <button
                                    type="button"
                                    className="cancel-button"
                                    onClick={() => {

                                        setShowPaymentForm(false);
                                        setPaymentError("");

                                    }}
                                >

                                    Cancel

                                </button>


                                <button
                                    type="submit"
                                    className="add-customer-button"
                                    disabled={submitting}
                                >

                                    {submitting ? "Saving..." : "Save Payment"}

                                </button>

                            </div>

                        </form>

                    </motion.div>

                </div>

            )}



            {/* ============================================
                15. EDIT PAYMENT MODAL
            ============================================ */}

            {editingReceipt && (

                <div className="modal-overlay">

                    <motion.div
                        className="customer-modal"
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                    >


                        {/* Modal Heading */}

                        <div className="modal-header">

                            <div>

                                <h2>Edit Payment</h2>

                                <p>
                                    Update the payment date or amount.
                                </p>

                            </div>


                            <button
                                className="modal-close"
                                type="button"
                                onClick={() => {

                                    setEditingReceipt(null);
                                    setPaymentError("");

                                }}
                            >

                                ×

                            </button>

                        </div>



                        {/* Edit Payment Form */}

                        <form onSubmit={handleSaveEditedReceipt}>


                            {/* Payment Date */}

                            <div className="form-field">

                                <label>Payment Date</label>

                                <input
                                    type="date"
                                    value={editingReceipt.date}
                                    onChange={(event) =>
                                        setEditingReceipt((previous) => ({

                                            ...previous,

                                            date: event.target.value

                                        }))
                                    }
                                    required
                                />

                            </div>



                            {/* Payment Amount */}

                            <div className="form-field">

                                <label>Amount Received (₹)</label>

                                <input
                                    type="number"
                                    value={editingReceipt.amount}
                                    onChange={(event) =>
                                        setEditingReceipt((previous) => ({

                                            ...previous,

                                            amount: event.target.value

                                        }))
                                    }
                                    min="0.01"
                                    step="0.01"
                                    required
                                />

                            </div>



                            {/* Validation Error */}

                            {paymentError && (

                                <p className="form-error">
                                    {paymentError}
                                </p>

                            )}



                            {/* Modal Buttons */}

                            <div className="modal-actions">

                                <button
                                    type="button"
                                    className="cancel-button"
                                    onClick={() => {

                                        setEditingReceipt(null);
                                        setPaymentError("");

                                    }}
                                >

                                    Cancel

                                </button>


                                <button
                                    type="submit"
                                    className="add-customer-button"
                                    disabled={submitting}
                                >

                                    {submitting
                                        ? "Updating..."
                                        : "Update Payment"
                                    }

                                </button>

                            </div>

                        </form>

                    </motion.div>

                </div>

            )}



            {/* ============================================
                16. DELETE PAYMENT CONFIRMATION MODAL
            ============================================ */}

            {deletingReceipt && (

                <div className="modal-overlay">

                    <motion.div
                        className="customer-modal delete-confirm-modal"
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                    >


                        {/* Confirmation Heading */}

                        <div className="modal-header">

                            <div>

                                <h2>Delete Payment?</h2>

                                <p>
                                    Are you sure you want to delete this payment
                                    receipt? This action cannot be undone.
                                </p>

                            </div>

                        </div>



                        {/* Validation Error */}

                        {paymentError && (

                            <p className="form-error">
                                {paymentError}
                            </p>

                        )}



                        {/* Confirmation Buttons */}

                        <div className="modal-actions">

                            <button
                                type="button"
                                className="cancel-button"
                                disabled={submitting}
                                onClick={() => {

                                    setDeletingReceipt(null);
                                    setPaymentError("");

                                }}
                            >

                                Cancel

                            </button>


                            <button
                                type="button"
                                className="delete-confirm-button"
                                disabled={submitting}
                                onClick={handleDeleteReceipt}
                            >

                                {submitting
                                    ? "Deleting..."
                                    : "Delete Payment"
                                }

                            </button>

                        </div>

                    </motion.div>

                </div>

            )}

        </div>

    );

}


// ============================================
// 17. EXPORT COMPONENT
// ============================================

export default Transactions;
