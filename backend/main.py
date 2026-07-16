from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from sqlalchemy import desc
from typing import List

import models
import schemas
from database import engine, get_db

# Initialize database tables on startup
models.Base.metadata.create_all(bind=engine)

app = FastAPI(title="Ellatech Inventory Management API")

# Configure CORS to allow seamless frontend-backend communication
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# -------------------- 1. USER REGISTRATION --------------------
@app.post("/api/users/", response_model=schemas.UserResponse, status_code=status.HTTP_201_CREATED)
def register_user(user_data: schemas.UserCreate, db: Session = Depends(get_db)):
    # Verify email uniqueness
    db_user = db.query(models.User).filter(models.User.email == user_data.email).first()
    if db_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, 
            detail="This email address is already registered."
        )
    
    new_user = models.User(name=user_data.full_name, email=user_data.email)
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return new_user


# -------------------- 2. PRODUCT REGISTRATION --------------------
@app.post("/api/products/", response_model=schemas.ProductResponse, status_code=status.HTTP_201_CREATED)
def register_product(product_data: schemas.ProductCreate, db: Session = Depends(get_db)):
    # Verify SKU uniqueness
    db_product = db.query(models.Product).filter(models.Product.sku == product_data.sku).first()
    if db_product:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, 
            detail="A product with this SKU already exists."
        )
    
    new_product = models.Product(
        sku=product_data.sku,
        name=product_data.name,
        price=product_data.price,
        quantity=product_data.initial_quantity
    )
    db.add(new_product)
    db.commit()
    db.refresh(new_product)
    return new_product


# -------------------- 3. PRODUCT DASHBOARD (GET PRODUCTS) --------------------
@app.get("/api/products/", response_model=List[schemas.ProductResponse])
def get_products(db: Session = Depends(get_db)):
    # Return all products ordered by the latest update timestamp
    return db.query(models.Product).order_by(desc(models.Product.updated_at)).all()


# -------------------- 4. INVENTORY MANAGEMENT (STOCK UPDATE) --------------------
@app.post("/api/products/{id}/update-stock/", response_model=schemas.ProductResponse)
def update_stock(id: int, payload: schemas.StockUpdateRequest, db: Session = Depends(get_db)):
    # Use 'with_for_update()' to acquire a row-level lock and prevent race conditions
    product = db.query(models.Product).filter(models.Product.id == id).with_for_update().first()
    
    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, 
            detail="Product not found in the system."
        )
    
    new_quantity = product.quantity + payload.change_amount
    
    # Validation rule: Stock level must not fall below zero
    if new_quantity < 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, 
            detail=f"Transaction denied. Stock level cannot fall below zero. Current stock is {product.quantity}."
        )
    
    # Apply stock update
    product.quantity = new_quantity
    
    # Log the action in the transaction ledger history
    ledger_entry = models.TransactionLedger(
        product_id=product.id,
        change_amount=payload.change_amount
    )
    
    db.add(ledger_entry)
    db.commit()
    db.refresh(product)
    
    return product


# -------------------- 5. TRANSACTION LEDGER (PAGINATED LIST) --------------------
@app.get("/api/transactions/")
def get_transactions(page: int = 1, page_size: int = 10, db: Session = Depends(get_db)):
    # Validate pagination parameters
    if page < 1 or page_size < 1:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, 
            detail="Page and page_size parameters must be greater than or equal to 1."
        )
        
    offset = (page - 1) * page_size
    total_records = db.query(models.TransactionLedger).count()
    
    transactions = db.query(models.TransactionLedger)\
        .order_by(desc(models.TransactionLedger.timestamp))\
        .offset(offset)\
        .limit(page_size)\
        .all()
        
    return {
        "total": total_records,
        "page": page,
        "page_size": page_size,
        "total_pages": (total_records + page_size - 1) // page_size,
        "results": [
            {
                "id": t.id,
                "product_id": t.product_id,
                "sku": t.product.sku if t.product else "N/A",
                "product_name": t.product.name if t.product else "N/A",
                "change_amount": t.change_amount,
                "transaction_type": "ADD" if t.change_amount > 0 else "REDUCE",
                "timestamp": t.timestamp
            } for t in transactions
        ]
    }