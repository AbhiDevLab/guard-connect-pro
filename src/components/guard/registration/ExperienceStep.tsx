import { UseFormReturn } from "react-hook-form";
import { FormField, FormItem, FormLabel, FormControl, FormMessage, FormDescription } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { History } from "lucide-react";

interface ExperienceStepProps {
  form: UseFormReturn<any>;
}

const siteTypes = [
  { id: "mall", label: "Mall", description: "Shopping centers" },
  { id: "condo", label: "Condo", description: "Residential buildings" },
  { id: "warehouse", label: "Warehouse", description: "Industrial sites" },
  { id: "event", label: "Event", description: "Concerts, sports, etc." },
  { id: "office", label: "Office", description: "Corporate buildings" },
  { id: "hospital", label: "Hospital", description: "Healthcare facilities" },
  { id: "school", label: "School", description: "Educational institutions" },
  { id: "other", label: "Other", description: "Other site types" },
];

export function ExperienceStep({ form }: ExperienceStepProps) {
  const sitesWorked = form.watch("sites_worked") || [];

  const handleSiteToggle = (siteId: string, checked: boolean) => {
    if (checked) {
      form.setValue("sites_worked", [...sitesWorked, siteId]);
    } else {
      form.setValue("sites_worked", sitesWorked.filter((s: string) => s !== siteId));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 mb-4">
        <History className="w-5 h-5 text-primary" />
        <h3 className="text-lg font-semibold text-foreground">Experience (if any)</h3>
      </div>

      <p className="text-sm text-muted-foreground">
        This section is optional. If you have prior security experience, please provide details below.
      </p>

      <FormField
        control={form.control}
        name="previous_company_name"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Previous Security Company Name</FormLabel>
            <FormControl>
              <Input placeholder="Enter company name" {...field} />
            </FormControl>
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="total_experience_months"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Total Experience (in months)</FormLabel>
            <FormControl>
              <Input 
                type="number" 
                min="0" 
                placeholder="e.g., 24 for 2 years" 
                {...field}
                onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
              />
            </FormControl>
            <FormDescription>
              Enter your total security experience in months (e.g., 24 months = 2 years)
            </FormDescription>
          </FormItem>
        )}
      />

      <FormItem>
        <FormLabel>Sites Worked At</FormLabel>
        <FormDescription className="mb-4">
          Select all site types you have experience working at
        </FormDescription>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {siteTypes.map((site) => (
            <div
              key={site.id}
              className="flex flex-row items-start space-x-3 space-y-0 p-3 border border-border rounded-lg hover:bg-secondary/50 transition-colors"
            >
              <Checkbox
                id={`site-${site.id}`}
                checked={sitesWorked.includes(site.id)}
                onCheckedChange={(checked) => handleSiteToggle(site.id, !!checked)}
              />
              <label htmlFor={`site-${site.id}`} className="cursor-pointer">
                <span className="block text-sm font-medium">{site.label}</span>
                <span className="text-xs text-muted-foreground">{site.description}</span>
              </label>
            </div>
          ))}
        </div>
      </FormItem>
    </div>
  );
}
