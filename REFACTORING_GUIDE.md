# Bayscom ERP Frontend Refactoring Guide

## Phase 1: Quick Wins (COMPLETED) ✅

### What We Did

1. **Created Centralized Constants** ✅
   - `src/constants/activities.ts` - Activity labels, fuel types, operation types
   - `src/constants/payments.ts` - Payment types, methods, status configurations
   - `src/constants/status.ts` - Status configurations for all entities (memos, POs, payments, lodgements, inventory)
   - `src/constants/index.ts` - Centralized export point

2. **Created Reusable Components** ✅
   - `src/components/ui/StatusBadge.tsx` - Unified status badge component
   - `src/hooks/useStatusBadge.tsx` - Status badge hook for custom logic

3. **Updated First File** ✅
   - `src/app/procurement/memos/page.tsx` - Now using:
     - `ACTIVITY_LABELS` from constants
     - `TARGET_OPERATIONS` from constants
     - `StatusBadge` component instead of inline function
     - `MemoStatus` type from constants

### Benefits Achieved
- Eliminated 15+ lines of duplicate code in memos page
- Created reusable status badge system
- Established pattern for future refactoring

---

## Phase 2: Component Extraction (IN PROGRESS)

### Files That Need Updates

#### Immediate Priority (High Duplication)

**Procurement Files:**
1. `src/app/procurement/purchase-orders/page.tsx` (342 lines)
   - Replace inline `ACTIVITY_LABELS`
   - Replace `statusBadge()` function with `<StatusBadge type="purchase_order" />`

2. `src/app/procurement/purchase-orders/create/page.tsx`
   - Use `TARGET_OPERATIONS` from constants

**Payment Files (12 files - MASSIVE duplication):**
3-14. All payment pages need:
   - Import `PAYMENT_TYPES`, `PAYMENT_METHODS`, `PAYMENT_STATUS` from constants
   - Replace local definitions
   - Use `<StatusBadge type="payment" />`

Files:
- `src/app/ago-peddling/payments/page.tsx`
- `src/app/ago-station/payments/page.tsx`
- `src/app/ago-trading/payments/page.tsx`
- `src/app/pms-peddling/payments/page.tsx`
- `src/app/pms-station/payments/page.tsx`
- `src/app/pms-trading/payments/page.tsx`
- `src/app/lpg-station/payments/page.tsx`
- `src/app/lpg-trading/payments/page.tsx`
- `src/app/finance/payments/page.tsx`
- (3 more payment pages)

**Expense Files (10 files - Similar duplication):**
All expense pages in:
- `src/app/{operation}/expenses/page.tsx`

---

## Phase 3: Template Components (NEXT PRIORITY)

### Components to Create

1. **ListPageTemplate** (`src/components/templates/ListPageTemplate.tsx`)
   ```tsx
   interface ListPageTemplateProps<T> {
     title: string
     data: T[]
     columns: ColumnDef<T>[]
     onSearch?: (query: string) => void
     onFilter?: (filters: Record<string, any>) => void
     summaryCards?: SummaryCardProps[]
     createButton?: {
       label: string
       href: string
     }
   }
   ```

2. **DataTable** (`src/components/tables/DataTable.tsx`)
   - Reusable table with pagination
   - Built-in search
   - Filter support
   - Empty state handling

3. **FilterBar** (`src/components/filters/FilterBar.tsx`)
   - Dynamic filter inputs
   - Search box
   - Date range pickers
   - Activity selectors

4. **SummaryCard** (`src/components/cards/SummaryCard.tsx`)
   - Icon support
   - Title, value, change indicator
   - Color variants

5. **EmptyState** (`src/components/empty-states/EmptyState.tsx`)
   - Custom messaging
   - Icon support
   - Action button support

---

## Phase 4: Route Consolidation (CRITICAL)

### Current Problem
20+ duplicate pages for operations (daily-stock, lodgements, payments, etc.)

### Solution: Dynamic Routes

**Create:**
```
src/app/operations/[fuelType]/[operationType]/
├── daily-stock/page.tsx         # Replaces 8 files
├── lodgements/page.tsx          # Replaces 8 files
├── payments/page.tsx            # Replaces 8 files
├── customer-sales/page.tsx      # Replaces 8 files
├── stock-ledger/page.tsx        # Replaces 8 files
└── expenses/page.tsx            # Replaces 8 files
```

**Example Implementation:**
```tsx
// src/app/operations/[fuelType]/[operationType]/daily-stock/page.tsx
export default function DailyStockPage({ params }: { params: { fuelType: string, operationType: string } }) {
  const businessUnit = `${params.fuelType}_${params.operationType}` // e.g., "ago_peddling"

  // Single implementation serves all 8+ variants
  const { data } = useApiList('daily-stock', `/daily-stock/?business_unit=${businessUnit}`)

  return <ListPageTemplate title={`${params.fuelType.toUpperCase()} ${params.operationType} - Daily Stock`} ... />
}
```

**Impact:**
- Reduces 48+ files to 6 files
- Eliminates ~12,000 lines of duplicate code
- Makes adding new fuel types trivial

---

## Phase 5: State Management Enhancement

### Stores to Create

1. **operationsStore.ts**
   - Selected business unit
   - Date range filters
   - Common operation filters

2. **inventoryStore.ts**
   - Stock levels cache
   - Product catalog
   - Low stock alerts

3. **procurementStore.ts**
   - Active memos
   - Pending approvals
   - Supplier cache

---

## Phase 6: Shared Feature Modules

### Missing Implementations

1. **Leave Requests Module**
   ```
   src/features/leave-requests/
   ├── components/
   │   ├── LeaveRequestForm.tsx
   │   ├── LeaveRequestList.tsx
   │   └── LeaveApprovalCard.tsx
   ├── hooks/
   │   └── useLeaveRequests.ts
   ├── types/
   │   └── leave.types.ts
   └── constants/
       └── leave.constants.ts
   ```

2. **Cross-Department Memos**
   ```
   src/features/memos/
   ├── components/
   │   ├── MemoForm.tsx
   │   ├── MemoList.tsx
   │   └── MemoApprovalFlow.tsx
   └── hooks/
       └── useMemos.ts
   ```

3. **Unified Payment System**
   ```
   src/features/payments/
   ├── components/
   │   ├── PaymentForm.tsx
   │   ├── PaymentList.tsx
   │   └── PaymentApproval.tsx
   └── hooks/
       └── usePayments.ts
   ```

---

## Migration Strategy

### Step-by-Step Process

**Week 1: Component Extraction**
- [ ] Update all procurement pages to use constants
- [ ] Update all payment pages to use constants (pick 3 as sample)
- [ ] Create FilterBar component
- [ ] Create SummaryCard component

**Week 2: Template Creation**
- [ ] Create ListPageTemplate
- [ ] Create DataTable component
- [ ] Refactor 2 pages to use templates (as proof of concept)

**Week 3-4: Route Consolidation**
- [ ] Create `/operations/[fuelType]/[operationType]/daily-stock/page.tsx`
- [ ] Migrate all daily-stock pages
- [ ] Create other operation pages
- [ ] Test thoroughly
- [ ] Delete old files

**Week 5-6: Feature Modules**
- [ ] Implement leave requests module
- [ ] Implement cross-department memos
- [ ] Implement unified payments

---

## Testing Checklist

Before deleting old files:
- [ ] All routes still accessible
- [ ] Permissions working correctly
- [ ] Business unit filtering works
- [ ] Search and filters functional
- [ ] Create/edit/delete operations work
- [ ] Status badge displays correctly
- [ ] No TypeScript errors
- [ ] No console errors
- [ ] Mobile responsive

---

## Code Style Guidelines

### Imports Order
```tsx
// 1. React/Next
import { useState } from 'react'
import Link from 'next/link'

// 2. UI Components
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'

// 3. Custom Components
import { StatusBadge } from '@/components/ui/StatusBadge'
import { AppLayout } from '@/components/layout/AppLayout'

// 4. Hooks
import { useApiList } from '@/hooks/useApiQuery'

// 5. Constants & Types
import { ACTIVITY_LABELS, TARGET_OPERATIONS } from '@/constants'
import { MemoStatus } from '@/constants/status'

// 6. Utils
import { formatDate, formatCurrency } from '@/lib/utils'

// 7. Icons
import { Plus, Search, Eye } from 'lucide-react'
```

### File Naming
- Components: PascalCase (`StatusBadge.tsx`)
- Hooks: camelCase with `use` prefix (`useStatusBadge.tsx`)
- Constants: lowercase with hyphens (`activities.ts`, `payment-types.ts`)
- Types: PascalCase with `.types.ts` suffix (`memo.types.ts`)

---

## Metrics

### Current State
- **Total Pages:** ~80
- **Duplicate Code:** ~6,000-8,000 lines (30-40%)
- **Scalability Score:** 3/10
- **Maintainability:** Poor

### Target State
- **Total Pages:** ~35 (56% reduction)
- **Duplicate Code:** <500 lines (<5%)
- **Scalability Score:** 8/10
- **Maintainability:** Good

### Economic Impact
- **Time to add new fuel type:**
  - Before: 2-3 days (10+ files)
  - After: 2-3 hours (configuration only)
- **Bug fix propagation:**
  - Before: Update 20+ files
  - After: Update 1 template

---

## Quick Reference

### Using Shared Constants
```tsx
// Old way (DEPRECATED)
const ACTIVITY_LABELS = { ago_peddling: 'AGO Peddling', ... }

// New way
import { ACTIVITY_LABELS } from '@/constants'
```

### Using StatusBadge
```tsx
// Old way (DEPRECATED)
const statusBadge = (status: string) => {
  switch (status) {
    case 'pending': return <Badge>Pending</Badge>
    ...
  }
}
// In JSX: {statusBadge(memo.status)}

// New way
import { StatusBadge } from '@/components/ui/StatusBadge'
// In JSX: <StatusBadge status={memo.status} type="memo" />
```

### Using Payment Constants
```tsx
// Old way (DEPRECATED)
const PAYMENT_TYPES = ['Supplier Payment', 'Salary', ...]
const PAYMENT_METHODS = ['Cash', 'Bank Transfer', ...]

// New way
import { PAYMENT_TYPES, PAYMENT_METHODS } from '@/constants'
```

---

## Support & Questions

For questions about this refactoring:
1. Check this guide first
2. Review the constants files in `src/constants/`
3. Look at refactored examples (e.g., `src/app/procurement/memos/page.tsx`)
4. Ask senior developer

---

**Last Updated:** 2026-08-25
**Status:** Phase 1 Complete, Phase 2 In Progress
