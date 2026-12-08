
# ============================================================
# FILE: database.py
# PURPOSE: Connect the FastAPI backend to MongoDB Atlas
# ============================================================

# ------------------------------------------------------------
# 1. IMPORT REQUIRED LIBRARIES
# ------------------------------------------------------------

import os
from pathlib import Path

from dotenv import load_dotenv
from pymongo import MongoClient


# ------------------------------------------------------------
# 2. LOAD ENVIRONMENT VARIABLES
# ------------------------------------------------------------

# Locate the .env file in the same directory as this Python file.
BASE_DIR = Path(__file__).resolve().parent

load_dotenv(BASE_DIR / ".env")


# ------------------------------------------------------------
# 3. READ DATABASE CONFIGURATION
# ------------------------------------------------------------

# Read the MongoDB connection string from the .env file.
MONGODB_URI = os.getenv("MONGODB_URI")

# Define the database name.
DATABASE_NAME = os.getenv(
    "MONGODB_DB_NAME",
    "cable_customer_management"
)

# Stop execution if the connection string is missing.
if not MONGODB_URI:
    raise ValueError(
        "MONGODB_URI is missing. Please check your .env file."
    )


# ------------------------------------------------------------
# 4. CREATE MONGODB CLIENT
# ------------------------------------------------------------

# Create a client that manages communication with MongoDB.
# The timeout prevents the application from waiting indefinitely.
client = MongoClient(
    MONGODB_URI,
    serverSelectionTimeoutMS=5000
)


# ------------------------------------------------------------
# 5. SELECT DATABASE
# ------------------------------------------------------------

# Access the database.
# MongoDB creates it when we first store data in it.
db = client[DATABASE_NAME]


# ------------------------------------------------------------
# 6. DEFINE DATABASE COLLECTIONS
# ------------------------------------------------------------

# Customers: Stores customer information and plan details.
customers_collection = db["customers"]

# Payments: Stores individual payment transactions.
payments_collection = db["payments"]

# Plans: Stores available cable subscription plans.
plans_collection = db["plans"]

transactions_collection = db["transactions"]


# ------------------------------------------------------------
# 7. TEST DATABASE CONNECTION
# ------------------------------------------------------------

def test_database_connection():
    """
    Check whether the application can communicate with MongoDB.

    Returns:
        True if the connection succeeds.
        Raises an exception if the connection fails.
    """

    # Send a ping command to the MongoDB server.
    client.admin.command("ping")

    print("MongoDB Connected Successfully!")

    return True
# ------------------------------------------------------------
# 8. CREATE DATABASE INDEXES
# ------------------------------------------------------------


# ============================================================
# DATABASE INDEXES
# PURPOSE:
# 1. Prevent duplicate customer IDs.
# 2. Prevent duplicate phone numbers.
# 3. Prevent duplicate STB numbers.
# 4. Prevent duplicate plan names.
# ============================================================

def create_database_indexes():

    # --------------------------------------------------------
    # CUSTOMER COLLECTION INDEXES
    # --------------------------------------------------------

    # Every customer must have a unique customer ID.
    customers_collection.create_index(
        "customer_id",
        unique=True
    )

    # Every customer must have a unique phone number.
    customers_collection.create_index(
        "phone",
        unique=True
    )

    # STB numbers must be unique.
    # Partial index allows older records without STB numbers
    # to remain in the database during our transition.
    customers_collection.create_index(
        "stb_number",
        unique=True,
        partialFilterExpression={
            "stb_number": {"$type": "string"}
        }
    )

    # --------------------------------------------------------
    # PLAN COLLECTION INDEXES
    # --------------------------------------------------------

    # Every cable plan must have a unique name.
    plans_collection.create_index(
        "name",
        unique=True
    )

    print("MongoDB indexes created successfully.")

    # ------------------------------------
    # PAYMENT COLLECTION INDEXES
    # ------------------------------------

    # Helps retrieve payments belonging to a customer
    payments_collection.create_index(
        [("customer_id", 1)]
    )

    # Helps calculate daily and monthly collections efficiently
    payments_collection.create_index(
        [("payment_date", 1)]
    )
