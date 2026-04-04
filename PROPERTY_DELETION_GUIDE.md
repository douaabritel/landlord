# Property Deletion & Cascading Behavior

## Summary

When a landlord deletes a property:
- ✅ **All related data is automatically deleted** (leases, payments, issues, checkups, documents)
- ✅ **Tenants are NOT deleted** (they remain in the system as users)
- ✅ **Tenant profiles remain intact** (can be assigned to other properties)
- ✅ **Clean cascade delete is implemented** at the database level

---

## What Happens When You Delete a Property

### Property Deleted ❌
The property itself is removed from the database.

### Cascade Effect

```
Property Deleted
    ↓
├── Leases (deleted)
│   ├── Associated Payments (deleted) ✓
│   └── Payment history is removed
│
├── Issues (deleted)
│   └── All issue declarations removed
│
├── Property Checkups (deleted)
│   └── All inspection records removed
│
└── Documents (deleted)
    └── All property documents removed
```

### Tenants (NOT Deleted) ✓

```
Tenant User Account → STAYS ACTIVE
    ├── Can be assigned to other properties ✓
    ├── Maintains their profile information ✓
    └── Can login and access their dashboard ✓
```

---

## Database Implementation

### Cascade Delete Configuration

**File: `app/models/__init__.py`**

```python
class Property(Base):
    # ... fields ...
    
    # All relationships now cascade delete
    leases = relationship("Lease", back_populates="property", cascade="all, delete-orphan")
    issues = relationship("IssueDeclaration", back_populates="property", cascade="all, delete-orphan")
    property_checkups = relationship("PropertyCheckup", back_populates="property", cascade="all, delete-orphan")
    documents = relationship("Document", back_populates="property", cascade="all, delete-orphan")

class Lease(Base):
    # ... fields ...
    
    # Payments cascade delete when lease is deleted
    payments = relationship("Payment", back_populates="lease", cascade="all, delete-orphan")
```

**What `cascade="all, delete-orphan"` means:**
- `all`: All operations cascade (delete, update, etc.)
- `delete-orphan`: Automatically delete child records when parent is removed

---

## Deletion Flow in Code

### Frontend: `src/pages/PropertiesPage.jsx`

```javascript
const deleteProperty = async (id) => {
  if (!confirm('Are you sure you want to delete this property?')) return
  
  try {
    await propertyService.deleteProperty(id)
    setProperties(properties.filter(p => p.id !== id))
  } catch (err) {
    setError('Failed to delete property')
  }
}
```

**User sees:** "Are you sure you want to delete this property?"
- If YES: Property and all related data deleted
- If NO: Deletion cancelled

### Backend: `app/routers/properties.py`

```python
@router.delete("/{property_id}")
def delete_property(
    property_id: int,
    current_user: dict = Depends(get_current_landlord),
    db: Session = Depends(get_db)
):
    """Delete a property"""
    return PropertyService.delete_property(db, property_id)
```

### Backend Service: `app/services/property_service.py`

```python
@staticmethod
def delete_property(db: Session, property_id: int):
    """Delete a property"""
    property = PropertyService.get_property(db, property_id)
    db.delete(property)        # Triggers cascade delete
    db.commit()                # Commits to database
    return {"message": "Property deleted successfully"}
```

---

## Example Scenario

### Before Deletion

```
Apartment A (ID: 1)
├── Lease: Ahmed (Active)
│   ├── Payment 1: January (Paid)
│   ├── Payment 2: February (Paid)
│   └── Payment 3: March (Overdue)
│
├── Lease: Fatima (Expired)
│   └── Payment: December (Paid)
│
├── Issue: Broken window
├── Checkup: Feb inspection
└── Documents: Lease agreement

Ahmed (User) → Active user account
Fatima (User) → Active user account
```

### After Deletion

```
Apartment A → ❌ DELETED

Ahmed (User) → ✅ ACTIVE
├── Can be assigned to other properties
└── Profile intact

Fatima (User) → ✅ ACTIVE
├── Can be assigned to other properties
└── Profile intact

All leases, payments, issues, checkups, documents → ❌ DELETED
```

---

## What Data Gets Deleted

| Item | Deleted? | Reason |
|------|----------|--------|
| Property record | ✅ YES | User requested deletion |
| All leases | ✅ YES | Cascade from property |
| All payments | ✅ YES | Cascade from leases |
| All issues | ✅ YES | Cascade from property |
| All checkups | ✅ YES | Cascade from property |
| Documents | ✅ YES | Cascade from property |
| Tenant users | ❌ NO | User accounts preserved |
| Tenant profiles | ❌ NO | Can lease other properties |
| Landlord account | ❌ NO | Unaffected |

---

## Why Tenants Aren't Deleted

### Design Rationale
1. **Tenants are separate entities**: Not tied to one property
2. **Preserve history**: Tenant records remain for future reference
3. **Reusability**: Tenants can rent multiple properties over time
4. **Data integrity**: Don't accidentally delete user accounts

### Tenant Data Preserved

```
Tenant Account:
├── Email address ✓
├── Phone number ✓
├── Name ✓
├── Profile ✓
└── Can login ✓

The tenant just has no active leases after property deletion.
```

---

## Safety Features

### Confirmation Dialog
```
User clicks Delete
    ↓
"Are you sure you want to delete this property?" 
    ↓
User confirms
    ↓
Deletion executed
```

### Error Handling
If deletion fails:
- User sees: "Failed to delete property"
- Data remains intact
- No partial deletes

### Cascade Benefits
- No orphaned data in database
- No broken references
- Clean automatic cleanup
- No manual deletion needed

---

## Technical Details

### SQLAlchemy Cascade Options

**Current Configuration:**
```python
cascade="all, delete-orphan"
```

**What each option does:**
- `save-update`: Cascade save operations ✓
- `delete`: Cascade deletes ✓
- `delete-orphan`: Delete children when removed from parent ✓
- `refresh`: Cascade refresh operations ✓
- `expire`: Cascade expire operations ✓

---

## Impact on Related Features

### Payment System
- **Old payments deleted**: When property deleted, all payment records gone
- **Cannot recover**: Consider exporting payment reports before deletion

### Tenant Management
- **Tenants remain active**: Can assign them to other properties
- **Lease history gone**: Tenant has no record of this lease after deletion

### Issues Tracking
- **Issues deleted**: All open and closed issues removed
- **History lost**: Cannot view past issues for this property

### Property Checkups
- **Inspection records deleted**: All checkup history removed
- **Loss of data**: Consider exporting checkup data before deletion

---

## Recommendations

### Before Deleting a Property

1. **Export important data:**
   - Payment history (for accounting)
   - Issue reports (for legal protection)
   - Lease agreements (for records)

2. **Inform tenants** (if active leases):
   - Give notice period
   - Arrange property transfer
   - Settle outstanding payments

3. **Archive documents:**
   - Download lease agreements
   - Save inspection reports
   - Keep payment receipts

### After Deletion

- Property is completely gone from system
- Tenants can be reassigned to other properties
- Payment history is lost (if not exported)
- Cannot undo deletion (no trash/recovery)

---

## FAQ

**Q: Will tenants lose their accounts if I delete a property?**
A: No. Tenants remain as active users and can be assigned to other properties.

**Q: Can I recover deleted properties?**
A: No. Deletion is permanent. There is no trash or recovery option.

**Q: What happens to unpaid rent when I delete a property?**
A: All payment records are deleted. Export payment history before deletion if needed.

**Q: Can a tenant still login after property deletion?**
A: Yes. The tenant account remains active. They just have no active leases.

**Q: Are deleted properties archived?**
A: No. Deleted properties are permanently removed. Consider exporting data first.

---

## Files Modified

- ✅ `backend/app/models/__init__.py` - Added cascade delete to relationships
- ✅ `frontend/src/pages/PropertiesPage.jsx` - Removed Edit button

---

## Status

✅ **Cascade Delete Implemented**
✅ **Tenants Preserved**
✅ **Edit Button Removed**
✅ **Ready for Production**
