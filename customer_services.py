
# ============================================================
# FILE: services/customer_service.py
# PURPOSE:
# 1. Maintain the cable plan catalogue.
# 2. Generate unique customer IDs.
# 3. Calculate customer billing details.
# 4. Calculate plan expiry dates and status.
# 5. Prepare customer documents for MongoDB.
# ============================================================

from datetime import date, datetime, timezone
from calendar import monthrange

from pymongo import ReturnDocument

from database import db


# ============================================================
# SECTION 1: MONGODB COLLECTION REFERENCES
# ============================================================

customers_collection = db["customers"]
counters_collection = db["counters"]
plans_collection = db["plans"]


# ============================================================
# SECTION 2: DEFAULT CABLE PLANS
# These plans are inserted only if they do not already exist.
# Existing plan prices will not be overwritten on startup.
# ============================================================

DEFAULT_PLANS = [
    {"name": "Base Pack", "price": 150},
    {"name": "Telugu Full Pack", "price": 300},
    {"name": "Base + Zee Telugu", "price": 200},
    {"name": "Base + Maa", "price": 200},
    {"name": "Base + ETV", "price": 175},
    {"name": "Base + 1 Zee", "price": 175},
    {"name": "Base + 1 Maa", "price": 175},
    {"name": "Telugu Full HD Pack", "price": 450},
    {"name": "Telugu + Hindi Pack", "price": 500},
]


def seed_default_plans():
    """
    Insert the default plans into MongoDB.

    $setOnInsert ensures that existing plan prices are preserved.
    """

    for plan in DEFAULT_PLANS:
        plans_collection.update_one(
            {"name": plan["name"]},
            {"$setOnInsert": plan},
            upsert=True
        )

    print("Default cable plans checked successfully.")


# ============================================================
# SECTION 3: PLAN PRICE RETRIEVAL
# ============================================================

def get_plan_price(plan_name: str) -> int:
    """
    Retrieve the actual price of a selected plan from MongoDB.

    The frontend must not decide the bill amount.
    The backend always retrieves the price from the database.
    """

    plan = plans_collection.find_one({"name": plan_name})

    if not plan:
        raise ValueError("Selected cable plan does not exist.")

    return int(plan["price"])


# ============================================================
# SECTION 4: UNIQUE CUSTOMER ID GENERATION
# ============================================================

def generate_customer_id() -> str:
    """
    Generate customer IDs sequentially.

    Examples:
    First customer  -> CUST001
    Second customer -> CUST002
    Third customer  -> CUST003

    MongoDB's atomic increment prevents duplicate IDs
    when multiple customers are added.
    """

    counter = counters_collection.find_one_and_update(
        {"_id": "customer_id"},
        {"$inc": {"sequence": 1}},
        upsert=True,
        return_document=ReturnDocument.AFTER
    )

    return f"CUST{counter['sequence']:03d}"


# ============================================================
# SECTION 5: PLAN END-DATE CALCULATION
# ============================================================

def calculate_end_date(start_date: date, tenure: str) -> date:
    """
    Calculate the plan's final active date.

    Example:
    Start date: 1 November 2026
    Tenure:     1 Month
    End date:   30 November 2026

    The final day is included in the plan.
    """

    tenure_months = {
        "1 Month": 1,
        "3 Months": 3,
        "6 Months": 6,
        "12 Months": 12
    }

    if tenure not in tenure_months:
        raise ValueError("Invalid plan tenure.")

    months_to_add = tenure_months[tenure]

    # Convert the year and month into a total month count.
    total_months = (
        start_date.year * 12
        + start_date.month - 1
        + months_to_add
    )

    target_year = total_months // 12
    target_month = total_months % 12 + 1

    # Find the last valid day in the target month.
    last_day = monthrange(target_year, target_month)[1]

    # Handle dates such as 31 January + 1 month.
    target_day = min(start_date.day, last_day)

    # The end date is one day before the anniversary.
    anniversary_date = date(
        target_year,
        target_month,
        target_day
    )

    from datetime import timedelta

    return anniversary_date - timedelta(days=1)


# ============================================================
# SECTION 6: CUSTOMER PLAN STATUS
# ============================================================

def get_plan_status(
    start_date: date,
    end_date: date,
    today: date | None = None
) -> str:
    """
    Determine whether a customer's cable plan is:

    Upcoming -> Plan has not started.
    Active   -> Plan is currently valid.
    Expired  -> Plan validity has ended.
    """

    if today is None:
        today = date.today()

    if today < start_date:
        return "Upcoming"

    if today <= end_date:
        return "Active"

    return "Expired"


# ============================================================
# SECTION 7: BILLING CALCULATION
# ============================================================

def calculate_billing(
    bill_amount: int,
    amount_paid: float
) -> dict:
    """
    Calculate the customer's billing information.

    Example:
    Bill amount: 300
    Amount paid: 100
    Balance due: 200
    Status:      Partial

    Payment status is calculated by the backend.
    """

    amount_paid = round(float(amount_paid), 2)

    if amount_paid < 0:
        raise ValueError("Amount paid cannot be negative.")

    if amount_paid > bill_amount:
        raise ValueError(
            "Amount paid cannot exceed the actual bill amount."
        )

    balance_due = round(bill_amount - amount_paid, 2)

    if amount_paid == 0:
        payment_status = "Pending"

    elif balance_due == 0:
        payment_status = "Paid"

    else:
        payment_status = "Partial"

    return {
        "bill_amount": bill_amount,
        "amount_paid": amount_paid,
        "balance_due": balance_due,
        "payment_status": payment_status
    }


# ============================================================
# SECTION 8: CUSTOMER DOCUMENT PREPARATION
# ============================================================

def prepare_customer_document(customer_data: dict) -> dict:
    """
    Prepare the complete customer document before saving it.

    The bill amount comes from the selected plan in MongoDB.
    The operator only supplies the amount paid.

    All billing values are stored inside the customer document.
    """

    # Retrieve the selected plan's actual price.
    bill_amount = get_plan_price(customer_data["plan"])

    # Calculate payment details.
    billing_details = calculate_billing(
        bill_amount=bill_amount,
        amount_paid=customer_data.get("amount_paid", 0)
    )

    # Calculate plan validity.
    start_date = customer_data["start_date"]

    end_date = calculate_end_date(
        start_date=start_date,
        tenure=customer_data["tenure"]
    )

    # Prepare the final MongoDB document.
    customer_document = {
        "customer_id": generate_customer_id(),

        "name": customer_data["name"],
        "phone": customer_data["phone"],
        "stb_number": customer_data["stb_number"],

        "plan": customer_data["plan"],

        # Billing is embedded directly in the customer record.
        "billing": billing_details,

        "tenure": customer_data["tenure"],
        "start_date": start_date.isoformat(),
        "end_date": end_date.isoformat(),

        "created_at": datetime.now(timezone.utc)
    }

    return customer_document
