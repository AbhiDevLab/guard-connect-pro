import { UseFormReturn } from "react-hook-form";
import { FormField, FormItem, FormLabel, FormControl, FormMessage, FormDescription } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Briefcase } from "lucide-react";

interface WorkEligibilityStepProps {
  form: UseFormReturn<any>;
}

export function WorkEligibilityStep({ form }: WorkEligibilityStepProps) {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 mb-4">
        <Briefcase className="w-5 h-5 text-primary" />
        <h3 className="text-lg font-semibold text-foreground">Work Eligibility</h3>
      </div>

      <FormField
        control={form.control}
        name="sin_last_three"
        render={({ field }) => (
          <FormItem>
            <FormLabel>SIN Number (Last 3 digits only) *</FormLabel>
            <FormControl>
              <Input 
                placeholder="_ _ _" 
                maxLength={3} 
                {...field} 
                className="w-32 text-center tracking-widest"
              />
            </FormControl>
            <FormDescription>
              For verification purposes, we only collect the last 3 digits of your SIN
            </FormDescription>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="legally_allowed_to_work"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Are you legally allowed to work in Canada? *</FormLabel>
            <FormControl>
              <RadioGroup
                onValueChange={(value) => field.onChange(value === "yes")}
                defaultValue={field.value ? "yes" : "no"}
                className="flex gap-4"
              >
                <div className="flex items-center space-x-2 p-3 border border-border rounded-lg hover:bg-secondary/50 transition-colors">
                  <RadioGroupItem value="yes" id="work-yes" />
                  <Label htmlFor="work-yes" className="cursor-pointer">Yes</Label>
                </div>
                <div className="flex items-center space-x-2 p-3 border border-border rounded-lg hover:bg-secondary/50 transition-colors">
                  <RadioGroupItem value="no" id="work-no" />
                  <Label htmlFor="work-no" className="cursor-pointer">No</Label>
                </div>
              </RadioGroup>
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    </div>
  );
}
