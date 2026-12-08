# ------------------------------------
# TRANSACTION SERVICES
# ------------------------------------

from datetime import datetime, date

from database import customers_collection, transactions_collection


# ------------------------------------
# CALCULATE TRANSACTION TOTALS
# ------------------------------------

def calculate_transaction_totals(transaction):
    """
    Calculates received amount, balance and payment status
    from the individual receipt entries.
    """

    receipts = transaction.get("receipts", [])

    amount_received = sum(
        float(receipt["amount"])
        for receipt in receipts
    )

    bill_amount = float(transaction.get("bill_amount", 0))

    balance_due = max(0, bill_amount - amount_received)

    if balance_due == 0:
        payment_status = "Paid"
    elif amount_received > 0:
        payment_status = "Partial"
    else:
        payment_status = "Pending"

    return {
        "amount_received": amount_received,
        "balance_due": balance_due,
        "payment_status": payment_status
    }


# ------------------------------------
# CREATE MONTHLY TRANSACTION
# ------------------------------------

def create_monthly_transaction(customer_id, billing_month):
    """
    Creates one monthly transaction for a customer.
    """

    customer = customers_collection.find_one(
        {"customer_id": customer_id}
    )

    if not customer:
        raise ValueError("Customer not found.")

    billing = customer.get("billing", {})

    bill_amount = float(billing.get("bill_amount", 0))

    existing_transaction = transactions_collection.find_one({
        "customer_id": customer_id,
        "billing_month": billing_month
    })

    if existing_transaction:
        return existing_transaction

    transaction = {
        "customer_id": customer_id,
        "customer_name": customer.get("name", ""),
        "billing_month": billing_month,
        "bill_amount": bill_amount,
        "receipts": [],
        "amount_received": 0,
        "balance_due": bill_amount,
        "payment_status": "Pending",
        "created_at": datetime.utcnow()
    }

    transactions_collection.insert_one(transaction)

    return transaction


# ------------------------------------
# ADD PAYMENT ENTRY
# ------------------------------------

def add_payment_entry(customer_id, billing_month, payment_date, amount):
    """
    Adds an individual payment to a monthly transaction.
    """

    if amount <= 0:
        raise ValueError("Payment amount must be greater than zero.")

    transaction = create_monthly_transaction(
        customer_id,
        billing_month
    )

    totals = calculate_transaction_totals(transaction)

    if amount > totals["balance_due"]:
        raise ValueError(
            f"Payment exceeds the remaining balance of ₹{totals['balance_due']:.2f}."
        )

    receipt = {
        "date": payment_date,
        "amount": float(amount)
    }

    receipts = transaction.get("receipts", []) + [receipt]

    updated_transaction = {
        "receipts": receipts
    }

    updated_transaction.update(
        calculate_transaction_totals({
            "bill_amount": transaction["bill_amount"],
            "receipts": receipts
        })
    )

    transactions_collection.update_one(
        {"_id": transaction["_id"]},
        {"$set": updated_transaction}
    )

    return transactions_collection.find_one(
        {"_id": transaction["_id"]}
    )


# ------------------------------------
# GET CUSTOMER TRANSACTIONS
# ------------------------------------

def get_customer_transactions(customer_id):
    """
    Retrieves all monthly transactions for a customer.
    """

    return list(
        transactions_collection.find(
            {"customer_id": customer_id},
            {"_id": 0}
        ).sort("billing_month", -1)
    )


# ------------------------------------
# FORMAT TRANSACTION RESPONSE
# ------------------------------------

def format_transaction(transaction):
    """
    Converts MongoDB transaction data into JSON-safe data.
    """

    if not transaction:
        return None

    return {
        "customer_id": transaction["customer_id"],
        "customer_name": transaction["customer_name"],
        "billing_month": transaction["billing_month"],
        "bill_amount": transaction["bill_amount"],
        "receipts": transaction.get("receipts", []),
        "amount_received": transaction["amount_received"],
        "balance_due": transaction["balance_due"],
        "payment_status": transaction["payment_status"]
    }

# ------------------------------------
# EDIT PAYMENT ENTRY
# ------------------------------------

def edit_payment_entry(
    customer_id,
    billing_month,
    receipt_index,
    payment_date,
    amount
):
    """
    Updates an existing receipt and recalculates monthly totals.
    """

    if amount <= 0:
        raise ValueError("Payment amount must be greater than zero.")

    transaction = transactions_collection.find_one({
        "customer_id": customer_id,
        "billing_month": billing_month
    })

    if not transaction:
        raise ValueError("Monthly transaction not found.")

    receipts = transaction.get("receipts", [])

    if receipt_index < 0 or receipt_index >= len(receipts):
        raise ValueError("Payment entry not found.")

    # Replace the selected receipt
    receipts[receipt_index] = {
        "date": payment_date,
        "amount": float(amount)
    }

    # Recalculate totals
    totals = calculate_transaction_totals({
        "bill_amount": transaction["bill_amount"],
        "receipts": receipts
    })

    if totals["amount_received"] > transaction["bill_amount"]:
        raise ValueError("Total payments cannot exceed the monthly bill.")

    transactions_collection.update_one(
        {"_id": transaction["_id"]},
        {
            "$set": {
                "receipts": receipts,
                **totals
            }
        }
    )

    return transactions_collection.find_one({
        "_id": transaction["_id"]
    })


# ------------------------------------
# DELETE PAYMENT ENTRY
# ------------------------------------

def delete_payment_entry(
    customer_id,
    billing_month,
    receipt_index
):
    """
    Deletes one receipt and recalculates monthly totals.
    """

    transaction = transactions_collection.find_one({
        "customer_id": customer_id,
        "billing_month": billing_month
    })

    if not transaction:
        raise ValueError("Monthly transaction not found.")

    receipts = transaction.get("receipts", [])

    if receipt_index < 0 or receipt_index >= len(receipts):
        raise ValueError("Payment entry not found.")

    # Remove the selected receipt
    receipts.pop(receipt_index)

    # Recalculate totals
    totals = calculate_transaction_totals({
        "bill_amount": transaction["bill_amount"],
        "receipts": receipts
    })

    transactions_collection.update_one(
        {"_id": transaction["_id"]},
        {
            "$set": {
                "receipts": receipts,
                **totals
            }
        }
    )

    return transactions_collection.find_one({
        "_id": transaction["_id"]
    })