# Logistics Module - Backend API Requirements

## Overview
The logistics module frontend is complete but requires backend API implementation. This document outlines all required endpoints.

## Base URL
All logistics endpoints should be under `/api/logistics/`

---

## 1. Vehicles (Fleet Management)

### Endpoints

#### `GET /logistics/vehicles/`
List all vehicles with pagination
- **Query Params**: `page`, `page_size`, `search`, `is_active`, `truck_type`
- **Response**: Paginated list of vehicles

#### `POST /logistics/vehicles/`
Create a new vehicle
- **Body**:
```json
{
  "registration_number": "ABC-123-XY",
  "truck_type": "Tanker 45KL",
  "capacity_liters": 45000,
  "purchase_price": "25000000.00",
  "purchase_date": "2023-01-15",
  "is_active": true
}
```

#### `GET /logistics/vehicles/{id}/`
Get vehicle details

#### `PATCH /logistics/vehicles/{id}/`
Update vehicle

#### `DELETE /logistics/vehicles/{id}/`
Delete vehicle

#### `GET /logistics/vehicles/{id}/performance/`
Get vehicle performance metrics
- **Query Params**: `start_date`, `end_date`
- **Response**:
```json
{
  "vehicle_id": 1,
  "registration_number": "ABC-123-XY",
  "truck_type": "Tanker 45KL",
  "trips": 48,
  "revenue": "15200000.00",
  "expenses": "6700000.00",
  "profit": "8500000.00",
  "roi_percentage": 34.0
}
```

### Model Fields
```python
class Vehicle(models.Model):
    ENTITY_CHOICES = [
        ('BAYSCOM', 'Bayscom Energy Limited'),
        ('AYM-SHAFA', 'AYM-Shafa Holdings'),
    ]

    registration_number = models.CharField(max_length=20, unique=True)
    truck_type = models.CharField(max_length=50)
    capacity_liters = models.IntegerField()
    purchase_price = models.DecimalField(max_digits=15, decimal_places=2)
    purchase_date = models.DateField()
    fleet_manager = models.CharField(max_length=100, default='')
    business_entity = models.CharField(max_length=20, choices=ENTITY_CHOICES, default='BAYSCOM')
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    # Computed fields (from related trips)
    @property
    def total_trips(self):
        return self.trips.count()

    @property
    def total_revenue(self):
        return self.trips.aggregate(Sum('total_revenue'))['total_revenue__sum'] or 0

    @property
    def total_expenses(self):
        return self.trips.aggregate(Sum('total_expenses'))['total_expenses__sum'] or 0

    @property
    def total_earnings(self):
        return self.total_revenue - self.total_expenses

    @property
    def roi_percentage(self):
        if self.purchase_price > 0:
            return (self.total_earnings / self.purchase_price) * 100
        return 0
```

---

## 2. Trips

### Endpoints

#### `GET /logistics/trips/`
List all trips with pagination
- **Query Params**: `page`, `page_size`, `search`, `status`, `vehicle`, `product`, `start_date`, `end_date`
- **Response**: Paginated list of trips

#### `POST /logistics/trips/`
Create a new trip
- **Body**:
```json
{
  "trip_number": "TRP-2024-001",
  "vehicle": 1,
  "product": 1,
  "origin_state": "Lagos",
  "destination_state": "Taraba",
  "volume_liters": "45000.00",
  "rate_per_liter": "19.00",
  "trip_date": "2024-04-15",
  "driver_name": "John Okafor",
  "driver_phone": "08012345678",
  "status": "draft"
}
```

#### `GET /logistics/trips/{id}/`
Get trip details with all expenses

#### `PATCH /logistics/trips/{id}/`
Update trip

#### `DELETE /logistics/trips/{id}/`
Delete trip

#### `POST /logistics/trips/{id}/update_status/`
Update trip status
- **Body**: `{"status": "in-transit"}`

#### `POST /logistics/trips/{id}/complete/`
Mark trip as completed (auto-calculates totals from expenses)

#### `POST /logistics/trips/{id}/cancel/`
Cancel trip
- **Body**: `{"reason": "Vehicle breakdown"}`

### Model Fields
```python
class Trip(models.Model):
    STATUS_CHOICES = [
        ('draft', 'Draft'),
        ('in-transit', 'In Transit'),
        ('completed', 'Completed'),
        ('cancelled', 'Cancelled'),
    ]

    trip_number = models.CharField(max_length=20, unique=True)
    waybill_number = models.CharField(max_length=50, unique=True)
    vehicle = models.ForeignKey(Vehicle, on_delete=models.PROTECT, related_name='trips')
    product = models.ForeignKey(Product, on_delete=models.PROTECT)
    loading_depot = models.CharField(max_length=100)
    origin_state = models.CharField(max_length=50)
    destination_state = models.CharField(max_length=50)
    volume_liters = models.DecimalField(max_digits=10, decimal_places=2)
    rate_per_liter = models.DecimalField(max_digits=10, decimal_places=2)
    trip_date = models.DateField()
    driver_name = models.CharField(max_length=100)
    driver_phone = models.CharField(max_length=20)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='draft')
    remarks = models.TextField(blank=True)
    created_by = models.ForeignKey(User, on_delete=models.PROTECT)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    # Computed fields
    @property
    def total_revenue(self):
        return self.volume_liters * self.rate_per_liter

    @property
    def fuel_expenses(self):
        return self.expenses.filter(expense_type='fuel').aggregate(Sum('amount'))['amount__sum'] or 0

    @property
    def total_expenses(self):
        return self.expenses.aggregate(Sum('amount'))['amount__sum'] or 0

    @property
    def net_profit(self):
        return self.total_revenue - self.total_expenses

    @property
    def profit_margin(self):
        if self.total_revenue > 0:
            return (self.net_profit / self.total_revenue) * 100
        return 0
```

---

## 3. Trip Expenses

### Endpoints

#### `GET /logistics/trip-expenses/`
List all trip expenses
- **Query Params**: `trip`, `expense_type`, `start_date`, `end_date`

#### `POST /logistics/trip-expenses/`
Create trip expense
- **Body**:
```json
{
  "trip": 1,
  "expense_type": "fuel",
  "amount": "320000.00",
  "description": "Fuel for Lagos to Taraba",
  "receipt_number": "RCP-001",
  "date": "2024-04-15"
}
```

#### `PATCH /logistics/trip-expenses/{id}/`
Update expense

#### `DELETE /logistics/trip-expenses/{id}/`
Delete expense

### Model Fields
```python
class TripExpense(models.Model):
    EXPENSE_TYPES = [
        ('fuel', 'Fuel'),
        ('driver_allowance', 'Driver Allowance'),
        ('maintenance', 'Maintenance'),
        ('tolls_levies', 'Tolls & Levies'),
        ('other', 'Other'),
    ]

    trip = models.ForeignKey(Trip, on_delete=models.CASCADE, related_name='expenses')
    expense_type = models.CharField(max_length=20, choices=EXPENSE_TYPES)
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    description = models.TextField()
    receipt_number = models.CharField(max_length=50, blank=True)
    date = models.DateField()
    recorded_by = models.ForeignKey(User, on_delete=models.PROTECT)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
```

---

## 4. Trip Rates

### Endpoints

#### `GET /logistics/trip-rates/`
List all trip rates
- **Query Params**: `origin_state`, `destination_state`, `product`, `is_active`

#### `POST /logistics/trip-rates/`
Create trip rate
- **Body**:
```json
{
  "origin_state": "Lagos",
  "destination_state": "Taraba",
  "product": 1,
  "rate_per_liter": "19.00",
  "effective_from": "2024-01-01",
  "is_active": true
}
```

#### `GET /logistics/trip-rates/{id}/`
Get rate details

#### `PATCH /logistics/trip-rates/{id}/`
Update rate

#### `DELETE /logistics/trip-rates/{id}/`
Delete rate

#### `POST /logistics/trip-rates/{id}/deactivate/`
Deactivate rate (sets `is_active=false` and `effective_to=today`)

#### `GET /logistics/trip-rates/get_active_rate/`
Get active rate for a route
- **Query Params**: `origin_state`, `destination_state`, `product`, `date` (optional, defaults to today)

### Model Fields
```python
class TripRate(models.Model):
    origin_state = models.CharField(max_length=50)
    destination_state = models.CharField(max_length=50)
    product = models.ForeignKey(Product, on_delete=models.PROTECT)
    rate_per_liter = models.DecimalField(max_digits=10, decimal_places=2)
    effective_from = models.DateField()
    effective_to = models.DateField(null=True, blank=True)
    is_active = models.BooleanField(default=True)
    created_by = models.ForeignKey(User, on_delete=models.PROTECT)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ['origin_state', 'destination_state', 'product', 'effective_from']
```

---

## 5. Vehicle Maintenance

### Endpoints

#### `GET /logistics/vehicles/{id}/maintenance/`
Get all maintenance records for a vehicle
- **Query Params**: `start_date`, `end_date`, `maintenance_type`
- **Response**: Paginated list of maintenance records

#### `POST /logistics/vehicle-maintenance/`
Create maintenance record
- **Body**:
```json
{
  "vehicle": 1,
  "maintenance_type": "tire_replacement",
  "description": "Replaced all 6 tires",
  "amount": "150000.00",
  "receipt_number": "RCP-2024-150",
  "date": "2024-04-16"
}
```

#### `PATCH /logistics/vehicle-maintenance/{id}/`
Update maintenance record

#### `DELETE /logistics/vehicle-maintenance/{id}/`
Delete maintenance record

### Model Fields
```python
class VehicleMaintenance(models.Model):
    MAINTENANCE_TYPES = [
        ('tire_replacement', 'Tire Replacement'),
        ('servicing', 'Regular Servicing'),
        ('insurance', 'Insurance'),
        ('road_tax', 'Road Tax'),
        ('accident_repair', 'Accident Repair'),
        ('parts', 'Parts Replacement'),
        ('other', 'Other'),
    ]

    vehicle = models.ForeignKey(Vehicle, on_delete=models.CASCADE, related_name='maintenance_records')
    maintenance_type = models.CharField(max_length=20, choices=MAINTENANCE_TYPES)
    description = models.TextField()
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    receipt_number = models.CharField(max_length=50, blank=True)
    date = models.DateField()
    recorded_by = models.ForeignKey(User, on_delete=models.PROTECT)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
```

---

## 6. Vehicle Ledger

### Endpoints

#### `GET /logistics/vehicles/{id}/ledger/`
Get vehicle ledger (combined trips + maintenance with running balance)
- **Query Params**: `start_date`, `end_date`
- **Response**:
```json
[
  {
    "id": 1,
    "date": "2024-04-15",
    "waybill_number": "WAY-001",
    "loading_depot": "Lagos Depot",
    "destination": "Taraba",
    "description": "Trip Revenue - AGO",
    "qty_discharged": 45000,
    "rate": 19.00,
    "debit": "0.00",
    "credit": "855000.00",
    "balance": "855000.00",
    "type": "trip",
    "reference_id": 1
  },
  {
    "id": 2,
    "date": "2024-04-15",
    "waybill_number": "WAY-001",
    "loading_depot": null,
    "destination": null,
    "description": "Fuel Expense",
    "qty_discharged": null,
    "rate": null,
    "debit": "320000.00",
    "credit": "0.00",
    "balance": "535000.00",
    "type": "expense",
    "reference_id": 1,
    "expense_category": "fuel"
  },
  {
    "id": 3,
    "date": "2024-04-16",
    "waybill_number": null,
    "loading_depot": null,
    "destination": null,
    "description": "Tire Replacement",
    "qty_discharged": null,
    "rate": null,
    "debit": "150000.00",
    "credit": "0.00",
    "balance": "385000.00",
    "type": "maintenance",
    "reference_id": 5
  }
]
```

**Note**: The backend should calculate the running balance starting from the vehicle's purchase_price (as initial debit), then adding credits (trip revenue) and subtracting debits (expenses + maintenance).

---

## 7. Reports

### Endpoints

#### `GET /logistics/reports/monthly-pl/`
Monthly profit & loss report
- **Query Params**: `start_month`, `end_month` (format: YYYY-MM)
- **Response**:
```json
[
  {
    "month": "2024-04",
    "total_trips": 38,
    "total_revenue": "13900000.00",
    "fuel_expenses": "5800000.00",
    "driver_allowances": "1900000.00",
    "maintenance_expenses": "1300000.00",
    "tolls_levies": "900000.00",
    "other_expenses": "500000.00",
    "total_expenses": "10400000.00",
    "net_profit": "3500000.00",
    "profit_margin": 25.2
  }
]
```

#### `GET /logistics/reports/product-breakdown/`
Breakdown by product type
- **Query Params**: `start_date`, `end_date`
- **Response**:
```json
[
  {
    "product_code": "AGO",
    "product_name": "Diesel",
    "trips": 48,
    "revenue": "15200000.00",
    "expenses": "6700000.00",
    "profit": "8500000.00",
    "profit_margin": 55.9
  }
]
```

#### `GET /logistics/reports/truck-performance/`
Performance by vehicle
- **Query Params**: `start_date`, `end_date`

#### `GET /logistics/reports/route-analysis/`
Analysis by route
- **Query Params**: `start_date`, `end_date`
- **Response**:
```json
[
  {
    "origin_state": "Lagos",
    "destination_state": "Taraba",
    "product_code": "AGO",
    "trips": 12,
    "total_volume": "540000.00",
    "average_rate": "19.00",
    "revenue": "10260000.00",
    "expenses": "4200000.00",
    "profit": "6060000.00"
  }
]
```

#### `GET /logistics/reports/dashboard-summary/`
Dashboard summary stats
- **Query Params**: `period` (today, week, month, year)
- **Response**:
```json
{
  "total_trips": 145,
  "active_trips": 5,
  "completed_trips": 138,
  "total_revenue": "52300000.00",
  "total_expenses": "23100000.00",
  "net_profit": "29200000.00",
  "profit_margin": 55.8,
  "active_vehicles": 8,
  "total_volume": "6435000.00"
}
```

#### `GET /logistics/reports/export-trips/`
Export trips to Excel
- **Query Params**: `start_date`, `end_date`, `status`, `vehicle`
- **Response**: Excel file (blob)

#### `GET /logistics/reports/export-pl/`
Export P&L to Excel
- **Query Params**: `start_month`, `end_month`
- **Response**: Excel file (blob)

---

## Implementation Notes

### 1. Auto-Generation of Trip Numbers
```python
def generate_trip_number():
    from django.utils import timezone
    year = timezone.now().year
    last_trip = Trip.objects.filter(
        trip_number__startswith=f'TRP-{year}-'
    ).order_by('-trip_number').first()

    if last_trip:
        last_num = int(last_trip.trip_number.split('-')[-1])
        new_num = last_num + 1
    else:
        new_num = 1

    return f'TRP-{year}-{new_num:03d}'
```

### 2. Permissions
- Fleet Manager: Full access
- COO/MD: Read-only access to all
- Trip Creator: Create/update own trips only
- Admin: Full access

### 3. Validation Rules
- Trip date cannot be in the future
- Volume cannot exceed vehicle capacity
- Rate must be positive
- Origin and destination cannot be the same
- Trip can only be deleted if status is 'draft'
- Trip can only be edited if status is not 'completed'

### 4. Business Logic
- When trip is marked 'completed', calculate totals from expenses
- When trip rate is deactivated, set effective_to to current date
- When vehicle is deleted, prevent if it has trips
- When calculating ROI, use purchase price as base

### 5. Signals/Auto-calculations
```python
@receiver(post_save, sender=TripExpense)
def update_trip_totals(sender, instance, **kwargs):
    # Recalculate trip totals when expense is added/updated
    pass

@receiver(post_delete, sender=TripExpense)
def update_trip_totals_on_delete(sender, instance, **kwargs):
    # Recalculate trip totals when expense is deleted
    pass
```

---

## Testing Checklist

- [ ] Create vehicle
- [ ] List vehicles with filters
- [ ] Update vehicle
- [ ] Get vehicle performance
- [ ] Create trip with rate lookup
- [ ] Add trip expenses (all types)
- [ ] Update trip status: draft → in-transit → completed
- [ ] Cancel trip
- [ ] Create/update/delete trip rates
- [ ] Get active rate for route
- [ ] Generate monthly P&L report
- [ ] Generate product breakdown
- [ ] Generate truck performance
- [ ] Export reports to Excel
- [ ] Test permissions for different roles
- [ ] Test validation rules

---

## Priority Order

1. **High Priority** (Core functionality):
   - Vehicles CRUD
   - Trips CRUD
   - Trip Rates CRUD
   - Trip Expenses CRUD

2. **Medium Priority** (Reports):
   - Monthly P&L
   - Product breakdown
   - Truck performance

3. **Low Priority** (Nice to have):
   - Route analysis
   - Excel exports
   - Advanced filtering

---

## Frontend Integration

Once backend is ready, update these files to use real API:

1. `/src/app/logistics/fleet/page.tsx` - Replace `mockVehicles` with `useQuery` + `logisticsApi.getVehicles()`
2. `/src/app/logistics/trips/page.tsx` - Replace `mockTrips` with `useQuery` + `logisticsApi.getTrips()`
3. `/src/app/logistics/trip-rates/page.tsx` - Replace `mockRates` with `useQuery` + `logisticsApi.getTripRates()`
4. `/src/app/logistics/reports/page.tsx` - Replace mock data with API calls

Example integration:
```typescript
const { data: vehiclesData, isLoading } = useQuery({
  queryKey: ['vehicles'],
  queryFn: () => logisticsApi.getVehicles(),
})

const vehicles = vehiclesData?.results || []
```
