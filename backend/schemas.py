from pydantic import BaseModel, Field, EmailStr, field_validator
from datetime import datetime
from typing import Optional
import re

# ==================== USER SCHEMAS ====================

class UserCreate(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=100, description="The full name of the user")
    email: EmailStr = Field(..., description="A valid email address")

    @field_validator('full_name')
    @classmethod
    def validate_full_name(cls, value: str) -> str:
        # ስሙን ከዳርና ዳር ማጽዳት (Trim)
        cleaned_value = value.strip()
        
        # 1. ስም ውስጥ ፊደላትና ባዶ ቦታ (spaces) ብቻ መኖራቸውን ማረጋገጥ (ቁጥሮችንና ልዩ ምልክቶችን ይከለክላል)
        # Amharic Unicode (\u1200-\u137F) ጨምረንበታል
        if not re.match(r"^[a-zA-Z\s\u1200-\u137F]+$", cleaned_value):
            raise ValueError("Full name must only contain letters and spaces.")
        
        # 2. ቢያንስ 2 ቃላት (የመጀመሪያና የአባት ስም) መኖራቸውን ማረጋገጥ
        if len(cleaned_value.split()) < 2:
            raise ValueError("Please provide both your first and last name.")
            
        return cleaned_value

class UserResponse(BaseModel):
    id: int
    name: str  
    email: str

    class Config:
        orm_mode = True
        from_attributes = True


# ==================== PRODUCT SCHEMAS ====================

class ProductCreate(BaseModel):
    sku: str = Field(..., min_length=3, max_length=50, description="Unique Stock Keeping Unit (SKU) code")
    name: str = Field(..., min_length=2, max_length=100, description="The name of the product")
    price: float = Field(..., gt=0, description="Product price must be greater than zero")
    initial_quantity: int = Field(..., ge=0, description="Initial stock level cannot be negative")

    @field_validator('sku')
    @classmethod
    def validate_sku(cls, value: str) -> str:
        # SKU በባዶ ቦታ ብቻ እንዳይሞላ እና አልፋኑሜሪክ (ፊደል፣ ቁጥር፣ ሰረዝ) እንዲሆን መቆጣጠር
        cleaned_sku = value.strip().upper()
        if not re.match(r"^[A-Z0-9_-]+$", cleaned_sku):
            raise ValueError("SKU must contain only letters, numbers, hyphens, or underscores.")
        return cleaned_sku

    @field_validator('name')
    @classmethod
    def validate_product_name(cls, value: str) -> str:
        cleaned_name = value.strip()
        if len(cleaned_name) < 2:
            raise ValueError("Product name must be at least 2 characters long.")
        return cleaned_name

class ProductResponse(BaseModel):
    id: int
    sku: str
    name: str
    price: float
    quantity: int
    updated_at: datetime  

    class Config:
        orm_mode = True
        from_attributes = True


# ==================== STOCK UPDATE SCHEMA ====================

class StockUpdateRequest(BaseModel):
    change_amount: int = Field(..., description="Amount of stock to change (positive to add, negative to reduce)")

    @field_validator('change_amount')
    @classmethod
    def validate_change_amount(cls, value: int) -> int:
        # 0 ያልሆነ ቁጥር መሆኑን ማረጋገጥ
        if value == 0:
            raise ValueError("Stock change amount cannot be zero.")
        return value