
// ============================================================
// FILE: src/hooks/useCustomers.js
// PURPOSE: Fetch and manage customer records from FastAPI
// ============================================================

import { useCallback, useEffect, useState } from "react";

import { getCustomers } from "../services/api";


// ============================================================
// SECTION 1: CUSTOMER DATA HOOK
// ============================================================

function useCustomers() {

    // Store all customer records.
    const [customers, setCustomers] = useState([]);

    // Track loading state.
    const [loading, setLoading] = useState(true);

    // Store API errors.
    const [error, setError] = useState("");


    // ========================================================
    // SECTION 2: FETCH CUSTOMERS
    // ========================================================

    const fetchCustomers = useCallback(async () => {

        try {

            setLoading(true);
            setError("");

            // Request all customers from FastAPI.
            const response = await getCustomers();

            // Save the returned customer list.
            setCustomers(response.customers || []);

        } catch (err) {

            setError(err.message);

        } finally {

            setLoading(false);

        }

    }, []);


    // ========================================================
    // SECTION 3: LOAD CUSTOMERS ON INITIAL RENDER
    // ========================================================

    useEffect(() => {

        fetchCustomers();

    }, [fetchCustomers]);


    // ========================================================
    // SECTION 4: RETURN DATA AND ACTIONS
    // ========================================================

    return {
        customers,
        loading,
        error,
        refreshCustomers: fetchCustomers
    };

}

export default useCustomers;
