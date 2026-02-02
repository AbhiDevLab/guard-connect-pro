import { UseFormReturn } from "react-hook-form";
import { FormField, FormItem, FormLabel, FormControl, FormMessage, FormDescription } from "@/components/ui/form";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Clock, Car } from "lucide-react";

interface AvailabilityStepProps {
  form: UseFormReturn<any>;
}

export function AvailabilityStep({ form }: AvailabilityStepProps) {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 mb-4">
        <Clock className="w-5 h-5 text-primary" />
        <h3 className="text-lg font-semibold text-foreground">Availability</h3>
      </div>

      <FormField
        control={form.control}
        name="preferred_shift"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Preferred Shift *</FormLabel>
            <FormControl>
              <RadioGroup
                onValueChange={field.onChange}
                defaultValue={field.value}
                className="flex flex-wrap gap-4"
              >
                <div className="flex items-center space-x-2 p-4 border border-border rounded-lg hover:bg-secondary/50 transition-colors">
                  <RadioGroupItem value="day" id="shift-day" />
                  <Label htmlFor="shift-day" className="cursor-pointer">
                    <span className="block font-medium">Day Shift</span>
                    <span className="text-sm text-muted-foreground">6 AM - 6 PM</span>
                  </Label>
                </div>
                <div className="flex items-center space-x-2 p-4 border border-border rounded-lg hover:bg-secondary/50 transition-colors">
                  <RadioGroupItem value="night" id="shift-night" />
                  <Label htmlFor="shift-night" className="cursor-pointer">
                    <span className="block font-medium">Night Shift</span>
                    <span className="text-sm text-muted-foreground">6 PM - 6 AM</span>
                  </Label>
                </div>
                <div className="flex items-center space-x-2 p-4 border border-border rounded-lg hover:bg-secondary/50 transition-colors">
                  <RadioGroupItem value="both" id="shift-both" />
                  <Label htmlFor="shift-both" className="cursor-pointer">
                    <span className="block font-medium">Both</span>
                    <span className="text-sm text-muted-foreground">Flexible hours</span>
                  </Label>
                </div>
              </RadioGroup>
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="available_days"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Available Days *</FormLabel>
            <FormControl>
              <RadioGroup
                onValueChange={field.onChange}
                defaultValue={field.value}
                className="flex flex-wrap gap-4"
              >
                <div className="flex items-center space-x-2 p-4 border border-border rounded-lg hover:bg-secondary/50 transition-colors">
                  <RadioGroupItem value="weekdays" id="days-weekdays" />
                  <Label htmlFor="days-weekdays" className="cursor-pointer">
                    <span className="block font-medium">Weekdays</span>
                    <span className="text-sm text-muted-foreground">Mon - Fri</span>
                  </Label>
                </div>
                <div className="flex items-center space-x-2 p-4 border border-border rounded-lg hover:bg-secondary/50 transition-colors">
                  <RadioGroupItem value="weekends" id="days-weekends" />
                  <Label htmlFor="days-weekends" className="cursor-pointer">
                    <span className="block font-medium">Weekends</span>
                    <span className="text-sm text-muted-foreground">Sat - Sun</span>
                  </Label>
                </div>
                <div className="flex items-center space-x-2 p-4 border border-border rounded-lg hover:bg-secondary/50 transition-colors">
                  <RadioGroupItem value="all" id="days-all" />
                  <Label htmlFor="days-all" className="cursor-pointer">
                    <span className="block font-medium">All Days</span>
                    <span className="text-sm text-muted-foreground">7 days a week</span>
                  </Label>
                </div>
              </RadioGroup>
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      <FormField
        control={form.control}
        name="can_do_mobile_patrol"
        render={({ field }) => (
          <FormItem className="flex flex-row items-start space-x-3 space-y-0 p-4 border border-border rounded-lg">
            <FormControl>
              <Checkbox
                checked={field.value}
                onCheckedChange={field.onChange}
              />
            </FormControl>
            <div className="space-y-1 leading-none">
              <FormLabel className="flex items-center gap-2">
                <Car className="w-4 h-4" />
                Can you do mobile patrol (with car)?
              </FormLabel>
              <FormDescription>
                Check this if you have access to a vehicle for patrol duties
              </FormDescription>
            </div>
          </FormItem>
        )}
      />
    </div>
  );
}
