# Ellatech Inventory Management System (Full-Stack Assessment)

A high-performance, responsive, and robust full-stack inventory management system built for the Ellatech Fullstack Developer Internship Assessment. The application features a fully-validated registration pipeline for users and products, real-time stock management with concurrency guards, and a paginated historical transaction ledger.

---

## 🏗️ System Architecture & Tech Stack

The application is structured as a decoupled monorepo with dedicated directories for the backend services and the frontend client interface.

### 💻 Backend (Python & FastAPI)
* **Framework:** **FastAPI** — High-performance web framework for building modern APIs.
* **Database & ORM:** **SQLite** with **SQLAlchemy 2.x** — Utilizes relational database structures to maintain absolute integrity.
* **Data Validation:** **Pydantic V2** — Leverages strict, type-safe schema definitions for incoming payload verification.

### 🎨 Frontend (React, Vite & Tailwind CSS)
* **Build Tool:** **Vite** — Optimized development tooling for fast-paced Hot Module Replacement (HMR).
* **UI Framework:** **React 18** — Declarative, component-based user interface design.
* **Styling Engine:** **Tailwind CSS v3** — Utility-first styling for a clean, modern, and adaptive dashboard.

---

## 📁 Project Directory Tree

```text
ellatech-assessment/
├── backend/
│   ├── database.py         # SQLAlchemy engine setup & session dependency injection
│   ├── main.py             # FastAPI entry point, routing, & database transactions
│   ├── models.py           # Database tables (Users, Products, TransactionLedger)
│   ├── schemas.py          # Pydantic schemas & custom field validators
│   ├── requirements.txt    # Backend Python package dependencies
│   ├── inventory.db        # Local SQLite database (git-ignored)
│   └── venv/               # Python virtual environment (git-ignored)
├── frontend/
│   ├── src/
│   │   ├── api.js          # API service layer wrapping Fetch requests
│   │   ├── App.jsx         # Primary UI state, form actions, and dashboard view
│   │   ├── index.css       # Tailwind directives and customized styling
│   │   └── main.jsx        # App mounting point with React StrictMode
│   ├── tailwind.config.js  # Tailwind utility configuration
│   ├── vite.config.js      # Vite compilation configurations
│   ├── package.json        # NPM dependencies configuration and script runners
│   └── eslint.config.js    # Linting rules for code consistency
├── .gitignore              # Main repository gitignore
└── README.md               # System setup & architecture notes (This file)

# Ellatech Inventory Management System (Full-Stack Assessment)

A high-performance, responsive, and robust full-stack inventory management system built for the Ellatech Fullstack Developer Internship Assessment. The application features a fully-validated registration pipeline for users and products, real-time stock management with concurrency guards, and a paginated historical transaction ledger.

---

## 🏗️ System Architecture & Tech Stack

The application is structured as a decoupled monorepo with dedicated directories for the backend services and the frontend client interface.

### 💻 Backend (Python & FastAPI)
* **Framework:** **FastAPI** — High-performance web framework for building modern APIs.
* **Database & ORM:** **SQLite** with **SQLAlchemy 2.x** — Utilizes relational database structures to maintain absolute integrity.
* **Data Validation:** **Pydantic V2** — Leverages strict, type-safe schema definitions for incoming payload verification.

### 🎨 Frontend (React, Vite & Tailwind CSS)
* **Build Tool:** **Vite** — Optimized development tooling for fast-paced Hot Module Replacement (HMR).
* **UI Framework:** **React 18** — Declarative, component-based user interface design.
* **Styling Engine:** **Tailwind CSS v3** — Utility-first styling for a clean, modern, and adaptive dashboard.

---

## 📁 Project Directory Tree

```text
ellatech-assessment/
├── backend/
│   ├── database.py         # SQLAlchemy engine setup & session dependency injection
│   ├── main.py             # FastAPI entry point, routing, & database transactions
│   ├── models.py           # Database tables (Users, Products, TransactionLedger)
│   ├── schemas.py          # Pydantic schemas & custom field validators
│   ├── requirements.txt    # Backend Python package dependencies
│   ├── inventory.db        # Local SQLite database (git-ignored)
│   └── venv/               # Python virtual environment (git-ignored)
├── frontend/
│   ├── src/
│   │   ├── api.js          # API service layer wrapping Fetch requests
│   │   ├── App.jsx         # Primary UI state, form actions, and dashboard view
│   │   ├── index.css       # Tailwind directives and customized styling
│   │   └── main.jsx        # App mounting point with React StrictMode
│   ├── tailwind.config.js  # Tailwind utility configuration
│   ├── vite.config.js      # Vite compilation configurations
│   ├── package.json        # NPM dependencies configuration and script runners
│   └── eslint.config.js    # Linting rules for code consistency
├── .gitignore              # Main repository gitignore
└── README.md               # System setup & architecture notes (This file)

# 📝 Architecture & Design Notes

## 1. Database Schema Design

The application employs a relational Entity-Relationship model with three primary tables: `users`, `products`, and `transaction_ledger`.

```text
  [users]                   [products]
  - id (PK)                 - id (PK)
  - name                    - sku (Unique, Indexed) <----\
  - email (Unique, Indexed) - name                        |
                            - price                       | 1-to-Many
                            - quantity                    | (Cascade Delete)
                            - updated_at                  |
                                                           |
                                                     [transaction_ledger]
                                                     - id (PK)
                                                     - product_id (FK)
                                                     - change_amount
                                                     - timestamp
```

**Referential Integrity & Cascading:** The `TransactionLedger` table maintains a Foreign Key pointing to `products.id` with `ondelete="CASCADE"` at the database level. In SQLAlchemy, the relationship is configured with `cascade="all, delete"`. This ensures that if a product is deleted, all historical transactions associated with that product are automatically purged, preventing orphaned records.

**Indexing for Query Optimization:** High-frequency lookups are optimized by placing indexes on `users.email` and `products.sku`. This guarantees O(1) query time complexity when enforcing unique registration constraints.

## 2. API Design & Concurrency

The RESTful API is designed with structured endpoints that enforce strict separation of concerns, reliable state updates, and standard HTTP response codes:

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/users/` | Registers a new user. |
| `POST` | `/api/products/` | Registers a new product with an initial stock. |
| `GET` | `/api/products/` | Fetches all registered products, sorted by the last update timestamp. |
| `POST` | `/api/products/{id}/update-stock/` | Performs atomic stock increments or decrements. |
| `GET` | `/api/transactions/` | Retrieves a paginated transaction ledger. |

### 🛡️ Race Condition Mitigation

In high-concurrency inventory systems, multiple concurrent requests modifying the stock of the same product can lead to incorrect stock balances (race conditions). To guarantee absolute data correctness, the `/update-stock/` endpoint utilizes SQLAlchemy's `.with_for_update()` query modifier:

```python
product = db.query(models.Product).filter(models.Product.id == id).with_for_update().first()
```

This issues a row-level write lock (`SELECT ... FOR UPDATE` in SQL) on the targeted product row. Any concurrent transaction attempting to read or update this row is forced to block until the active transaction either commits or rolls back, preserving mathematical accuracy.

## ⚖️ Technical Trade-offs

**SQLite vs. PostgreSQL**

- **Choice:** SQLite was selected for this assessment to eliminate setup friction for the evaluators and guarantee instant, zero-configuration local portability.
- **Trade-off:** While SQLite is optimal for local development, it utilizes a database-level lock for write operations, which restricts high-throughput write scalability. Since the codebase uses SQLAlchemy as an ORM abstraction, transitioning to a production-ready system like PostgreSQL only requires updating the database connection string in `database.py` without rewriting any core application logic.

**Full-Page Blockers vs. Silent Synchronization**

- **Choice:** Implemented optimistic, silent background data syncing (`silent = true` fetching state) on the frontend.
- **Trade-off:** Rather than freezing the user interface with full-page loading spinners during everyday activities (like stock adjustments), the application performs silent, asynchronous API fetches to update the dashboard. This results in a faster, fluid, and desktop-like user experience, while keeping full-page loading states restricted only to the initial load.

## 🚦 Getting Started (Local Setup Instructions)

### 🔌 1. Backend Service Setup

Navigate into the backend directory:

```bash
cd backend
```

Create a virtual environment and activate it:

```bash
# On Linux/macOS
python3 -m venv venv
source venv/bin/activate

# On Windows
python -m venv venv
venv\Scripts\activate
```

Install the required Python packages:

```bash
pip install -r requirements.txt
```

Launch the hot-reloading Uvicorn server:

```bash
uvicorn main:app --reload
```

The FastAPI backend server will run on **http://127.0.0.1:8000**.

**Interactive API Docs (Swagger):** Visit http://127.0.0.1:8000/docs to test endpoints manually.

### 🎨 2. Frontend Client Setup

Open a new terminal window, navigate back to the project root, and enter the frontend directory:

```bash
cd frontend
```

Install the required npm packages:

```bash
npm install
```

Start the Vite local development server:

```bash
npm run dev
```

The React application will launch locally at **http://localhost:5173**.

## 🔒 Input Validation Guardrails

To protect the application's data integrity, defensive validation checks are enforced on both the client interface and the API server:

### 👤 User Validation

- **Double-Layer Localized Validation:** Standard validation layers are extended using localized Unicode patterns (`\u1200-\u137F`) to fully support Amharic scripts on both the frontend and backend. This allows proper local registrations (e.g., "አይነኩሉ ሞላ") while blocking invalid symbols or numerical digits.
- **Structural Checks:** Input names are validated to ensure they contain at least two distinct words (representing a first name and a last/father's name) to maintain a complete database registry.

### 📦 Product Validation

- **SKU Code Sanitization:** SKUs are trimmed, converted to uppercase, and checked against a regular expression allowing only uppercase letters, numbers, hyphens (`-`), or underscores (`_`).
- **Price Bounds:** Validates that the price is a positive floating-point number strictly greater than 0 (`price > 0`).
- **Negative Stock Prevention:** The backend models reject negative stock values. To improve user feedback, the frontend intercepts subtraction actions and blocks execution before hitting the API if the reduction would drop current quantity levels below zero:

```javascript
if (!isAdding && product.quantity - amount < 0) {
  triggerError(`Cannot reduce stock below zero!`);
  return;
}
```

## 📈 Future Scaling Considerations (Production Readiness)

If given more development time, the following features would be implemented to elevate the project to enterprise standards:

- **User Authentication & RBAC:** Integrate OAuth2 with JWT tokens to secure the endpoints. Define Role-Based Access Control (RBAC) so that only warehouse administrators have write access for registrations and updates, while staff accounts are restricted to read-only dashboard access.
- **Comprehensive Testing Suite:** Author backend integration tests with `pytest` (mocking the DB session) and frontend UI component tests utilizing Vitest and React Testing Library.
- **Audit Trail Expansion:** Extend the `TransactionLedger` table to associate each stock transaction with the specific `user_id` of the clerk who authorized the change, enabling complete operational compliance auditing.
