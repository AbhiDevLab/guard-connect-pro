import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, ChevronRight, Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { Progress } from "@/components/ui/progress";
import { useGuardRegistration } from "@/hooks/useGuardRegistration";
import { PersonalInfoStep } from "./PersonalInfoStep";
import { IdentificationStep } from "./IdentificationStep";
import { SecurityLicenseStep } from "./SecurityLicenseStep";
import { CertificationsStep } from "./CertificationsStep";
import { WorkEligibilityStep } from "./WorkEligibilityStep";
import { AvailabilityStep } from "./AvailabilityStep";
import { ExperienceStep } from "./ExperienceStep";
import { EmergencyContactStep } from "./EmergencyContactStep";
import { DeclarationStep } from "./DeclarationStep";

const registrationSchema = z.object({
  // Personal Info
  full_name: z.string().min(2, "Full name is required"),
  fathers_spouse_name: z.string().optional(),
  date_of_birth: z.string().min(1, "Date of birth is required"),
  gender: z.enum(["male", "female", "other"]),
  phone: z.string().min(10, "Valid phone number is required"),
  email: z.string().email(),
  current_address: z.string().min(5, "Address is required"),
  city: z.string().min(2, "City is required"),
  province: z.string().min(2, "Province is required"),
  postal_code: z.string().min(3, "Postal code is required"),
  
  // Identification
  gov_id_type: z.enum(["pr", "work_permit", "study_permit", "citizen"]),
  gov_id_number: z.string().min(1, "ID number is required"),
  gov_id_expiry: z.string().min(1, "Expiry date is required"),
  
  // Security License
  security_license_number: z.string().min(1, "License number is required"),
  security_license_expiry: z.string().min(1, "License expiry is required"),
  has_first_aid_cpr: z.boolean().default(false),
  first_aid_cpr_expiry: z.string().optional(),
  
  // Certifications
  has_smart_serve: z.boolean().default(false),
  has_whmis: z.boolean().default(false),
  has_use_of_force: z.boolean().default(false),
  has_fire_watch: z.boolean().default(false),
  other_certifications: z.string().optional(),
  
  // Work Eligibility
  sin_last_three: z.string().length(3, "Enter last 3 digits of SIN"),
  legally_allowed_to_work: z.boolean(),
  
  // Availability
  preferred_shift: z.enum(["day", "night", "both"]),
  available_days: z.enum(["weekdays", "weekends", "all"]),
  can_do_mobile_patrol: z.boolean().default(false),
  
  // Experience
  previous_company_name: z.string().optional(),
  total_experience_months: z.number().min(0).default(0),
  sites_worked: z.array(z.string()).default([]),
  
  // Emergency Contact
  emergency_contact_name: z.string().min(2, "Contact name is required"),
  emergency_contact_relationship: z.string().min(2, "Relationship is required"),
  emergency_contact_phone: z.string().min(10, "Valid phone number is required"),
  
  // Declaration
  declaration_agreed: z.boolean().refine(val => val === true, "You must agree to the declaration"),
  applicant_signature: z.string().min(2, "Signature is required"),
});

type RegistrationFormData = z.infer<typeof registrationSchema>;

const steps = [
  { id: 1, title: "Personal Info", description: "Basic details" },
  { id: 2, title: "Identification", description: "Government ID" },
  { id: 3, title: "Security License", description: "License details" },
  { id: 4, title: "Certifications", description: "Additional licenses" },
  { id: 5, title: "Work Eligibility", description: "Legal status" },
  { id: 6, title: "Availability", description: "Shift preferences" },
  { id: 7, title: "Experience", description: "Work history" },
  { id: 8, title: "Emergency Contact", description: "Contact person" },
  { id: 9, title: "Declaration", description: "Final submission" },
];

interface GuardRegistrationFormProps {
  guardId: string;
  userEmail: string;
  userName: string;
  onComplete: () => void;
}

export function GuardRegistrationForm({ 
  guardId, 
  userEmail, 
  userName,
  onComplete 
}: GuardRegistrationFormProps) {
  const [currentStep, setCurrentStep] = useState(1);
  const { registration, loading, saving, saveRegistration, completeRegistration, initializeRegistration } = useGuardRegistration(guardId);

  const form = useForm<RegistrationFormData>({
    resolver: zodResolver(registrationSchema),
    defaultValues: {
      full_name: userName || "",
      email: userEmail || "",
      fathers_spouse_name: "",
      date_of_birth: "",
      gender: undefined,
      phone: "",
      current_address: "",
      city: "",
      province: "",
      postal_code: "",
      gov_id_type: undefined,
      gov_id_number: "",
      gov_id_expiry: "",
      security_license_number: "",
      security_license_expiry: "",
      has_first_aid_cpr: false,
      first_aid_cpr_expiry: "",
      has_smart_serve: false,
      has_whmis: false,
      has_use_of_force: false,
      has_fire_watch: false,
      other_certifications: "",
      sin_last_three: "",
      legally_allowed_to_work: true,
      preferred_shift: undefined,
      available_days: undefined,
      can_do_mobile_patrol: false,
      previous_company_name: "",
      total_experience_months: 0,
      sites_worked: [],
      emergency_contact_name: "",
      emergency_contact_relationship: "",
      emergency_contact_phone: "",
      declaration_agreed: false,
      applicant_signature: "",
    },
  });

  // Initialize registration on mount
  useEffect(() => {
    if (guardId && !registration && !loading) {
      initializeRegistration();
    }
  }, [guardId, registration, loading, initializeRegistration]);

  // Load existing data into form
  useEffect(() => {
    if (registration) {
      const existingData = {
        fathers_spouse_name: registration.fathers_spouse_name || "",
        date_of_birth: registration.date_of_birth || "",
        gender: registration.gender,
        current_address: registration.current_address || "",
        city: registration.city || "",
        province: registration.province || "",
        postal_code: registration.postal_code || "",
        gov_id_type: registration.gov_id_type,
        gov_id_number: registration.gov_id_number || "",
        gov_id_expiry: registration.gov_id_expiry || "",
        security_license_number: registration.security_license_number || "",
        security_license_expiry: registration.security_license_expiry || "",
        has_first_aid_cpr: registration.has_first_aid_cpr || false,
        first_aid_cpr_expiry: registration.first_aid_cpr_expiry || "",
        has_smart_serve: registration.has_smart_serve || false,
        has_whmis: registration.has_whmis || false,
        has_use_of_force: registration.has_use_of_force || false,
        has_fire_watch: registration.has_fire_watch || false,
        other_certifications: registration.other_certifications || "",
        sin_last_three: registration.sin_last_three || "",
        legally_allowed_to_work: registration.legally_allowed_to_work ?? true,
        preferred_shift: registration.preferred_shift,
        available_days: registration.available_days,
        can_do_mobile_patrol: registration.can_do_mobile_patrol || false,
        previous_company_name: registration.previous_company_name || "",
        total_experience_months: registration.total_experience_months || 0,
        sites_worked: registration.sites_worked || [],
        emergency_contact_name: registration.emergency_contact_name || "",
        emergency_contact_relationship: registration.emergency_contact_relationship || "",
        emergency_contact_phone: registration.emergency_contact_phone || "",
      };
      
      Object.entries(existingData).forEach(([key, value]) => {
        if (value !== undefined) {
          form.setValue(key as keyof RegistrationFormData, value as any);
        }
      });
    }
  }, [registration, form]);

  const progress = (currentStep / steps.length) * 100;

  const validateCurrentStep = async () => {
    const fieldsToValidate: Record<number, (keyof RegistrationFormData)[]> = {
      1: ["full_name", "date_of_birth", "gender", "phone", "current_address", "city", "province", "postal_code"],
      2: ["gov_id_type", "gov_id_number", "gov_id_expiry"],
      3: ["security_license_number", "security_license_expiry"],
      4: [],
      5: ["sin_last_three", "legally_allowed_to_work"],
      6: ["preferred_shift", "available_days"],
      7: [],
      8: ["emergency_contact_name", "emergency_contact_relationship", "emergency_contact_phone"],
      9: ["declaration_agreed", "applicant_signature"],
    };

    const fields = fieldsToValidate[currentStep];
    if (fields.length === 0) return true;

    const result = await form.trigger(fields);
    return result;
  };

  const handleNext = async () => {
    const isValid = await validateCurrentStep();
    if (!isValid) return;

    // Save current step data
    const formData = form.getValues();
    await saveRegistration(formData);

    if (currentStep < steps.length) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handlePrevious = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleSubmit = async () => {
    const isValid = await form.trigger();
    if (!isValid) return;

    const formData = form.getValues();
    const result = await completeRegistration(formData);
    
    if (!result.error) {
      onComplete();
    }
  };

  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return <PersonalInfoStep form={form} />;
      case 2:
        return <IdentificationStep form={form} />;
      case 3:
        return <SecurityLicenseStep form={form} />;
      case 4:
        return <CertificationsStep form={form} />;
      case 5:
        return <WorkEligibilityStep form={form} />;
      case 6:
        return <AvailabilityStep form={form} />;
      case 7:
        return <ExperienceStep form={form} />;
      case 8:
        return <EmergencyContactStep form={form} />;
      case 9:
        return <DeclarationStep form={form} />;
      default:
        return null;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      {/* Progress Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm text-muted-foreground">
            Step {currentStep} of {steps.length}
          </span>
          <span className="text-sm font-medium text-primary">
            {Math.round(progress)}% Complete
          </span>
        </div>
        <Progress value={progress} className="h-2" />
        
        {/* Step Indicators */}
        <div className="hidden md:flex justify-between mt-4">
          {steps.map((step) => (
            <div 
              key={step.id}
              className={`flex flex-col items-center ${
                step.id === currentStep 
                  ? "text-primary" 
                  : step.id < currentStep 
                    ? "text-primary/60" 
                    : "text-muted-foreground"
              }`}
            >
              <div 
                className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium border-2 ${
                  step.id < currentStep 
                    ? "bg-primary border-primary text-primary-foreground" 
                    : step.id === currentStep 
                      ? "border-primary text-primary" 
                      : "border-muted text-muted-foreground"
                }`}
              >
                {step.id < currentStep ? <Check className="w-4 h-4" /> : step.id}
              </div>
              <span className="text-xs mt-1 hidden lg:block">{step.title}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Form Content */}
      <Form {...form}>
        <form onSubmit={(e) => e.preventDefault()}>
          <div className="glass-card p-6 md:p-8 min-h-[400px]">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentStep}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.2 }}
              >
                {renderStep()}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Navigation Buttons */}
          <div className="flex justify-between mt-6">
            <Button
              type="button"
              variant="outline"
              onClick={handlePrevious}
              disabled={currentStep === 1 || saving}
            >
              <ChevronLeft className="w-4 h-4 mr-2" />
              Previous
            </Button>

            {currentStep < steps.length ? (
              <Button
                type="button"
                onClick={handleNext}
                disabled={saving}
              >
                {saving ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    Next
                    <ChevronRight className="w-4 h-4 ml-2" />
                  </>
                )}
              </Button>
            ) : (
              <Button
                type="button"
                variant="hero"
                onClick={handleSubmit}
                disabled={saving}
              >
                {saving ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Submitting...
                  </>
                ) : (
                  <>
                    <Check className="w-4 h-4 mr-2" />
                    Complete Registration
                  </>
                )}
              </Button>
            )}
          </div>
        </form>
      </Form>
    </div>
  );
}
