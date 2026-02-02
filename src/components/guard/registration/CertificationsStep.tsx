import { UseFormReturn } from "react-hook-form";
import { FormField, FormItem, FormLabel, FormControl, FormDescription } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { FileCheck } from "lucide-react";

interface CertificationsStepProps {
  form: UseFormReturn<any>;
}

export function CertificationsStep({ form }: CertificationsStepProps) {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 mb-4">
        <FileCheck className="w-5 h-5 text-primary" />
        <h3 className="text-lg font-semibold text-foreground">Additional Licenses / Certifications</h3>
      </div>

      <p className="text-sm text-muted-foreground">
        Please select all certifications you hold. You may be asked to provide copies.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <FormField
          control={form.control}
          name="has_smart_serve"
          render={({ field }) => (
            <FormItem className="flex flex-row items-start space-x-3 space-y-0 p-4 border border-border rounded-lg">
              <FormControl>
                <Checkbox
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              </FormControl>
              <div className="space-y-1 leading-none">
                <FormLabel>Smart Serve</FormLabel>
                <FormDescription>
                  Ontario alcohol training certification
                </FormDescription>
              </div>
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="has_whmis"
          render={({ field }) => (
            <FormItem className="flex flex-row items-start space-x-3 space-y-0 p-4 border border-border rounded-lg">
              <FormControl>
                <Checkbox
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              </FormControl>
              <div className="space-y-1 leading-none">
                <FormLabel>WHMIS</FormLabel>
                <FormDescription>
                  Workplace Hazardous Materials Information System
                </FormDescription>
              </div>
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="has_use_of_force"
          render={({ field }) => (
            <FormItem className="flex flex-row items-start space-x-3 space-y-0 p-4 border border-border rounded-lg">
              <FormControl>
                <Checkbox
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              </FormControl>
              <div className="space-y-1 leading-none">
                <FormLabel>Use of Force</FormLabel>
                <FormDescription>
                  Training in appropriate force application
                </FormDescription>
              </div>
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="has_fire_watch"
          render={({ field }) => (
            <FormItem className="flex flex-row items-start space-x-3 space-y-0 p-4 border border-border rounded-lg">
              <FormControl>
                <Checkbox
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              </FormControl>
              <div className="space-y-1 leading-none">
                <FormLabel>Fire Watch</FormLabel>
                <FormDescription>
                  Fire safety monitoring certification
                </FormDescription>
              </div>
            </FormItem>
          )}
        />
      </div>

      <FormField
        control={form.control}
        name="other_certifications"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Other Certifications</FormLabel>
            <FormControl>
              <Input placeholder="Enter any other certifications you hold" {...field} />
            </FormControl>
          </FormItem>
        )}
      />
    </div>
  );
}
