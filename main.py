# ============================================================
# FILE: main.py
# PURPOSE: Start and configure the FastAPI application
# ============================================================

# ------------------------------------------------------------
# 1. IMPORT REQUIRED LIBRARIES
# ------------------------------------------------------------

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from database import (
    test_database_connection,
    create_database_indexes,
    client
)

from routes.customer_routes import router as customer_router

from services.customer_services import seed_default_plans

from routes.dashboard_routes import router as dashboard_router

from routes.transaction_routes import router as transaction_router

# ------------------------------------------------------------
# 2. APPLICATION STARTUP AND SHUTDOWN
# ------------------------------------------------------------

@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Execute database setup when the backend starts.
    Close the MongoDB connection when it shuts down.
    """

    # Step 1: Verify MongoDB connectivity.
    test_database_connection()

    # Step 2: Create required database indexes.
    create_database_indexes()

    # Step 3: Insert default plans if they do not exist.
    seed_default_plans()

    print("Application startup completed successfully.")

    yield

    # Close the MongoDB connection during shutdown.
    client.close()


# ------------------------------------------------------------
# 3. CREATE FASTAPI APPLICATION
# ------------------------------------------------------------

app = FastAPI(
    title="Customer Management Tool API",
    description="Backend APIs for cable customer management",
    version="1.0.0",
    lifespan=lifespan
)


# ------------------------------------------------------------
# 4. CONFIGURE FRONTEND ACCESS
# ------------------------------------------------------------

# ============================================================
# CORS CONFIGURATION
# PURPOSE: Allow frontend devices on the local network
#          to communicate with the FastAPI backend.
# ============================================================

app.add_middleware(
    CORSMiddleware,

    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",

        # Production frontend accessed through your laptop's LAN IP.
        "http://192.168.1.41:5173"
    ],

    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)


# ------------------------------------------------------------
# 5. REGISTER API ROUTES
# ------------------------------------------------------------

app.include_router(customer_router)
app.include_router(dashboard_router)
app.include_router(transaction_router)


# ------------------------------------------------------------
# 6. ROOT API
# ------------------------------------------------------------

@app.get("/")
def home():
    """
    Check whether the backend application is running.
    """

    return {
        "message": "Customer Management Tool API is running!"
    }
