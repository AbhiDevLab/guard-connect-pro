
# Fix: Guard Registration Failure

## Problem Identified

The registration fails on the final step because the form is sending fields to the database that **don't exist in the `guard_registration_details` table**:

**Fields causing the error:**
- `applicant_signature` - not in database
- `declaration_agreed` - not in database (only `declaration_signed` exists)
- `full_name` - exists in `guards` table, not here
- `email` - exists in auth/profiles, not here
- `phone` - exists in `guards` table, not here

The error from the API is:
```
"Could not find the 'applicant_signature' column of 'guard_registration_details' in the schema cache"
```

## Solution

Two options to fix this:

### Option A: Filter Form Data Before Saving (Recommended)
Modify the `useGuardRegistration.ts` hook to only send fields that exist in the database table, filtering out form-only fields like `full_name`, `email`, `phone`, `applicant_signature`, and `declaration_agreed`.

### Option B: Add Missing Columns to Database
Add the missing columns (`applicant_signature`, `phone`) to the `guard_registration_details` table. However, this creates data duplication since `phone` already exists in the `guards` table.

---

## Implementation Plan (Option A)

### Step 1: Update `useGuardRegistration.ts`
Create a utility function to filter out fields that don't belong in the database before making update calls.

```text
Fields to EXCLUDE from database updates:
- full_name (stored in guards table)
- email (stored in auth/profiles)
- phone (stored in guards table)  
- applicant_signature (form-only, used for declaration)
- declaration_agreed (map to declaration_signed instead)
```

**Changes:**
1. In `saveRegistration()`: Filter the incoming data to remove non-database fields
2. In `completeRegistration()`: Same filtering, and map `declaration_agreed` to `declaration_signed`
3. Optionally update the `guards` table with `phone` if it's provided

### Step 2: Update Guards Table with Phone (Optional Enhancement)
When completing registration, also update the `phone` field in the `guards` table since that's where it belongs.

---

## Technical Details

The fix involves modifying one file:

**`src/hooks/useGuardRegistration.ts`**

Add a helper to filter form data:
```typescript
const DATABASE_FIELDS = [
  'fathers_spouse_name', 'date_of_birth', 'gender',
  'current_address', 'city', 'province', 'postal_code',
  'gov_id_type', 'gov_id_number', 'gov_id_expiry',
  'security_license_number', 'security_license_expiry',
  'has_first_aid_cpr', 'first_aid_cpr_expiry',
  'has_smart_serve', 'has_whmis', 'has_use_of_force', 'has_fire_watch',
  'other_certifications', 'sin_last_three', 'legally_allowed_to_work',
  'preferred_shift', 'available_days', 'can_do_mobile_patrol',
  'previous_company_name', 'total_experience_months', 'sites_worked',
  'emergency_contact_name', 'emergency_contact_relationship', 
  'emergency_contact_phone', 'registration_completed', 
  'declaration_signed', 'declaration_signed_at'
];

const filterForDatabase = (data: Record<string, any>) => {
  return Object.fromEntries(
    Object.entries(data).filter(([key]) => DATABASE_FIELDS.includes(key))
  );
};
```

Update the `saveRegistration` function to use this filter, and in `completeRegistration`, ensure we set `declaration_signed: true` instead of `declaration_agreed`.

This will allow the form to complete successfully by only sending valid database fields.
