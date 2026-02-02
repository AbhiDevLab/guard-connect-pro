import { UseFormReturn } from "react-hook-form";
import { FormField, FormItem, FormLabel, FormControl, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { CreditCard } from "lucide-react";

interface IdentificationStepProps {
  form: UseFormReturn<any>;
}

export function IdentificationStep({ form }: IdentificationStepProps) {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 mb-4">
        <CreditCard className="w-5 h-5 text-primary" />
        <h3 className="text-lg font-semibold text-foreground">Identification Details</h3>
      </div>

      <FormField
        control={form.control}
        name="gov_id_type"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Government Photo ID Type *</FormLabel>
            <FormControl>
              <RadioGroup
                onValueChange={field.onChange}
                defaultValue={field.value}
                className="grid grid-cols-2 md:grid-cols-4 gap-4"
              >
                <div className="flex items-center space-x-2 p-3 border border-border rounded-lg hover:bg-secondary/50 transition-colors">
                  <RadioGroupItem value="pr" id="pr" />
                  <Label htmlFor="pr" className="cursor-pointer">Permanent Resident</Label>
                </div>
                <div className="flex items-center space-x-2 p-3 border border-border rounded-lg hover:bg-secondary/50 transition-colors">
                  <RadioGroupItem value="work_permit" id="work_permit" />
                  <Label htmlFor="work_permit" className="cursor-pointer">Work Permit</Label>
                </div>
                <div className="flex items-center space-x-2 p-3 border border-border rounded-lg hover:bg-secondary/50 transition-colors">
                  <RadioGroupItem value="study_permit" id="study_permit" />
                  <Label htmlFor="study_permit" className="cursor-pointer">Study Permit</Label>
                </div>
                <div className="flex items-center space-x-2 p-3 border border-border rounded-lg hover:bg-secondary/50 transition-colors">
                  <RadioGroupItem value="citizen" id="citizen" />
                  <Label htmlFor="citizen" className="cursor-pointer">Citizen</Label>
                </div>
              </RadioGroup>
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <FormField
          control={form.control}
          name="gov_id_number"
          render={({ field }) => (
            <FormItem>
              <FormLabel>ID Number *</FormLabel>
              <FormControl>
                <Input placeholder="Enter ID number" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="gov_id_expiry"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Expiry Date *</FormLabel>
              <FormControl>
                <Input type="date" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>
    </div>
  );
}
