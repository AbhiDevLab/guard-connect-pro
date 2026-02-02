import { UseFormReturn } from "react-hook-form";
import { FormField, FormItem, FormLabel, FormControl, FormMessage, FormDescription } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { FileSignature, AlertTriangle } from "lucide-react";
import { format } from "date-fns";

interface DeclarationStepProps {
  form: UseFormReturn<any>;
}

export function DeclarationStep({ form }: DeclarationStepProps) {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 mb-4">
        <FileSignature className="w-5 h-5 text-primary" />
        <h3 className="text-lg font-semibold text-foreground">Declaration</h3>
      </div>

      <div className="p-4 bg-warning/10 border border-warning/30 rounded-lg">
        <div className="flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-warning flex-shrink-0 mt-0.5" />
          <div>
            <h4 className="font-medium text-foreground">Important Notice</h4>
            <p className="text-sm text-muted-foreground mt-1">
              Please read and acknowledge the declaration below before submitting your application.
            </p>
          </div>
        </div>
      </div>

      <div className="p-6 bg-secondary/50 rounded-lg border border-border">
        <p className="text-sm text-foreground leading-relaxed">
          I hereby confirm that all the information provided above is true and correct to the best of my knowledge. 
          I understand that providing false information may result in termination of my employment and potential 
          legal consequences. I consent to background checks and verification of the information provided in this 
          application.
        </p>
      </div>

      <FormField
        control={form.control}
        name="declaration_agreed"
        render={({ field }) => (
          <FormItem className="flex flex-row items-start space-x-3 space-y-0">
            <FormControl>
              <Checkbox
                checked={field.value}
                onCheckedChange={field.onChange}
              />
            </FormControl>
            <div className="space-y-1 leading-none">
              <FormLabel>
                I agree to the declaration above *
              </FormLabel>
              <FormDescription>
                You must agree to submit your application
              </FormDescription>
            </div>
          </FormItem>
        )}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-border">
        <FormField
          control={form.control}
          name="applicant_signature"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Applicant Signature (Type your full name) *</FormLabel>
              <FormControl>
                <Input placeholder="Type your full name" {...field} className="font-cursive" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormItem>
          <FormLabel>Date</FormLabel>
          <Input 
            value={format(new Date(), "MMMM d, yyyy")} 
            disabled 
            className="bg-secondary"
          />
        </FormItem>
      </div>
    </div>
  );
}
