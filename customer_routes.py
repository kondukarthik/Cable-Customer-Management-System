
# ============================================================
# FILE: routes/customer_routes.py
# PURPOSE:
# 1. Add new customers.
# 2. Retrieve all customers or one customer.
# 3. Update customer details and billing.
# 4. Delete customers.
# 5. Format MongoDB documents for frontend responses.
# ============================================================


# ------------------------------------------------------------
# 1. IMPORT REQUIRED LIBRARIES
# ------------------------------------------------------------

from datetime import date, datetime, timezone

from fastapi import APIRouter, HTTPException, status
from pymongo.errors import DuplicateKeyError

from database import customers_collection, plans_collection
from models import CustomerCreate, CustomerUpdate

from services.customer_services import (
    prepare_customer_document,
    calculate_end_date,
    calculate_billing,
    get_plan_status,
    get_plan_price
)


# ------------------------------------------------------------
# 2. CREATE API ROUTER
# ------------------------------------------------------------

router = APIRouter(
    prefix="/customers",
    tags=["Customer Management"]
)


# ------------------------------------------------------------
# 3. DATE CONVERSION HELPER
# ------------------------------------------------------------

def parse_customer_date(value) -> date:
    """
    Convert a stored date into a Python date.

    Supports both:
    - ISO date strings: '2026-11-01'
    - Older MongoDB datetime objects.
    """

    if isinstance(value, datetime):
        return value.date()

    if isinstance(value, date):
        return value

    if isinstance(value, str):
        return date.fromisoformat(value)

    raise ValueError("Invalid customer date format.")


# ------------------------------------------------------------
# 4. FORMAT CUSTOMER DATA FOR API RESPONSES
# ------------------------------------------------------------

def format_customer(customer: dict) -> dict:
    """
    Convert MongoDB customer documents into JSON-friendly data.

    Also calculates plan status dynamically.
    """

    start_date = parse_customer_date(customer["start_date"])
    end_date = parse_customer_date(customer["end_date"])

    plan_status = get_plan_status(
        start_date,
        end_date
    )

    # Support older test records that do not have nested billing.
    billing = customer.get("billing", {
        "bill_amount": 0,
        "amount_paid": 0,
        "balance_due": 0,
        "payment_status": "Pending"
    })

    created_at = customer.get("created_at")

    if isinstance(created_at, datetime):
        created_at = created_at.isoformat()

    return {
        "customer_id": customer["customer_id"],
        "name": customer["name"],
        "phone": customer["phone"],
        "stb_number": customer.get("stb_number", ""),
        "plan": customer["plan"],

        "billing": {
            "bill_amount": billing.get("bill_amount", 0),
            "amount_paid": billing.get("amount_paid", 0),
            "balance_due": billing.get("balance_due", 0),
            "payment_status": billing.get(
                "payment_status", "Pending"
            )
        },

        "tenure": customer["tenure"],
        "start_date": start_date.isoformat(),
        "end_date": end_date.isoformat(),
        "plan_status": plan_status,
        "created_at": created_at
    }


# ------------------------------------------------------------
# 5. ADD A NEW CUSTOMER
# ------------------------------------------------------------

@router.post("/", status_code=status.HTTP_201_CREATED)
def add_customer(customer: CustomerCreate):
    """
    API: POST /customers/

    Adds a new customer to MongoDB.
    """

    customer_data = customer.model_dump()

    # Check for an existing phone number.
    existing_phone = customers_collection.find_one({
        "phone": customer_data["phone"]
    })

    if existing_phone:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A customer with this phone number already exists."
        )

    # Check for an existing STB number.
    existing_stb = customers_collection.find_one({
        "stb_number": customer_data["stb_number"]
    })

    if existing_stb:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This STB number is already assigned to another customer."
        )

    try:
        # Prepare customer details and calculate billing.
        new_customer = prepare_customer_document(customer_data)

        # Insert the document into MongoDB.
        customers_collection.insert_one(new_customer)

        return {
            "message": "Customer added successfully.",
            "customer": format_customer(new_customer)
        }

    except DuplicateKeyError:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Customer ID, phone number, or STB number already exists."
        )

    except ValueError as error:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(error)
        )


# ------------------------------------------------------------
# 6. GET ALL CUSTOMERS
# ------------------------------------------------------------

@router.get("/")
def get_all_customers():
    """
    API: GET /customers/

    Retrieves all customers from MongoDB.
    """

    customers = customers_collection.find().sort(
        "customer_id", 1
    )

    customer_list = [
        format_customer(customer)
        for customer in customers
    ]

    return {
        "total_customers": len(customer_list),
        "customers": customer_list
    }


# ------------------------------------------------------------
# 7. GET ONE CUSTOMER
# ------------------------------------------------------------

@router.get("/{customer_id}")
def get_customer(customer_id: str):
    """
    API: GET /customers/CUST001

    Retrieves one customer using their customer ID.
    """

    customer = customers_collection.find_one({
        "customer_id": customer_id
    })

    if not customer:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Customer not found."
        )

    try:
        return format_customer(customer)

    except (ValueError, KeyError) as error:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Customer record needs correction: {error}"
        )


# ------------------------------------------------------------
# 8. UPDATE AN EXISTING CUSTOMER
# ------------------------------------------------------------

@router.put("/{customer_id}")
def update_customer(
    customer_id: str,
    customer_update: CustomerUpdate
):
    """
    API: PUT /customers/CUST001

    Updates the supplied customer fields.

    Recalculates billing when the selected plan changes.
    Recalculates the end date when tenure or start date changes.
    """

    existing_customer = customers_collection.find_one({
        "customer_id": customer_id
    })

    if not existing_customer:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Customer not found."
        )

    # Only process fields supplied by the operator.
    update_data = customer_update.model_dump(
        exclude_unset=True
    )

    if any(value is None for value in update_data.values()):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Customer fields cannot be null."
        )

    # Check phone number uniqueness.
    if "phone" in update_data:
        duplicate_phone = customers_collection.find_one({
            "phone": update_data["phone"],
            "customer_id": {"$ne": customer_id}
        })

        if duplicate_phone:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="This phone number belongs to another customer."
            )

    # Check STB number uniqueness.
    if "stb_number" in update_data:
        duplicate_stb = customers_collection.find_one({
            "stb_number": update_data["stb_number"],
            "customer_id": {"$ne": customer_id}
        })

        if duplicate_stb:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="This STB number belongs to another customer."
            )

    try:
        # --------------------------------------------
        # A. UPDATE PLAN DATES
        # --------------------------------------------

        current_start_date = parse_customer_date(
            existing_customer["start_date"]
        )

        current_tenure = existing_customer["tenure"]

        new_start_date = update_data.get(
            "start_date",
            current_start_date
        )

        new_tenure = update_data.get(
            "tenure",
            current_tenure
        )

        if "start_date" in update_data or "tenure" in update_data:
            new_end_date = calculate_end_date(
                new_start_date,
                new_tenure
            )

            update_data["start_date"] = new_start_date.isoformat()
            update_data["end_date"] = new_end_date.isoformat()

        # --------------------------------------------
        # B. UPDATE BILLING
        # --------------------------------------------

        existing_billing = existing_customer.get("billing", {})

        current_amount_paid = existing_billing.get(
            "amount_paid", 0
        )

        new_amount_paid = update_data.get(
            "amount_paid",
            current_amount_paid
        )

        new_plan = update_data.get(
            "plan",
            existing_customer["plan"]
        )

        # A plan change creates a new bill calculation.
        # Existing amount paid is carried forward if valid.
        if "plan" in update_data or "amount_paid" in update_data:

            new_bill_amount = get_plan_price(new_plan)

            new_billing = calculate_billing(
                bill_amount=new_bill_amount,
                amount_paid=new_amount_paid
            )

            update_data.pop("amount_paid", None)
            update_data["billing"] = new_billing

        # --------------------------------------------
        # C. SAVE UPDATE TIMESTAMP
        # --------------------------------------------

        update_data["updated_at"] = datetime.now(timezone.utc)

        # --------------------------------------------
        # D. UPDATE MONGODB DOCUMENT
        # --------------------------------------------

        customers_collection.update_one(
            {"customer_id": customer_id},
            {"$set": update_data}
        )

        updated_customer = customers_collection.find_one({
            "customer_id": customer_id
        })

        return {
            "message": "Customer updated successfully.",
            "customer": format_customer(updated_customer)
        }

    except ValueError as error:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(error)
        )

    except DuplicateKeyError:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A customer with these details already exists."
        )


# ------------------------------------------------------------
# 9. DELETE A CUSTOMER
# ------------------------------------------------------------

@router.delete("/{customer_id}")
def delete_customer(customer_id: str):
    """
    API: DELETE /customers/CUST001

    Deletes a customer from MongoDB.
    """

    result = customers_collection.delete_one({
        "customer_id": customer_id
    })

    if result.deleted_count == 0:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Customer not found."
        )

    return {
        "message": f"Customer {customer_id} deleted successfully."
    }


#============================================================
# 10. GET ALL AVAILABLE CABLE PLANS
# ============================================================

@router.get("/plans/")
def get_all_plans():
    """
    API: GET /customers/plans/

    Retrieves all available cable plans from MongoDB.

    Returns the plan name and its actual price.
    """

    # Fetch all plans, ordered alphabetically.
    plans = plans_collection.find(
        {},
        {"_id": 0, "name": 1, "price": 1}
    ).sort("name", 1)

    # Convert MongoDB cursor into a list.
    plan_list = list(plans)

    return {
        "total_plans": len(plan_list),
        "plans": plan_list
    }
