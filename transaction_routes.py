# ------------------------------------
# TRANSACTION ROUTES
# ------------------------------------

from datetime import date
from fastapi import APIRouter, HTTPException

from services.transaction_services import (
    add_payment_entry,
    get_customer_transactions,
    format_transaction,
    edit_payment_entry,
    delete_payment_entry
)

router = APIRouter(
    prefix="/transactions",
    tags=["Transactions"]
)


# ------------------------------------
# GET CUSTOMER MONTHLY TRANSACTIONS
# ------------------------------------

@router.get("/{customer_id}")
def get_transactions(customer_id: str):

    transactions = get_customer_transactions(customer_id)

    return {
        "customer_id": customer_id,
        "total_transactions": len(transactions),
        "transactions": [
            format_transaction(transaction)
            for transaction in transactions
        ]
    }


# ------------------------------------
# ADD PAYMENT ENTRY
# ------------------------------------

@router.post("/{customer_id}/{billing_month}/payments")
def add_payment(
    customer_id: str,
    billing_month: str,
    payment_date: date,
    amount: float
):

    try:
        if len(billing_month) != 7 or billing_month[4] != "-":
            raise ValueError("Billing month must use YYYY-MM format.")

        if payment_date.strftime("%Y-%m") != billing_month:
            raise ValueError(
                "Payment date must belong to the selected billing month."
            )

        transaction = add_payment_entry(
            customer_id,
            billing_month,
            payment_date.isoformat(),
            amount
        )

        return {
            "message": "Payment recorded successfully.",
            "transaction": format_transaction(transaction)
        }

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

# ------------------------------------
# EDIT PAYMENT ENTRY
# ------------------------------------

@router.put("/{customer_id}/{billing_month}/payments/{receipt_index}")
def edit_payment(
    customer_id: str,
    billing_month: str,
    receipt_index: int,
    payment_date: date,
    amount: float
):
    try:
        if receipt_index < 0:
            raise ValueError("Invalid payment entry.")

        if len(billing_month) != 7 or billing_month[4] != "-":
            raise ValueError("Billing month must use YYYY-MM format.")

        if payment_date.strftime("%Y-%m") != billing_month:
            raise ValueError("Payment date must belong to the selected month.")

        transaction = edit_payment_entry(
            customer_id,
            billing_month,
            receipt_index,
            payment_date.isoformat(),
            amount
        )

        return {
            "message": "Payment updated successfully.",
            "transaction": format_transaction(transaction)
        }

    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))

# ------------------------------------
# EDIT PAYMENT ENTRY
# ------------------------------------

@router.put("/{customer_id}/{billing_month}/payments/{receipt_index}")
def edit_payment(
    customer_id: str,
    billing_month: str,
    receipt_index: int,
    payment_date: date,
    amount: float
):
    try:
        if receipt_index < 0:
            raise ValueError("Invalid payment entry.")

        if len(billing_month) != 7 or billing_month[4] != "-":
            raise ValueError("Billing month must use YYYY-MM format.")

        if payment_date.strftime("%Y-%m") != billing_month:
            raise ValueError("Payment date must belong to the selected month.")

        transaction = edit_payment_entry(
            customer_id,
            billing_month,
            receipt_index,
            payment_date.isoformat(),
            amount
        )

        return {
            "message": "Payment updated successfully.",
            "transaction": format_transaction(transaction)
        }

    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))

# ------------------------------------
# DELETE PAYMENT ENTRY
# ------------------------------------

@router.delete("/{customer_id}/{billing_month}/payments/{receipt_index}")
def delete_payment(
    customer_id: str,
    billing_month: str,
    receipt_index: int
):
    try:
        if receipt_index < 0:
            raise ValueError("Invalid payment entry.")

        transaction = delete_payment_entry(
            customer_id,
            billing_month,
            receipt_index
        )

        return {
            "message": "Payment deleted successfully.",
            "transaction": format_transaction(transaction)
        }

    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))