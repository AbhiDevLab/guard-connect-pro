import { createClient } from "https://esm.sh/@supabase/supabase-js@2.89.0";
import { jsPDF } from "https://esm.sh/jspdf@2.5.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "No authorization header" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;

    // Verify the user
    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user }, error: userError } = await userClient.auth.getUser();
    if (userError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { guard_id } = await req.json();
    if (!guard_id) {
      return new Response(JSON.stringify({ error: "guard_id is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Use service role for all DB operations
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Verify the user owns this guard profile
    const { data: guard, error: guardError } = await supabase
      .from("guards")
      .select("id, user_id, full_name, phone")
      .eq("id", guard_id)
      .single();

    if (guardError || !guard || guard.user_id !== user.id) {
      return new Response(JSON.stringify({ error: "Guard profile not found or unauthorized" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Fetch registration details
    const { data: reg, error: regError } = await supabase
      .from("guard_registration_details")
      .select("*")
      .eq("guard_id", guard_id)
      .single();

    if (regError || !reg) {
      return new Response(JSON.stringify({ error: "Registration details not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Fetch profile for email
    const { data: profile } = await supabase
      .from("profiles")
      .select("full_name, phone")
      .eq("user_id", user.id)
      .single();

    // Generate PDF
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    let y = 20;

    const addHeader = (text: string) => {
      if (y > 260) { doc.addPage(); y = 20; }
      doc.setFontSize(13);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(30, 58, 138);
      doc.text(text, 14, y);
      y += 2;
      doc.setDrawColor(30, 58, 138);
      doc.line(14, y, pageWidth - 14, y);
      y += 7;
    };

    const addField = (label: string, value: any) => {
      if (y > 275) { doc.addPage(); y = 20; }
      doc.setFontSize(10);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(60, 60, 60);
      doc.text(`${label}:`, 16, y);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(0, 0, 0);
      const val = value === null || value === undefined || value === "" ? "N/A" : String(value);
      doc.text(val, 80, y);
      y += 6;
    };

    const addBoolField = (label: string, value: any) => {
      addField(label, value ? "Yes" : "No");
    };

    // Title
    doc.setFontSize(18);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(30, 58, 138);
    doc.text("Get A Guards", pageWidth / 2, y, { align: "center" });
    y += 8;
    doc.setFontSize(14);
    doc.setTextColor(80, 80, 80);
    doc.text("Guard Registration Form", pageWidth / 2, y, { align: "center" });
    y += 5;
    doc.setFontSize(9);
    doc.setTextColor(120, 120, 120);
    doc.text(`Generated: ${new Date().toLocaleString("en-CA")}`, pageWidth / 2, y, { align: "center" });
    y += 12;

    // Step 1: Personal Information
    addHeader("1. Personal Information");
    addField("Full Name", guard.full_name);
    addField("Father's/Spouse Name", reg.fathers_spouse_name);
    addField("Date of Birth", reg.date_of_birth);
    addField("Gender", reg.gender);
    addField("Phone", guard.phone);
    addField("Address", reg.current_address);
    addField("City", reg.city);
    addField("Province", reg.province);
    addField("Postal Code", reg.postal_code);
    y += 4;

    // Step 2: Identification
    addHeader("2. Identification Details");
    const idTypeMap: Record<string, string> = {
      pr: "Permanent Resident",
      work_permit: "Work Permit",
      study_permit: "Study Permit",
      citizen: "Canadian Citizen",
    };
    addField("ID Type", idTypeMap[reg.gov_id_type || ""] || reg.gov_id_type);
    addField("ID Number", reg.gov_id_number);
    addField("ID Expiry", reg.gov_id_expiry);
    y += 4;

    // Step 3: Security License
    addHeader("3. Security License");
    addField("License Number", reg.security_license_number);
    addField("License Expiry", reg.security_license_expiry);
    addBoolField("First Aid/CPR", reg.has_first_aid_cpr);
    addField("First Aid Expiry", reg.first_aid_cpr_expiry);
    y += 4;

    // Step 4: Certifications
    addHeader("4. Additional Certifications");
    addBoolField("Smart Serve", reg.has_smart_serve);
    addBoolField("WHMIS", reg.has_whmis);
    addBoolField("Use of Force", reg.has_use_of_force);
    addBoolField("Fire Watch", reg.has_fire_watch);
    addField("Other Certifications", reg.other_certifications);
    y += 4;

    // Step 5: Work Eligibility
    addHeader("5. Work Eligibility");
    addField("SIN (Last 3 Digits)", reg.sin_last_three);
    addBoolField("Legally Allowed to Work", reg.legally_allowed_to_work);
    y += 4;

    // Step 6: Availability
    addHeader("6. Availability");
    const shiftMap: Record<string, string> = { day: "Day", night: "Night", both: "Day & Night" };
    const daysMap: Record<string, string> = { weekdays: "Weekdays", weekends: "Weekends", all: "All Days" };
    addField("Preferred Shift", shiftMap[reg.preferred_shift || ""] || reg.preferred_shift);
    addField("Available Days", daysMap[reg.available_days || ""] || reg.available_days);
    addBoolField("Mobile Patrol", reg.can_do_mobile_patrol);
    y += 4;

    // Step 7: Experience
    addHeader("7. Experience");
    addField("Previous Company", reg.previous_company_name);
    addField("Total Experience", reg.total_experience_months ? `${reg.total_experience_months} months` : "N/A");
    addField("Sites Worked", reg.sites_worked?.join(", "));
    y += 4;

    // Step 8: Emergency Contact
    addHeader("8. Emergency Contact");
    addField("Contact Name", reg.emergency_contact_name);
    addField("Relationship", reg.emergency_contact_relationship);
    addField("Phone", reg.emergency_contact_phone);
    y += 4;

    // Step 9: Declaration
    addHeader("9. Declaration");
    addBoolField("Declaration Signed", reg.declaration_signed);
    addField("Signed At", reg.declaration_signed_at ? new Date(reg.declaration_signed_at).toLocaleString("en-CA") : "N/A");

    // Footer
    y += 10;
    if (y > 275) { doc.addPage(); y = 20; }
    doc.setFontSize(8);
    doc.setTextColor(150, 150, 150);
    doc.text("This document was auto-generated by Get A Guards registration system.", pageWidth / 2, y, { align: "center" });

    // Convert to Uint8Array
    const pdfOutput = doc.output("arraybuffer");
    const pdfBytes = new Uint8Array(pdfOutput);

    // Upload to storage
    const filePath = `${guard_id}/registration-form.pdf`;
    const { error: uploadError } = await supabase.storage
      .from("certifications")
      .upload(filePath, pdfBytes, {
        contentType: "application/pdf",
        upsert: true,
      });

    if (uploadError) {
      console.error("Upload error:", uploadError);
      return new Response(JSON.stringify({ error: "Failed to upload PDF" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Generate signed URL (valid for 7 days)
    const { data: signedUrlData, error: signedUrlError } = await supabase.storage
      .from("certifications")
      .createSignedUrl(filePath, 7 * 24 * 60 * 60);

    const pdfUrl = signedUrlData?.signedUrl || null;

    // Send webhook to admin
    const webhookUrl = Deno.env.get("WEBSITE_WEBHOOK_URL");
    if (webhookUrl) {
      const registrationSummary = {
        personal_info: {
          full_name: guard.full_name,
          fathers_spouse_name: reg.fathers_spouse_name,
          date_of_birth: reg.date_of_birth,
          gender: reg.gender,
          phone: guard.phone,
          address: reg.current_address,
          city: reg.city,
          province: reg.province,
          postal_code: reg.postal_code,
        },
        identification: {
          gov_id_type: reg.gov_id_type,
          gov_id_number: reg.gov_id_number,
          gov_id_expiry: reg.gov_id_expiry,
        },
        security_license: {
          license_number: reg.security_license_number,
          license_expiry: reg.security_license_expiry,
          has_first_aid_cpr: reg.has_first_aid_cpr,
          first_aid_cpr_expiry: reg.first_aid_cpr_expiry,
        },
        certifications: {
          smart_serve: reg.has_smart_serve,
          whmis: reg.has_whmis,
          use_of_force: reg.has_use_of_force,
          fire_watch: reg.has_fire_watch,
          other: reg.other_certifications,
        },
        work_eligibility: {
          sin_last_three: reg.sin_last_three,
          legally_allowed_to_work: reg.legally_allowed_to_work,
        },
        availability: {
          preferred_shift: reg.preferred_shift,
          available_days: reg.available_days,
          can_do_mobile_patrol: reg.can_do_mobile_patrol,
        },
        experience: {
          previous_company: reg.previous_company_name,
          total_months: reg.total_experience_months,
          sites_worked: reg.sites_worked,
        },
        emergency_contact: {
          name: reg.emergency_contact_name,
          relationship: reg.emergency_contact_relationship,
          phone: reg.emergency_contact_phone,
        },
        declaration: {
          signed: reg.declaration_signed,
          signed_at: reg.declaration_signed_at,
        },
      };

      try {
        await fetch(webhookUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type: "guard_registration_complete",
            guard_id: guard_id,
            guard_name: guard.full_name,
            guard_email: user.email,
            pdf_url: pdfUrl,
            registration_summary: registrationSummary,
            submitted_at: new Date().toISOString(),
          }),
        });
      } catch (webhookError) {
        console.error("Webhook error (non-blocking):", webhookError);
      }
    }

    return new Response(
      JSON.stringify({ success: true, pdf_url: pdfUrl }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Error:", error);
    return new Response(
      JSON.stringify({ error: error.message || "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
