# Uber-Style Broadcast Booking System for Guards

## Status: ✅ IMPLEMENTED

---

## What Was Built

### 1. Database Changes ✅
- Added RLS policy "Guards can view open booking requests" - allows guards to see pending bookings with no guard assigned
- Added RLS policy "Guards can claim open bookings" - allows guards to claim unclaimed bookings atomically

### 2. Broadcast Notification Edge Function ✅
- Created `supabase/functions/broadcast-booking-alert/index.ts`
- Sends push notifications to ALL guards when a new booking is created
- Creates in-app alerts for every guard simultaneously
- Registered in `supabase/config.toml`

### 3. Updated Booking Creation ✅
- Modified `src/hooks/useBookings.ts`
- Bookings without a specific guard are broadcast to all guards (status: 'pending')
- Bookings with a preferred guard go directly to that guard (status: 'requested')
- Calls broadcast-booking-alert edge function for fleet-wide notifications

### 4. Guard Requests Hook ✅
- Modified `src/hooks/useGuardBookingRequests.ts`
- Fetches BOTH direct requests AND open broadcast requests
- Added `claimRequest()` with race-condition protection using atomic update
- Real-time subscription catches all booking changes instantly

### 5. UI Components ✅
- Updated `src/components/guard/BookingRequestsCard.tsx`
- Visual distinction between "Direct Requests" (gold/warning) and "Open Jobs" (green/success)
- "Claim This Job" button for broadcast requests (single action)
- Accept/Decline buttons for direct requests
- Separated sections for clarity

### 6. Booking Page Update ✅
- Updated `src/pages/BookGuard.tsx`
- Shows "All guards will be notified" when no specific guard selected
- Shows "Requesting: [Guard Name]" when specific guard selected

---

## Flow Summary

```
CLIENT CREATES BOOKING
        │
        ├── With preferred guard? ──► Direct request to that guard only
        │                              (status: 'requested')
        │
        └── No preferred guard? ──► Broadcast to ALL guards
                                    (status: 'pending')
                                    │
                                    ▼
                            All guards see it in real-time
                                    │
                                    ▼
                            First guard to click "Claim" wins
                            (atomic update prevents race conditions)
                                    │
                                    ▼
                            Booking moves to 'awaiting_payment'
                            Client notified to complete payment
```

---

## Race Condition Protection

The `claimRequest()` function uses an atomic update:
```javascript
.eq('id', bookingId)
.is('guard_id', null)  // Only succeeds if still unclaimed
.eq('status', 'pending')
```

If two guards click simultaneously, only one succeeds. The other sees "Already Claimed" toast.

---

## Acceptance Lock

Once a guard accepts/claims a booking:
- Status changes to `awaiting_payment`
- No UI option to decline after acceptance
- RLS policy prevents status rollback
- Guard is committed to the job
