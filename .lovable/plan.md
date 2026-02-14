

# Generate PDF on Guard Registration Completion

## Overview
When a guard completes registration (clicks "Complete Registration" on Step 9), the system will generate a professional PDF containing all their submitted details, save it to file storage, and send it to the external WordPress admin via webhook.

## Architecture

The PDF will be generated server-side using a backend function to avoid heavy client-side libraries.

```text
Guard completes registration
        |
        v
Frontend calls "generate-registration-pdf" edge function
        |
        v
Edge function:
  1. Fetches all registration data + guard profile from DB
  2. Generates PDF using jsPDF (Deno-compatible)
  3. Uploads PDF to storage bucket "certifications"
  4. Sends PDF URL + registration data to WEBSITE_WEBHOOK_URL
  5. Returns PDF URL to frontend
        |
        v
Frontend shows success with "Download PDF" option
```

## Implementation Steps

### 1. Create a new storage policy
Allow the backend function (using service role) to upload PDFs to the existing `certifications` bucket. No migration needed since service role bypasses RLS.

### 2. Create Edge Function: `generate-registration-pdf`
- **Location**: `supabase/functions/generate-registration-pdf/index.ts`
- Accepts `guard_id` in the POST body
- Authenticates the user and verifies they own the guard profile
- Fetches complete data from `guard_registration_details`, `guards`, and `profiles` tables
- Generates a structured PDF with all 9 steps of registration data:
  - Personal Info (name, DOB, gender, address, etc.)
  - Identification (ID type, number, expiry)
  - Security License (license number, expiry, First Aid/CPR)
  - Certifications (Smart Serve, WHMIS, Use of Force, Fire Watch)
  - Work Eligibility (SIN last 3, legal work status)
  - Availability (shift preference, available days, mobile patrol)
  - Experience (previous company, months, sites)
  - Emergency Contact (name, relationship, phone)
  - Declaration (signature, date)
- Uploads the PDF to `certifications/{guard_id}/registration-form.pdf`
- Sends webhook notification to the WordPress admin with:
  - PDF download URL (signed URL)
  - Registration summary data
  - Guard name, email, and ID
- Returns the signed PDF URL to the client

### 3. Update `completeRegistration` in `useGuardRegistration.ts`
After successfully saving the registration data, call the `generate-registration-pdf` edge function to trigger PDF generation and admin notification.

### 4. Update Registration Success Screen
On the `GuardRegistration.tsx` success screen, optionally show a "Download Registration PDF" button if the PDF URL is available.

## Technical Details

### PDF Generation Approach
Use manual PDF construction with `jsPDF` via ESM import in Deno. The PDF will include:
- Company header/logo text ("Get A Guards - Guard Registration Form")
- Section headers matching the 9 registration steps
- Formatted key-value pairs for each field
- Declaration section with signature and date
- Generated timestamp

### Webhook Payload to Admin
```json
{
  "type": "guard_registration_complete",
  "guard_id": "uuid",
  "guard_name": "JAI SINGH",
  "guard_email": "email@example.com",
  "pdf_url": "signed-url-to-pdf",
  "registration_summary": { ... all fields ... },
  "submitted_at": "ISO timestamp"
}
```

### Files to Create/Modify
- **Create**: `supabase/functions/generate-registration-pdf/index.ts` -- Edge function for PDF generation, storage upload, and webhook
- **Modify**: `src/hooks/useGuardRegistration.ts` -- Call the edge function after successful registration completion
- **Modify**: `src/pages/GuardRegistration.tsx` -- Add optional PDF download button on success screen

