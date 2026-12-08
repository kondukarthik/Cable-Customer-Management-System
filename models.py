
# ============================================================
# FILE: models.py
# PURPOSE: Define and validate customer information
# ============================================================

# ------------------------------------------------------------
# 1. IMPORT REQUIRED LIBRARIES
# ------------------------------------------------------------

from datetime import date
from typing import Literal

from pydantic import BaseModel, Field, ConfigDict, field_validator


# ------------------------------------------------------------
# 2. DEFINE ALLOWED CUSTOMER OPTIONS
# ------------------------------------------------------------

# Supported subscription durations.
PlanTenure = Literal[
    "1 Month",
    "3 Months",
    "6 Months",
    "12 Months"
]


# ------------------------------------------------------------
# 3. COMMON CUSTOMER VALIDATION
# ------------------------------------------------------------

class CustomerBase(BaseModel):
    """
    Fields shared by customer creation and updating.
    """

    model_config = ConfigDict(
        extra="forbid",
        str_strip_whitespace=True
    )

    # Customer's full name.
    name: str = Field(
        min_length=2,
        max_length=100
    )

    # Customer's 10-digit mobile number.
    phone: str = Field(
        pattern=r"^[0-9]{10}$"
    )

    # Unique Set-Top Box number.
    stb_number: str = Field(
        min_length=1,
        max_length=50
    )

    # Selected subscription plan.
    plan: str = Field(
        min_length=2,
        max_length=100
    )

    # Subscription duration.
    tenure: PlanTenure = "1 Month"

    # Subscription starting date.
    start_date: date

    # Amount received so far from the customer.
    amount_paid: float = Field(
        default=0,
        ge=0,
        description="Cumulative amount paid by customer"
    )

    # --------------------------------------------------------
    # 3A. VALIDATE CUSTOMER NAME
    # --------------------------------------------------------

    @field_validator("name")
    @classmethod
    def validate_name(cls, value):

        if not value.strip():
            raise ValueError("Customer name cannot be empty")

        if not any(character.isalpha() for character in value):
            raise ValueError("Enter a valid customer name")

        return value.strip()

    # --------------------------------------------------------
    # 3B. VALIDATE PHONE NUMBER
    # --------------------------------------------------------

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, value):

        if not value.isdigit() or len(value) != 10:
            raise ValueError("Enter a valid 10-digit phone number")

        return value

    # --------------------------------------------------------
    # 3C. VALIDATE STB NUMBER
    # --------------------------------------------------------

    @field_validator("stb_number")
    @classmethod
    def validate_stb_number(cls, value):

        if not value.strip():
            raise ValueError("STB number cannot be empty")

        return value.strip().upper()


# ------------------------------------------------------------
# 4. CUSTOMER CREATION MODEL
# ------------------------------------------------------------

class CustomerCreate(CustomerBase):
    """
    Used when adding a new customer.

    Customer ID, bill amount, balance and payment status
    are calculated by the backend.
    """
    pass


# ------------------------------------------------------------
# 5. CUSTOMER UPDATE MODEL
# ------------------------------------------------------------

class CustomerUpdate(BaseModel):
    """
    Used when editing existing customer information.

    Only supplied fields will be updated.
    """

    model_config = ConfigDict(
        extra="forbid",
        str_strip_whitespace=True
    )

    name: str | None = Field(
        default=None,
        min_length=2,
        max_length=100
    )

    phone: str | None = Field(
        default=None,
        pattern=r"^[0-9]{10}$"
    )

    stb_number: str | None = Field(
        default=None,
        min_length=1,
        max_length=50
    )

    plan: str | None = Field(
        default=None,
        min_length=2,
        max_length=100
    )

    tenure: PlanTenure | None = None

    start_date: date | None = None

    amount_paid: float | None = Field(
        default=None,
        ge=0
    )

    # --------------------------------------------------------
    # 5A. VALIDATE UPDATED PHONE NUMBER
    # --------------------------------------------------------

    @field_validator("phone")
    @classmethod
    def validate_updated_phone(cls, value):

        if value is not None:
            if not value.isdigit() or len(value) != 10:
                raise ValueError("Enter a valid phone number")

        return value

    # --------------------------------------------------------
    # 5B. VALIDATE UPDATED STB NUMBER
    # --------------------------------------------------------

    @field_validator("stb_number")
    @classmethod
    def validate_updated_stb(cls, value):

        if value is not None:
            if not value.strip():
                raise ValueError("STB number cannot be empty")

            return value.strip().upper()

        return value

    # --------------------------------------------------------
    # 5C. VALIDATE UPDATED CUSTOMER NAME
    # --------------------------------------------------------

    @field_validator("name")
    @classmethod
    def validate_updated_name(cls, value):

        if value is not None:
            if not value.strip() or not any(c.isalpha() for c in value):
                raise ValueError("Enter a valid customer name")

        return value

# ------------------------------------
# PAYMENT MODELS
# ------------------------------------

# Supported payment methods
PaymentMethod = Literal["Cash", "UPI"]


class PaymentCreate(BaseModel):
    """
    Validates payment details submitted by the operator.
    """

    amount: float = Field(
        gt=0,
        description="Payment amount must be greater than zero"
    )

    payment_method: PaymentMethod

    model_config = ConfigDict(extra="forbid")