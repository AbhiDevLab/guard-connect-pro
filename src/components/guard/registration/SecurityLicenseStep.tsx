import { UseFormReturn } from "react-hook-form";
import { FormField, FormItem, FormLabel, FormControl, FormMessage, FormDescription } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Shield, Award } from "lucide-react";

interface SecurityLicenseStepProps {
  form: UseFormReturn<any>;
}

export function SecurityLicenseStep({ form }: SecurityLicenseStepProps) {
  const hasFirstAidCpr = form.watch("has_first_aid_cpr");

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 mb-4">
        <Shield className="w-5 h-5 text-primary" />
        <h3 className="text-lg font-semibold text-foreground">Security License Details</h3>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <FormField
          control={form.control}
          name="security_license_number"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Ontario Security Guard License No. *</FormLabel>
              <FormControl>
                <Input placeholder="Enter license number" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="security_license_expiry"
          render={({ field }) => (
            <FormItem>
              <FormLabel>License Expiry Date *</FormLabel>
              <FormControl>
                <Input type="date" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>

      <div className="p-4 border border-border rounded-lg space-y-4">
        <div className="flex items-center gap-2">
          <Award className="w-4 h-4 text-muted-foreground" />
          <span className="text-sm font-medium text-foreground">First Aid & CPR Certificate</span>
        </div>

        <FormField
          control={form.control}
          name="has_first_aid_cpr"
          render={({ field }) => (
            <FormItem className="flex flex-row items-start space-x-3 space-y-0">
              <FormControl>
                <Checkbox
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              </FormControl>
              <div className="space-y-1 leading-none">
                <FormLabel>I have a valid First Aid & CPR Certificate</FormLabel>
                <FormDescription>
                  Check this box if you hold a current certificate
                </FormDescription>
              </div>
            </FormItem>
          )}
        />

        {hasFirstAidCpr && (
          <FormField
            control={form.control}
            name="first_aid_cpr_expiry"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Certificate Expiry Date</FormLabel>
                <FormControl>
                  <Input type="date" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        )}
      </div>
    </div>
  );
}
