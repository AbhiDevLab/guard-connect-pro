

# Fix: Guard Dashboard Showing Old Name

## Problem
The guard dashboard greeting ("Good Morning, Jai") reads the name from auth user metadata set during signup. When you update your name in Settings, it saves to the `profiles` table but the dashboard never reads from there.

## Solution
Update `GuardDashboard.tsx` (and any other dashboards with the same issue) to fetch the display name from the `profiles` table instead of `user_metadata`.

Additionally, update the Settings page so that when a name is saved, it also updates the auth user metadata via `supabase.auth.updateUser()` to keep both in sync.

## Changes

### 1. `src/pages/GuardDashboard.tsx`
- Add a query to fetch the user's profile from the `profiles` table
- Change `userName` to use `profile.full_name` first, falling back to `user_metadata.full_name`

### 2. `src/pages/Settings.tsx`
- When saving the profile name, also call `supabase.auth.updateUser({ data: { full_name: newName } })` to keep auth metadata in sync

### 3. Check other dashboards
- `src/pages/ClientDashboard.tsx` likely has the same issue and will be fixed the same way

## Technical Details
- The `profiles` table already has a `full_name` column and RLS policies allowing users to read their own profile
- `supabase.auth.updateUser()` updates the JWT metadata so `user_metadata.full_name` stays current for future sessions
- This ensures the name is consistent everywhere regardless of which source is read

