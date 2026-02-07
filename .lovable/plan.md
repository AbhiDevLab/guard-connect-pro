

# Smart Home Siren Integration with SOS Button

## Overview

Integrate IoT smart sirens (like YoLink) with the existing SOS system so that when a client triggers an emergency, their home siren sounds a loud alarm (110dB) to attract immediate attention and deter threats.

---

## How It Works

When a client presses the SOS button:
1. Current: 911 auto-dial + Twilio calls to emergency contacts + push notifications
2. **New**: Trigger the client's configured smart siren to sound a loud alarm

The siren will continue sounding until:
- The SOS is cancelled by the client
- The SOS is resolved
- A timeout period expires (configurable, e.g., 5 minutes)

---

## Integration Options

YoLink sirens can be triggered through **two main methods**:

### Option A: IFTTT Webhook (Recommended - Easiest Setup)
- Client creates a free IFTTT account and links their YoLink
- IFTTT provides a webhook URL that triggers their siren
- Client pastes this URL into our app settings
- Our backend calls this URL when SOS is triggered

**Pros**: Simple setup, no API keys needed, works with many device brands
**Cons**: Slight delay (~2-5 seconds), requires IFTTT account

### Option B: Direct YoLink API (Advanced)
- Requires YoLink developer credentials (UAC token)
- Direct API call to `Siren.setState` endpoint
- Faster response (~1 second)

**Pros**: Faster, more reliable
**Cons**: More complex setup, requires tech knowledge

---

## Implementation Plan

### 1. Database: Store Client Siren Configuration

Create a new table to store each client's smart device settings:

```text
Table: client_smart_devices
- id (UUID, primary key)
- client_id (UUID, references auth.users)
- device_type (enum: 'siren', 'camera', 'light')
- device_brand (text: 'yolink', 'ifttt', 'home_assistant', 'other')
- webhook_url (text, encrypted)
- device_name (text, e.g., "Living Room Siren")
- is_enabled (boolean)
- last_triggered_at (timestamp)
- created_at / updated_at
```

RLS policies ensure clients can only manage their own devices.

### 2. Settings UI: Add "Smart Devices" Tab

Add a new tab to the Settings page (`src/pages/Settings.tsx`) where clients can:
- Add/remove smart siren devices
- Configure webhook URLs (with validation)
- Test their siren connection
- Enable/disable the integration

The UI will include:
- Step-by-step instructions for setting up IFTTT
- A "Test Siren" button to verify the connection
- Toggle to enable/disable automatic triggering

### 3. Backend: Trigger Siren Edge Function

Create a new edge function `trigger-smart-siren/index.ts` that:
- Accepts an SOS alert ID and action (start/stop)
- Fetches the client's configured devices
- Calls each webhook URL to trigger the siren
- Logs the result for debugging

### 4. Integrate with SOS Flow

Modify `useClientSOS.ts` to call the siren trigger function when:
- SOS is started (sound alarm)
- SOS is cancelled or resolved (stop alarm)

The flow becomes:
```text
Client presses SOS → 
  1. Create SOS record in database
  2. Start GPS tracking
  3. Begin 10-second countdown
  4. [NEW] Trigger smart siren webhook
  5. After countdown: dial 911 + call emergency contacts
```

---

## Technical Details

### Edge Function: trigger-smart-siren

```typescript
// Pseudocode
async function handler(req) {
  const { sos_id, action } = await req.json();
  
  // Get SOS alert to find client_id
  const sosAlert = await getSOSAlert(sos_id);
  
  // Get client's configured devices
  const devices = await getClientDevices(sosAlert.client_id);
  
  // Trigger each enabled siren
  for (const device of devices) {
    if (device.device_type === 'siren' && device.is_enabled) {
      await fetch(device.webhook_url, {
        method: 'POST',
        body: JSON.stringify({ action }) // 'start' or 'stop'
      });
    }
  }
  
  return { triggered: devices.length };
}
```

### IFTTT Setup Instructions (for UI)

The settings page will include a guide:
1. Go to ifttt.com and create a free account
2. Search for "Webhooks" and connect it
3. Search for "YoLink" and connect your account
4. Create an Applet: "If Webhook received, Then Start YoLink siren"
5. Copy your Webhook URL and paste it in our app

---

## Files to Create/Modify

| File | Action | Purpose |
|------|--------|---------|
| `supabase/migrations/xxx_client_smart_devices.sql` | Create | New table for device storage |
| `supabase/functions/trigger-smart-siren/index.ts` | Create | Backend webhook caller |
| `src/hooks/useSmartDevices.ts` | Create | CRUD operations for devices |
| `src/components/settings/SmartDevicesSettings.tsx` | Create | UI for device management |
| `src/pages/Settings.tsx` | Modify | Add "Smart Devices" tab |
| `src/hooks/useClientSOS.ts` | Modify | Trigger siren on SOS |

---

## Future Enhancements

Once the basic integration is working, we can expand to support:
- Smart lights (flash red during emergency)
- Smart cameras (start recording)
- Home Assistant direct integration
- Multiple sirens in different locations
- Scheduled test reminders

---

## Summary

This implementation adds IoT siren support to your SOS system through a flexible webhook-based approach that works with IFTTT (easy) or direct API calls (advanced). Clients configure their devices in Settings, and when they trigger SOS, their home siren sounds automatically to attract attention and deter threats.

