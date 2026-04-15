# BSCom Energy ERP — Phase 1 Product Document

**Product Name:** BSCom Energy ERP
**Version:** 1.0 (Phase 1)
**Date:** 2 April 2026
**Product Type:** Fuel & Energy Distribution ERP
**Client:** BSCom Energy

---

## Table of Contents

1. [Product Overview](#1-product-overview)
2. [Foundational System Layers](#2-foundational-system-layers)
3. [Core ERP Modules](#3-core-erp-modules)
4. [Module Breakdown](#4-module-breakdown)
5. [Special Features](#5-special-features)
6. [High-Level System Architecture](#6-high-level-system-architecture)
7. [Brand Identity](#7-brand-identity)
8. [Technical Stack](#8-technical-stack)

---

## 1. Product Overview

### What This Is

BSCom Energy ERP is a **Fuel & Energy Distribution ERP** purpose-built for petroleum trading, fuel station operations, bulk distribution, and logistics management. It is not a generic ERP — it is designed around the realities of fuel distribution: batch purchasing, transit losses, pump meter readings, daily stock reconciliation, and multi-unit P&L tracking.

### Industry Context

This system addresses the same domain as:

- Odoo Petroleum ERP
- Petrosoft
- Fuelmatics

### Core Value Proposition

- Centralized control across 5 independent business units
- Real-time inventory reconciliation with daily stock control
- Batch-level cost and profit tracking
- Consolidated executive reporting with unit-level P&L

---

## 2. Foundational System Layers

Before any module, the ERP is built on **five foundational system layers** that underpin all operations.

### 2.1 Organization Structure Layer

BSCom Energy operates as a multi-business-unit company:

```
BSCom Energy
├── Logistics Unit
├── Trading Unit
├── Peddling Unit
├── Filling Station Unit
└── Lubricant Unit
```

**Each business unit must have:**

| Capability              | Description                                      |
|-------------------------|--------------------------------------------------|
| Independent operations  | Own workflows, own staff assignments              |
| Independent inventory   | Own stock, own batches, own daily stock control    |
| Independent expenses    | Own cost centres, own expense tracking             |
| Independent P&L         | Own revenue, costs, and profit/loss statements     |

**Consolidated view:** The Managing Director sees a unified report across all units.

**Architectural requirement:** **Multi-Business-Unit Architecture** — every transaction, stock movement, sale, and expense must be scoped to a business unit.

---

### 2.2 Product System

Products fall into three categories:

| Category       | Products                                          |
|----------------|---------------------------------------------------|
| Fuel Products  | AGO (Diesel), LPG Gas                             |
| Accessories    | LPG accessories, mechanical accessories            |
| Consumables    | Tires, lubricants, operational consumables          |

**Product requirements:**

- Variable pricing (prices change per batch, per period)
- Batch purchases (each purchase is a distinct batch with its own cost)
- Quantity tracking (real-time stock levels per product)
- Cost tracking (per-batch purchase cost)
- Margin tracking (revenue vs. cost at batch level)

---

### 2.3 Inventory Method

Inventory operates on a **daily stock control** methodology:

```
  Opening Stock
+ Receipts
- Sales
─────────────
= Book Stock

vs.

  Physical Stock

─────────────
= Variance (Shortage / Overage)
```

**Rules:**

- Calculated **daily** for each product in each business unit
- Tracked **cumulatively** to identify trends over time
- Variances must be flagged and monitored

---

### 2.4 Financial Tracking

The ERP must track the following financial data points:

| Data Point      | Description                                |
|-----------------|--------------------------------------------|
| Revenue         | Income from all sales channels              |
| Expenses        | Operating costs per business unit            |
| Purchase costs  | Cost of goods acquired (per batch)           |
| Payments        | Outflows to suppliers and operational costs  |
| Deposits        | Bank lodgements from sales                   |
| Profit margins  | Calculated at batch, product, and unit level  |

All financial data feeds into **P&L reporting** at both unit and consolidated level.

---

### 2.5 Logistics Layer

Physical movement of goods is tracked through:

| Entity     | Purpose                                         |
|------------|--------------------------------------------------|
| Trucks     | Vehicles used for product transport               |
| Drivers    | Personnel assigned to trucks                      |
| Routes     | Origin-destination paths (e.g., Warri to Kano)    |
| Deliveries | Completed product movements linked to inventory    |

**Key linkage:** Every logistics movement must update inventory (receipts at destination, dispatches at origin, transit losses in between).

---

## 3. Core ERP Modules

The ERP comprises **9 major modules**:

| #  | Module                              | Scope                                        |
|----|-------------------------------------|----------------------------------------------|
| 1  | User & Access Management            | Authentication, roles, permissions, unit access |
| 2  | Business Unit Management            | Unit config, unit dashboards, unit-level ops   |
| 3  | Product & Inventory Management      | Catalog, batching, stock ledger, daily control |
| 4  | Sales Management                    | Pump sales, customer sales, lodgements         |
| 5  | Procurement & Supplier Management   | Memos, purchase orders, supplier tracking      |
| 6  | Logistics & Fleet Management        | Fleet, trips, delivery tracking                |
| 7  | Customer Management                 | Profiles, categories, transaction history      |
| 8  | Financial Management                | Expenses, payments, allocations                |
| 9  | Reporting & Analytics               | Inventory, sales, P&L, executive dashboard     |

---

## 4. Module Breakdown

### Module 1 — User & Access Management

**Purpose:** Control who can access the system and what they can do.

#### Backend Entities

| Table                 | Purpose                              |
|-----------------------|--------------------------------------|
| `users`               | System users                         |
| `roles`               | Role definitions                     |
| `permissions`         | Granular permission entries           |
| `business_units`      | Available business units              |
| `user_business_unit`  | Maps users to their assigned units    |

#### Features

- Login / authentication
- Role-based access control (RBAC)
- Department/business-unit-scoped access

#### Roles

| Role               | Access Level                                      |
|--------------------|---------------------------------------------------|
| Admin              | Full system access                                |
| COO                | Operational oversight across units                 |
| Warehouse Officer  | Inventory and stock operations                     |
| Sales Officer      | Sales entry and customer management                |
| Fleet Manager      | Logistics and fleet operations                     |
| Accountant         | Financial management and reporting                 |
| Managing Director  | Consolidated reports, executive dashboard           |

#### Frontend Pages

- Login
- User management (CRUD)
- Role management (CRUD)
- Business unit assignment

---

### Module 2 — Business Unit Management

**Purpose:** Configure and operate the 5 business arms independently.

#### Backend Entities

| Table                    | Purpose                          |
|--------------------------|----------------------------------|
| `business_units`         | Unit definitions                 |
| `business_unit_settings` | Unit-specific configuration      |

#### Business Units

1. Logistics
2. Trading
3. Peddling
4. Filling Station
5. Lubricants

#### Each Unit Has

- Own inventory
- Own sales records
- Own expenses
- Own P&L

#### Frontend Pages

- Business unit dashboard
- Business unit configuration
- Unit-level reports

---

### Module 3 — Product & Inventory Management

**Purpose:** The heart of the ERP. Manages what is bought, stored, sold, and reconciled.

#### 3.1 Product Catalog

**Backend Entities:**

| Table                | Purpose                     |
|----------------------|-----------------------------|
| `products`           | Product definitions         |
| `product_categories` | Category groupings          |
| `product_types`      | Type classifications        |
| `units`              | Units of measurement        |

**Example Products:** AGO, LPG, Lubricants, Accessories

**Frontend Pages:**
- Add product
- Product list
- Product categories

---

#### 3.2 Inventory Batching

Purchases happen in discrete batches, each with its own cost and quantity.

**Example:**

| Batch   | Quantity       | Cost per Litre |
|---------|---------------|----------------|
| Batch 1 | 15,000 litres | N1,150         |
| Batch 2 | 15,000 litres | N1,080         |

**Each batch tracks:**
- Remaining quantity
- Purchase cost
- Sales consumption against this batch

**Backend Entities:**

| Table              | Purpose                        |
|--------------------|--------------------------------|
| `inventory_batches`| Batch records                  |
| `batch_movements`  | Stock movements per batch      |

**Frontend Pages:**
- Batch view
- Batch sales tracking

---

#### 3.3 Stock Ledger (Bin Card)

Every product maintains a full stock movement history.

**Movement types:**
- Opening balance
- Receipts (purchases, transfers in)
- Sales (all channels)
- Adjustments (corrections, write-offs)
- Closing balance

**Backend Entities:**

| Table                    | Purpose                     |
|--------------------------|-----------------------------|
| `inventory_transactions` | All stock movements         |
| `stock_adjustments`      | Manual corrections          |

**Frontend Pages:**
- Stock ledger
- Inventory dashboard

---

#### 3.4 Daily Stock Control

The daily reconciliation process.

**Fields:**

| Field              | Description                           |
|--------------------|---------------------------------------|
| `date`             | Control date                          |
| `opening_stock`    | Stock at start of day                 |
| `receipts`         | Stock received during the day         |
| `sales`            | Stock sold during the day             |
| `book_closing`     | Calculated: opening + receipts - sales|
| `physical_closing` | Actual counted stock                  |
| `variance`         | Difference: physical - book           |

**Backend Entities:**

| Table                  | Purpose                      |
|------------------------|------------------------------|
| `daily_stock_control`  | Daily control records        |
| `daily_stock_variance` | Variance tracking            |

**Frontend Pages:**
- Daily stock dashboard
- Variance monitoring

---

### Module 4 — Sales Management

**Purpose:** Record and track sales across multiple channels.

#### 4.1 Retail / Pump Sales (Filling Station)

Sales captured via pump meter readings.

| Field          | Description                  |
|----------------|------------------------------|
| Opening meter  | Meter reading at shift start |
| Closing meter  | Meter reading at shift end   |
| Volume sold    | Closing - Opening            |

**Backend Entities:**

| Table          | Purpose                |
|----------------|------------------------|
| `pump_readings`| Meter reading records  |
| `pump_sales`   | Calculated pump sales  |

**Frontend Pages:**
- Pump reading entry
- Daily pump sales

---

#### 4.2 Customer Sales

Direct sales to customers.

| Field    | Description         |
|----------|---------------------|
| Customer | Buyer identity      |
| Product  | What was sold       |
| Quantity | How much            |
| Price    | Unit price          |
| Total    | Quantity x Price    |

**Backend Entities:**

| Table         | Purpose              |
|---------------|----------------------|
| `sales_orders`| Sales order headers  |
| `sales_items` | Line items           |

**Frontend Pages:**
- Create sales order
- Sales history
- Customer transactions

---

#### 4.3 Lodgements

Sales deposits into bank accounts.

| Field        | Description                        |
|--------------|------------------------------------|
| Sales amount | Total sales for the period         |
| Bank deposit | Amount deposited                   |
| Variance     | Difference (shortage or overage)   |

**Backend Entities:**

| Table                | Purpose                  |
|----------------------|--------------------------|
| `lodgements`         | Deposit records          |
| `bank_reconciliation`| Reconciliation tracking  |

**Frontend Pages:**
- Lodgement entry
- Bank reconciliation screen

---

### Module 5 — Procurement & Supplier Management

**Purpose:** Memo-based procurement workflow.

#### 5.1 Purchase Request (Memo System)

**Process:**
1. Create memo
2. Select supplier
3. Specify items and quantities
4. Submit for approval

**Backend Entities:**

| Table            | Purpose                  |
|------------------|--------------------------|
| `memos`          | Procurement memos        |
| `memo_items`     | Items within a memo      |
| `memo_approvals` | Approval workflow records|

**Frontend Pages:**
- Create procurement memo
- Approval dashboard

---

#### 5.2 Purchase Orders

Generated after memo approval.

**Backend Entities:**

| Table             | Purpose                |
|-------------------|------------------------|
| `purchase_orders` | PO headers             |
| `purchase_items`  | PO line items          |

**Frontend Pages:**
- Purchase order view
- Purchase history

---

#### 5.3 Supplier Tracking

**Tracks:** Orders, payments, outstanding balances.

**Backend Entities:**

| Table                   | Purpose                   |
|-------------------------|---------------------------|
| `suppliers`             | Supplier profiles         |
| `supplier_transactions` | Transaction history       |
| `supplier_payments`     | Payment records           |

**Frontend Pages:**
- Supplier profile
- Supplier ledger

---

### Module 6 — Logistics & Fleet Management

**Purpose:** Track physical product movement.

#### 6.1 Fleet Management

**Entities managed:** Trucks, drivers, plate numbers.

**Backend Entities:**

| Table      | Purpose              |
|------------|----------------------|
| `vehicles` | Truck/vehicle records|
| `drivers`  | Driver profiles      |

**Frontend Pages:**
- Fleet list
- Vehicle profile

---

#### 6.2 Trip Management

**Example routes:** Warri to Kano, Warri to FCT.

**Tracks:**
- Product transported
- Assigned truck
- Assigned driver
- Distance

**Backend Entities:**

| Table           | Purpose                   |
|-----------------|---------------------------|
| `trips`         | Trip records              |
| `trip_products` | Products on each trip     |
| `trip_logs`     | Trip event/status logs    |

**Frontend Pages:**
- Create trip
- Trip log
- Trip tracking

---

### Module 7 — Customer Management

**Purpose:** Manage customers across multiple categories.

#### Customer Categories

| Category              | Description                         |
|-----------------------|-------------------------------------|
| Door-to-door          | Small-volume direct delivery        |
| Bulk trading          | Wholesale/bulk purchase             |
| Large supply          | High-volume contracts               |

**Note:** A customer can belong to **multiple categories** simultaneously.

**Backend Entities:**

| Table                    | Purpose                    |
|--------------------------|----------------------------|
| `customers`              | Customer profiles          |
| `customer_categories`    | Category definitions       |
| `customer_transactions`  | Transaction history        |

**Frontend Pages:**
- Customer profile
- Customer sales history

---

### Module 8 — Financial Management

**Purpose:** Track all money flowing in and out.

#### 8.1 Expenses

**Examples:** Fuel, operations, deliveries, consumables.

**Backend Entities:**

| Table                | Purpose                |
|----------------------|------------------------|
| `expenses`           | Expense records        |
| `expense_categories` | Expense classifications|

**Frontend Pages:**
- Expense entry
- Expense dashboard

---

#### 8.2 Payments

**Types:** Supplier payments, purchase payments.

**Backend Entities:**

| Table                 | Purpose                    |
|-----------------------|----------------------------|
| `payments`            | Payment records            |
| `payment_allocations` | Payment-to-invoice mapping |

**Frontend Pages:**
- Payment entry
- Payment history

---

### Module 9 — Reporting & Analytics

**Purpose:** Turn operational data into actionable insights.

#### Inventory Reports
- Stock movement report
- Stock variance report
- Batch report

#### Sales Reports
- Daily sales
- Product sales
- Customer sales

#### Financial Reports
- Revenue summary
- Expense summary
- Gross margin
- Net profit

#### P&L Reports (Per Business Unit)
- Revenue
- Expenses
- Profit

#### Consolidated Executive Dashboard
- Total revenue
- Total expenses
- Profit
- Unit performance comparison

---

## 5. Special Features

These are non-standard ERP requirements specific to petroleum distribution.

### 5.1 Transit Loss Tracking

Inventory may lose quantity during transport. The system must record and report transit losses per trip.

### 5.2 Daily Variance Tracking

Beyond single-day reconciliation, the system tracks:
- **Shortage:** Physical stock less than book stock
- **Overage:** Physical stock more than book stock
- **Cumulative variance:** Trend over time to detect systemic issues

### 5.3 Batch Profit Tracking

Because purchase prices change between batches, profit must be calculated at the batch level — not just at the product level.

### 5.4 Multi-Category Customers

Customers can belong to multiple types simultaneously (e.g., a customer who is both a bulk trading and door-to-door customer).

---

## 6. High-Level System Architecture

```
BSCom Energy ERP
 ├── Users & Roles
 ├── Business Units
 ├── Products
 ├── Inventory
 │   ├── Stock Ledger
 │   ├── Batch Tracking
 │   └── Daily Stock Control
 ├── Sales
 │   ├── Pump Sales
 │   ├── Customer Sales
 │   └── Lodgements
 ├── Procurement
 │   ├── Memo System
 │   ├── Purchase Orders
 │   └── Supplier Management
 ├── Logistics
 │   ├── Fleet
 │   └── Trips
 ├── Customers
 ├── Finance
 │   ├── Expenses
 │   └── Payments
 └── Reports
     ├── Inventory
     ├── Sales
     ├── P&L
     └── Executive Dashboard
```

---

## 7. Brand Identity

| Role      | Hex Code   | Usage                                     |
|-----------|------------|-------------------------------------------|
| Primary   | `#780E20`  | Navigation, primary buttons, headers       |
| Secondary | `#D6892E`  | Accents, highlights, call-to-action        |
| Accent    | `#164E20`  | Supporting elements, status indicators     |

---

## 8. Technical Stack

| Layer     | Technology                              |
|-----------|-----------------------------------------|
| Frontend  | Next.js, TypeScript, Tailwind CSS       |
| UI Ref    | `mofad-fe` (existing frontend template) |
| Backend   | To be defined (see `bayscom-new-be`)    |

---

*This document serves as the single source of truth for Phase 1 of the BSCom Energy ERP. All development, design, and testing should reference this document.*
