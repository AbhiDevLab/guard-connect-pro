import { z } from "zod";

// Canadian phone number regex (accepts various formats)
const canadianPhoneRegex = /^(\+?1)?[-.\s]?\(?[2-9]\d{2}\)?[-.\s]?\d{3}[-.\s]?\d{4}$/;

// Canadian postal code regex (format: A1A 1A1 or A1A1A1)
const canadianPostalCodeRegex = /^[ABCEGHJ-NPRSTVXY]\d[ABCEGHJ-NPRSTV-Z][\s-]?\d[ABCEGHJ-NPRSTV-Z]\d$/i;

// Ontario Security Guard License format (typically 8-9 digits)
const ontarioSecurityLicenseRegex = /^\d{8,9}$/;

// SIN last 3 digits (only numbers)
const sinLastThreeRegex = /^\d{3}$/;

// Helper to check if date is in the future
const isFutureDate = (dateString: string): boolean => {
  if (!dateString) return false;
  const date = new Date(dateString);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return date > today;
};

// Helper to check if date is valid and person is at least 18 years old
const isAdultDOB = (dateString: string): boolean => {
  if (!dateString) return false;
  const dob = new Date(dateString);
  const today = new Date();
  const age = today.getFullYear() - dob.getFullYear();
  const monthDiff = today.getMonth() - dob.getMonth();
  
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
    return age - 1 >= 18;
  }
  return age >= 18;
};

// Helper to check if date is not too far in the future (max 10 years)
const isReasonableExpiryDate = (dateString: string): boolean => {
  if (!dateString) return false;
  const date = new Date(dateString);
  const maxDate = new Date();
  maxDate.setFullYear(maxDate.getFullYear() + 10);
  return date <= maxDate;
};

export const guardRegistrationSchema = z.object({
  // Personal Info
  full_name: z.string()
    .min(2, "Full name must be at least 2 characters")
    .max(100, "Full name must be less than 100 characters")
    .regex(/^[a-zA-Z\s'-]+$/, "Name can only contain letters, spaces, hyphens, and apostrophes"),
  
  fathers_spouse_name: z.string()
    .max(100, "Name must be less than 100 characters")
    .regex(/^[a-zA-Z\s'-]*$/, "Name can only contain letters, spaces, hyphens, and apostrophes")
    .optional()
    .or(z.literal("")),
  
  date_of_birth: z.string()
    .min(1, "Date of birth is required")
    .refine(isAdultDOB, "You must be at least 18 years old to register"),
  
  gender: z.enum(["male", "female", "other"], {
    errorMap: () => ({ message: "Please select a gender" })
  }),
  
  phone: z.string()
    .min(10, "Phone number is required")
    .regex(canadianPhoneRegex, "Please enter a valid Canadian phone number (e.g., 416-555-1234)"),
  
  email: z.string()
    .email("Please enter a valid email address")
    .max(255, "Email must be less than 255 characters"),
  
  current_address: z.string()
    .min(5, "Address must be at least 5 characters")
    .max(200, "Address must be less than 200 characters"),
  
  city: z.string()
    .min(2, "City is required")
    .max(50, "City must be less than 50 characters")
    .regex(/^[a-zA-Z\s'-]+$/, "City can only contain letters"),
  
  province: z.string()
    .min(2, "Province is required")
    .max(50, "Province must be less than 50 characters"),
  
  postal_code: z.string()
    .min(1, "Postal code is required")
    .regex(canadianPostalCodeRegex, "Please enter a valid Canadian postal code (e.g., M5V 1J2)"),
  
  // Identification
  gov_id_type: z.enum(["pr", "work_permit", "study_permit", "citizen"], {
    errorMap: () => ({ message: "Please select an ID type" })
  }),
  
  gov_id_number: z.string()
    .min(5, "ID number must be at least 5 characters")
    .max(20, "ID number must be less than 20 characters")
    .regex(/^[A-Za-z0-9-]+$/, "ID number can only contain letters, numbers, and hyphens"),
  
  gov_id_expiry: z.string()
    .min(1, "Expiry date is required")
    .refine(isFutureDate, "ID expiry date must be in the future")
    .refine(isReasonableExpiryDate, "Expiry date seems too far in the future"),
  
  // Security License
  security_license_number: z.string()
    .min(8, "License number must be at least 8 digits")
    .max(9, "License number must be 8-9 digits")
    .regex(ontarioSecurityLicenseRegex, "Ontario Security License must be 8-9 digits (e.g., 12345678)"),
  
  security_license_expiry: z.string()
    .min(1, "License expiry is required")
    .refine(isFutureDate, "License must not be expired"),
  
  has_first_aid_cpr: z.boolean().default(false),
  
  first_aid_cpr_expiry: z.string()
    .optional()
    .refine((val) => {
      if (!val || val === "") return true;
      return isFutureDate(val);
    }, "First Aid/CPR certificate must not be expired"),
  
  // Certifications
  has_smart_serve: z.boolean().default(false),
  has_whmis: z.boolean().default(false),
  has_use_of_force: z.boolean().default(false),
  has_fire_watch: z.boolean().default(false),
  other_certifications: z.string().max(500, "Must be less than 500 characters").optional(),
  
  // Work Eligibility
  sin_last_three: z.string()
    .length(3, "Enter exactly 3 digits")
    .regex(sinLastThreeRegex, "SIN must contain only numbers"),
  
  legally_allowed_to_work: z.boolean().refine(val => val === true, "You must be legally allowed to work in Canada"),
  
  // Availability
  preferred_shift: z.enum(["day", "night", "both"], {
    errorMap: () => ({ message: "Please select a preferred shift" })
  }),
  
  available_days: z.enum(["weekdays", "weekends", "all"], {
    errorMap: () => ({ message: "Please select available days" })
  }),
  
  can_do_mobile_patrol: z.boolean().default(false),
  
  // Experience
  previous_company_name: z.string()
    .max(100, "Company name must be less than 100 characters")
    .optional(),
  
  total_experience_months: z.number()
    .min(0, "Experience cannot be negative")
    .max(600, "Experience seems unrealistic (max 50 years)")
    .default(0),
  
  sites_worked: z.array(z.string()).default([]),
  
  // Emergency Contact
  emergency_contact_name: z.string()
    .min(2, "Contact name is required")
    .max(100, "Name must be less than 100 characters")
    .regex(/^[a-zA-Z\s'-]+$/, "Name can only contain letters"),
  
  emergency_contact_relationship: z.string()
    .min(2, "Relationship is required")
    .max(50, "Must be less than 50 characters"),
  
  emergency_contact_phone: z.string()
    .min(10, "Phone number is required")
    .regex(canadianPhoneRegex, "Please enter a valid Canadian phone number"),
  
  // Declaration
  declaration_agreed: z.boolean().refine(val => val === true, "You must agree to the declaration"),
  applicant_signature: z.string()
    .min(2, "Please type your full name as signature")
    .max(100, "Signature must be less than 100 characters"),
});

export type GuardRegistrationFormData = z.infer<typeof guardRegistrationSchema>;

// Field validation groups for step-by-step validation
export const stepValidationFields: Record<number, (keyof GuardRegistrationFormData)[]> = {
  1: ["full_name", "date_of_birth", "gender", "phone", "current_address", "city", "province", "postal_code"],
  2: ["gov_id_type", "gov_id_number", "gov_id_expiry"],
  3: ["security_license_number", "security_license_expiry"],
  4: [], // Certifications are optional
  5: ["sin_last_three", "legally_allowed_to_work"],
  6: ["preferred_shift", "available_days"],
  7: [], // Experience is optional
  8: ["emergency_contact_name", "emergency_contact_relationship", "emergency_contact_phone"],
  9: ["declaration_agreed", "applicant_signature"],
};
