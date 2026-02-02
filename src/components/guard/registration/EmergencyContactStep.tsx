import { UseFormReturn } from "react-hook-form";
import { FormField, FormItem, FormLabel, FormControl, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Phone } from "lucide-react";

interface EmergencyContactStepProps {
  form: UseFormReturn<any>;
}

export function EmergencyContactStep({ form }: EmergencyContactStepProps) {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 mb-4">
        <Phone className="w-5 h-5 text-primary" />
        <h3 className="text-lg font-semibold text-foreground">Emergency Contact</h3>
      </div>

      <p className="text-sm text-muted-foreground">
        Please provide a contact person we can reach in case of an emergency.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <FormField
          control={form.control}
          name="emergency_contact_name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Contact Name *</FormLabel>
              <FormControl>
                <Input placeholder="Enter contact name" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="emergency_contact_relationship"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Relationship *</FormLabel>
              <FormControl>
                <Input placeholder="e.g., Spouse, Parent, Sibling" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>

      <FormField
        control={form.control}
        name="emergency_contact_phone"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Contact Number *</FormLabel>
            <FormControl>
              <Input type="tel" placeholder="+1 (123) 456-7890" {...field} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    </div>
  );
}
