
# ============================================================
# FILE: routes/dashboard_routes.py
# PURPOSE: Provide summary statistics for the dashboard
# ============================================================

from datetime import date, datetime
from zoneinfo import ZoneInfo

from fastapi import APIRouter

from database import (
    customers_collection,
    transactions_collection
)

from services.customer_services import get_plan_status


# ============================================================
# SECTION 1: CREATE DASHBOARD ROUTER
# ============================================================

router = APIRouter(
    prefix="/dashboard",
    tags=["Dashboard"]
)


# ============================================================
# SECTION 2: DATE CONVERSION HELPER
# ============================================================

def parse_date(value) -> date:
    """
    Convert a MongoDB date value into a Python date.

    Supports ISO date strings and datetime objects.
    """

    if isinstance(value, datetime):
        return value.date()

    if isinstance(value, date):
        return value

    if isinstance(value, str):
        return date.fromisoformat(value)

    raise ValueError("Invalid date format in customer record.")


# ============================================================
# SECTION 3: GET DASHBOARD SUMMARY
# ============================================================

@router.get("/summary")
def get_dashboard_summary():
    """
    API: GET /dashboard/summary

    Calculates:
    1. Total customers.
    2. Active connections.
    3. Pending payment balance.
    4. Collection received today.
    5. Collection received this month.
    """

    # --------------------------------------------------------
    # 3.1 GET CURRENT INDIAN DATE
    # --------------------------------------------------------

    india_timezone = ZoneInfo("Asia/Kolkata")

    today = datetime.now(india_timezone).date()

    today_string = today.isoformat()

    current_month = today.strftime("%Y-%m")


    # --------------------------------------------------------
    # 3.2 FETCH CUSTOMER RECORDS
    # --------------------------------------------------------

    customers = customers_collection.find(
        {},
        {
            "_id": 0,
            "start_date": 1,
            "end_date": 1,
            "billing": 1
        }
    )

    total_customers = 0
    active_connections = 0
    pending_payments = 0


    # --------------------------------------------------------
    # 3.3 CALCULATE CUSTOMER STATISTICS
    # --------------------------------------------------------

    for customer in customers:

        total_customers += 1

        try:

            start_date = parse_date(customer["start_date"])
            end_date = parse_date(customer["end_date"])

            plan_status = get_plan_status(
                start_date,
                end_date,
                today
            )

            if plan_status == "Active":
                active_connections += 1

        except (KeyError, ValueError, TypeError):

            # Continue counting customers even if
            # an older customer record is incomplete.
            pass

        # Calculate existing pending payment balance.
        billing = customer.get("billing", {})

        balance_due = billing.get("balance_due", 0)

        pending_payments += float(balance_due or 0)


    # ========================================================
    # SECTION 4: CALCULATE DAILY AND MONTHLY COLLECTIONS
    # ========================================================

    daily_collection = 0
    monthly_collection = 0

    # Retrieve payment receipts from monthly transactions.
    transaction_records = transactions_collection.find(
        {},
        {
            "_id": 0,
            "receipts": 1
        }
    )

    # Process every individual payment receipt.
    for transaction in transaction_records:

        receipts = transaction.get("receipts", [])

        for receipt in receipts:

            payment_date = receipt.get("date")
            amount = float(receipt.get("amount", 0) or 0)

            # Skip invalid or incomplete receipt records.
            if not payment_date:
                continue

            # Daily collection:
            # Include payments received today only.
            if payment_date == today_string:

                daily_collection += amount

            # Monthly collection:
            # Include payments received during this month.
            if payment_date.startswith(current_month):

                monthly_collection += amount


    # ========================================================
    # SECTION 5: RETURN DASHBOARD SUMMARY
    # ========================================================

    return {

        "total_customers": total_customers,

        "active_connections": active_connections,

        "pending_payments": round(pending_payments, 2),

        "daily_collection": round(daily_collection, 2),

        "monthly_collection": round(monthly_collection, 2)

    }
