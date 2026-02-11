
# Make Profile Information Editable in Settings

## Overview
Enhance the Settings profile page to include additional editable personal information fields (date of birth, gender, address, city, province, postal code) so users can update their details at any time after registration.

## What Changes

### 1. Database Update
Add new columns to the `profiles` table so all user roles (Client, Guard, Admin) can store and edit extended personal information:
- `date_of_birth` (date)
- `gender` (text)
- `current_address` (text)
- `city` (text)
- `province` (text)
- `postal_code` (text)

### 2. Settings Profile Tab Enhancement
Expand the Profile tab in Settings (`src/pages/Settings.tsx`) to include editable fields for:
- Date of Birth (date picker)
- Gender (radio group: Male / Female / Other)
- Street Address (text area)
- City, Province, Postal Code (text inputs in a grid)

These will be grouped under a "Personal Details" section with proper labels and layout, matching the existing design style.

### 3. Data Sync for Guards
For users with the Guard role, when they save profile changes, the corresponding fields in `guard_registration_details` will also be updated to keep data consistent.

## Technical Details

### Database Migration
```sql
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS date_of_birth date,
  ADD COLUMN IF NOT EXISTS gender text,
  ADD COLUMN IF NOT EXISTS current_address text,
  ADD COLUMN IF NOT EXISTS city text,
  ADD COLUMN IF NOT EXISTS province text,
  ADD COLUMN IF NOT EXISTS postal_code text;
```

### Files Modified
- **`src/pages/Settings.tsx`** -- Add new state variables, fetch/save logic for the new fields, and render additional form inputs (date input, radio group for gender, address fields in a grid layout)

### Save Logic
The existing `handleSaveProfile` function will be extended to include the new fields in the upsert call. For guard users, a secondary update to `guard_registration_details` will sync address and personal info changes.
