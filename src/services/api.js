
// ============================================================
// FILE: src/services/api.js
// PURPOSE: Handle communication between React and FastAPI
// ============================================================


// ------------------------------------------------------------
// 1. BACKEND CONFIGURATION
// ------------------------------------------------------------

// Base URL of our FastAPI backend.
const API_BASE_URL = "http://192.168.1.41:8000";


// ------------------------------------------------------------
// 2. REUSABLE API REQUEST FUNCTION
// ------------------------------------------------------------

/**
 * Sends HTTP requests to the FastAPI backend.
 *
 * Handles:
 * - JSON request formatting
 * - HTTP errors
 * - JSON responses
 * - Network connection errors
 */

async function apiRequest(endpoint, options = {}) {

    try {

        const response = await fetch(
            `${API_BASE_URL}${endpoint}`,
            {
                ...options,

                headers: {
                    "Content-Type": "application/json",
                    ...options.headers
                }
            }
        );

        // Read the response returned by FastAPI.
        const data = await response.json();

        // Handle unsuccessful HTTP responses.
        if (!response.ok) {

            throw new Error(
                data.detail || "Something went wrong."
            );

        }

        return data;

    } catch (error) {

        // Provide a clear message for network failures.
        if (error instanceof TypeError) {

            throw new Error(
                "Unable to connect to the backend. Check whether FastAPI is running."
            );

        }

        throw error;

    }

}


// ------------------------------------------------------------
// 3. CUSTOMER API FUNCTIONS
// ------------------------------------------------------------

/**
 * Retrieve all customers.
 * GET /customers/
 */

export async function getCustomers() {

    return await apiRequest("/customers/");

}


/**
 * Retrieve one customer using customer ID.
 * GET /customers/{customer_id}
 */

export async function getCustomer(customerId) {

    return await apiRequest(
        `/customers/${encodeURIComponent(customerId)}`
    );

}


/**
 * Add a new customer.
 * POST /customers/
 */

export async function createCustomer(customerData) {

    return await apiRequest(
        "/customers/",
        {
            method: "POST",
            body: JSON.stringify(customerData)
        }
    );

}


/**
 * Update customer information.
 * PUT /customers/{customer_id}
 */

export async function updateCustomer(
    customerId,
    updateData
) {

    return await apiRequest(
        `/customers/${encodeURIComponent(customerId)}`,
        {
            method: "PUT",
            body: JSON.stringify(updateData)
        }
    );

}


/**
 * Delete a customer.
 * DELETE /customers/{customer_id}
 */

export async function deleteCustomer(customerId) {

    return await apiRequest(
        `/customers/${encodeURIComponent(customerId)}`,
        {
            method: "DELETE"
        }
    );

}


// ------------------------------------------------------------
// 4. PLAN API FUNCTION
// ------------------------------------------------------------

/**
 * Retrieve available cable plans.
 * GET /plans/
 *
 * We will activate this function after creating
 * the plans API endpoint in FastAPI.
 */

export async function getPlans() {
    return await apiRequest("/customers/plans/");
}

// ============================================================
// DASHBOARD API
// ============================================================

/**
 * Retrieve dashboard summary statistics.
 * GET /dashboard/summary
 */

export async function getDashboardSummary() {

    return await apiRequest("/dashboard/summary");

}

// ------------------------------------
// TRANSACTION API FUNCTIONS
// ------------------------------------

// Get all monthly transactions for a customer
export async function getCustomerTransactions(customerId) {
    return apiRequest(
        `/transactions/${encodeURIComponent(customerId)}`
    );
}


// Add a payment receipt
export async function addPaymentEntry(
    customerId,
    billingMonth,
    paymentDate,
    amount
) {
    const params = new URLSearchParams({
        payment_date: paymentDate,
        amount: String(amount)
    });

    return apiRequest(
        `/transactions/${encodeURIComponent(customerId)}/${billingMonth}/payments?${params}`,
        { method: "POST" }
    );
}


// Edit an existing payment receipt
export async function editPaymentEntry(
    customerId,
    billingMonth,
    receiptIndex,
    paymentDate,
    amount
) {
    const params = new URLSearchParams({
        payment_date: paymentDate,
        amount: String(amount)
    });

    return apiRequest(
        `/transactions/${encodeURIComponent(customerId)}/${billingMonth}/payments/${receiptIndex}?${params}`,
        { method: "PUT" }
    );
}


// Delete an existing payment receipt
export async function deletePaymentEntry(
    customerId,
    billingMonth,
    receiptIndex
) {
    return apiRequest(
        `/transactions/${encodeURIComponent(customerId)}/${billingMonth}/payments/${receiptIndex}`,
        { method: "DELETE" }
    );
}