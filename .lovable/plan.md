
# Uber-Style Broadcast Booking System for Guards

## Overview

Transform the current booking system from a targeted request model to a broadcast alert model where ALL guards receive notifications for new bookings and can compete to accept them on a first-come, first-served basis.

---

## Current State vs. Proposed State

```text
CURRENT FLOW:
Client selects specific guard → Only that guard sees the request → Guard accepts/declines

PROPOSED FLOW (Uber-style):
Client creates booking → ALL guards receive instant notification → First guard to accept wins the job
```

---

## Implementation Components

### 1. Database Changes

**Update RLS Policies for Broadcast Access**

Currently, guards can ONLY see and update bookings where they are already assigned (`guard_id = their_id`). We need to add policies allowing:
- Guards to VIEW "open" bookings (`status = 'pending'` AND `guard_id IS NULL`)
- Guards to CLAIM open bookings (UPDATE to set themselves as `guard_id`)

**New Policies Required:**
- `Guards can view open booking requests` - SELECT policy for pending bookings with no guard
- `Guards can claim open bookings` - UPDATE policy allowing guards to set themselves as `guard_id` on unclaimed bookings

### 2. Broadcast Notification System

**Modify Booking Creation** (`src/hooks/useBookings.ts`)

When a booking is created:
1. Set initial status to `pending` (no specific guard pre-assigned)
2. Fetch ALL guard `user_id`s from the `guards` table
3. Send push notifications to the entire fleet simultaneously
4. Create in-app alerts for all guards

**Notification Payload:**
```javascript
{
  title: "🚨 New Booking Available!",
  body: "Event Security at Downtown Toronto - $280 for 4 hours",
  tag: "new-booking-broadcast",
  data: { bookingId, type: "booking_broadcast" }
}
```

### 3. Guard Requests Hook Enhancement

**Modify** `src/hooks/useGuardBookingRequests.ts`:

- Query for BOTH:
  - Direct requests (`guard_id = guardId` AND `status = 'requested'`)
  - Open broadcast requests (`guard_id IS NULL` AND `status = 'pending'`)
  
- Add race-condition protection in `acceptRequest`:
  ```javascript
  // Only update if guard_id is still null (prevents double-booking)
  .eq('guard_id', null)
  .eq('status', 'pending')
  ```

- After accepting, the guard cannot decline (booking moves to `awaiting_payment`)

### 4. Real-Time Updates for Guards

**Add Supabase Realtime subscription** for broadcast bookings:

Guards need to see new bookings appear in real-time without refreshing. Subscribe to:
```javascript
filter: `status=eq.pending,guard_id=is.null`
```

When a booking is claimed by another guard, it should disappear from other guards' lists in real-time.

### 5. UI Components Update

**Modify** `src/components/guard/BookingRequestsCard.tsx`:

- Add visual distinction between request types:
  - **"Direct Request"** badge (gold) - Client specifically requested this guard
  - **"Open Request"** badge (green) - Available to all guards
  
- For broadcast requests:
  - Show "Claim Job" button instead of "Accept"
  - Hide "Decline" button (guards simply ignore if not interested)
  - Add urgency indicator ("3 guards viewing")

- Add countdown/timer to create urgency (like Uber)

**New Component**: `src/components/guard/BroadcastRequestCard.tsx`
- Dedicated card design for broadcast requests
- Animated entry when new requests arrive
- Sound notification option for mobile

### 6. Acceptance Lock Mechanism

**Enforce "No Rejection After Acceptance" Rule:**

Once a guard accepts (status becomes `awaiting_payment`):
- Remove decline/cancel options from UI
- Backend: RLS policy prevents guards from reverting status after acceptance
- Only allow cancellation with penalty or admin intervention

---

## Technical Implementation Steps

### Step 1: Database Migration
```sql
-- Add policy for guards to view open bookings
CREATE POLICY "Guards can view open booking requests" 
ON public.bookings FOR SELECT 
USING (
  status = 'pending' 
  AND guard_id IS NULL 
  AND EXISTS (SELECT 1 FROM guards WHERE guards.user_id = auth.uid())
);

-- Add policy for guards to claim open bookings
CREATE POLICY "Guards can claim open bookings" 
ON public.bookings FOR UPDATE 
USING (
  status = 'pending' 
  AND guard_id IS NULL 
  AND EXISTS (SELECT 1 FROM guards WHERE guards.user_id = auth.uid())
)
WITH CHECK (
  guard_id IN (SELECT id FROM guards WHERE user_id = auth.uid())
);
```

### Step 2: Update Booking Creation Hook
Modify `createBooking` in `useBookings.ts`:
- Remove logic that sets `guard_id` from preferred guard (make it truly broadcast)
- Fetch all guards and send batch notifications
- Add background notification via edge function

### Step 3: Create Broadcast Notification Edge Function
New edge function: `broadcast-booking-alert/index.ts`
- Accepts booking details
- Fetches all active guards
- Sends push notifications to entire fleet
- Creates in-app alerts for each guard

### Step 4: Update Guard Requests Hook
Modify `useGuardBookingRequests.ts`:
- Change query to include broadcast bookings
- Add atomic "claim" operation with race-condition protection
- Update realtime subscription for broader scope

### Step 5: UI Enhancements
- Update `BookingRequestsCard.tsx` with dual-request display
- Add urgency indicators and animations
- Implement acceptance lock (hide decline after accept)

---

## Edge Cases Handled

| Scenario | Solution |
|----------|----------|
| Two guards click "Accept" simultaneously | Database constraint ensures only first update succeeds; second guard sees "Already claimed" |
| Guard accepts then wants to cancel | UI hides cancel option; backend policy prevents status rollback |
| Client wants specific guard | Keep option in booking flow to "Request specific guard" as fallback |
| Guard offline when booking created | They see it when they return (sorted by created_at, newest first) |
| No guards accept for 30 minutes | Future: Auto-escalate or notify admin |

---

## Files to Create/Modify

| File | Action |
|------|--------|
| `supabase/migrations/xxx_broadcast_booking_policies.sql` | Create (new RLS policies) |
| `src/hooks/useBookings.ts` | Modify (broadcast notification logic) |
| `src/hooks/useGuardBookingRequests.ts` | Modify (query + claim logic) |
| `src/components/guard/BookingRequestsCard.tsx` | Modify (UI for broadcast vs direct) |
| `supabase/functions/broadcast-booking-alert/index.ts` | Create (fleet notification) |
| `supabase/config.toml` | Modify (register new function) |

---

## Summary

This implementation transforms your booking system into a competitive, Uber-like marketplace where:

1. **All guards** receive instant notifications when a booking is created
2. **First guard to accept** wins the job (race-condition protected)
3. **Acceptance is binding** - guards cannot reject after accepting
4. **Payment follows acceptance** - existing flow where client pays after guard commits

The system maintains the existing "pay after acceptance" workflow while adding the broadcast alert mechanism that makes guard availability highly responsive.
