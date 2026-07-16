from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime
from database import Base

# 1. User Table
class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)  # Full name of the registered user
    email = Column(String, unique=True, index=True, nullable=False)  # Unique email address

# 2. Product Table
class Product(Base):
    __tablename__ = "products"

    id = Column(Integer, primary_key=True, index=True)
    sku = Column(String, unique=True, index=True, nullable=False)  # Unique Stock Keeping Unit (SKU)
    name = Column(String, nullable=False)  # Name of the product
    price = Column(Float, nullable=False)  # Unit price of the product
    quantity = Column(Integer, default=0, nullable=False)  # Current stock level
    
    # Automatically updates the timestamp whenever the row is modified
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    # Relationship linking to transaction history (cascades delete if product is removed)
    transactions = relationship("TransactionLedger", back_populates="product", cascade="all, delete")

# 3. Transaction Ledger Table (Logs stock history changes)
class TransactionLedger(Base):
    __tablename__ = "transaction_ledger"

    id = Column(Integer, primary_key=True, index=True)
    product_id = Column(Integer, ForeignKey("products.id", ondelete="CASCADE"), nullable=False)
    change_amount = Column(Integer, nullable=False)  # Quantity changed (e.g., +10 for addition, -5 for deduction)
    timestamp = Column(DateTime, default=datetime.utcnow, nullable=False)  # Exact timestamp of transaction

    # Relationship linking back to the Product model
    product = relationship("Product", back_populates="transactions")