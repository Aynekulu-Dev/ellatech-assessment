from pydantic import BaseModel, Field, EmailStr
from datetime import datetime
from typing import Optional

# ==================== USER SCHEMAS ====================

# Schema for incoming user registration request payload
class UserCreate(BaseModel):
    full_name: str = Field(..., min_length=2, description="The full name of the user")
    email: EmailStr = Field(..., description="A valid email address")

# Schema for returning registered user details to the frontend
class UserResponse(BaseModel):
    id: int
    name: str  # Maps directly to the 'name' field in the database
    email: str

    class Config:
        orm_mode = True
        from_attributes = True


# ==================== PRODUCT SCHEMAS ====================

# Schema for incoming product registration request payload
class ProductCreate(BaseModel):
    sku: str = Field(..., min_length=3, description="Unique Stock Keeping Unit (SKU) code")
    name: str = Field(..., min_length=2, description="The name of the product")
    price: float = Field(..., gt=0, description="Product price must be greater than zero")
    initial_quantity: int = Field(..., ge=0, description="Initial stock level cannot be negative")

# Schema for returning product details to the frontend
class ProductResponse(BaseModel):
    id: int
    sku: str
    name: str
    price: float
    quantity: int
    updated_at: datetime  # Timestamp showing the last update

    class Config:
        orm_mode = True
        from_attributes = True


# ==================== STOCK UPDATE SCHEMA ====================

# Schema for incoming stock change requests (+ to add, - to reduce)
class StockUpdateRequest(BaseModel):
    change_amount: int = Field(..., description="Amount of stock to change (positive to add, negative to reduce)")