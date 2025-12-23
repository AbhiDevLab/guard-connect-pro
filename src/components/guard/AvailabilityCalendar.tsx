import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Calendar, Clock, Loader2, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useGuardAvailability, AvailabilitySlot } from "@/hooks/useGuardAvailability";

interface AvailabilityCalendarProps {
  guardId: string;
}

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function AvailabilityCalendar({ guardId }: AvailabilityCalendarProps) {
  const { 
    availability, 
    loading, 
    setDayAvailability, 
    initializeDefaultAvailability 
  } = useGuardAvailability(guardId);
  
  const [localSlots, setLocalSlots] = useState<Record<number, AvailabilitySlot>>({});
  const [saving, setSaving] = useState<number | null>(null);

  useEffect(() => {
    const slots: Record<number, AvailabilitySlot> = {};
    availability.forEach(a => {
      slots[a.day_of_week] = {
        day_of_week: a.day_of_week,
        start_time: a.start_time,
        end_time: a.end_time,
        is_available: a.is_available
      };
    });
    // Initialize missing days
    DAYS.forEach((_, index) => {
      if (!slots[index]) {
        slots[index] = {
          day_of_week: index,
          start_time: '09:00',
          end_time: '17:00',
          is_available: false
        };
      }
    });
    setLocalSlots(slots);
  }, [availability]);

  const handleUpdate = (day: number, field: keyof AvailabilitySlot, value: string | boolean) => {
    setLocalSlots(prev => ({
      ...prev,
      [day]: {
        ...prev[day],
        [field]: value
      }
    }));
  };

  const handleSave = async (day: number) => {
    setSaving(day);
    await setDayAvailability(localSlots[day]);
    setSaving(null);
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-primary" />
              Availability Schedule
            </CardTitle>
            <CardDescription>
              Set your weekly availability for assignments
            </CardDescription>
          </div>
          {availability.length === 0 && (
            <Button size="sm" onClick={initializeDefaultAvailability}>
              Set Defaults
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {DAYS.map((day, index) => {
            const slot = localSlots[index];
            if (!slot) return null;

            return (
              <motion.div
                key={day}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                className={`flex items-center gap-4 p-4 rounded-xl transition-colors ${
                  slot.is_available ? 'bg-success/5 border border-success/20' : 'bg-secondary/50'
                }`}
              >
                <div className="w-24">
                  <p className="font-medium">{day}</p>
                </div>
                
                <div className="flex items-center gap-2">
                  <Switch
                    checked={slot.is_available}
                    onCheckedChange={(checked) => handleUpdate(index, 'is_available', checked)}
                  />
                  <span className="text-sm text-muted-foreground w-16">
                    {slot.is_available ? 'Available' : 'Off'}
                  </span>
                </div>

                {slot.is_available && (
                  <div className="flex items-center gap-2 flex-1">
                    <Clock className="w-4 h-4 text-muted-foreground" />
                    <Input
                      type="time"
                      value={slot.start_time}
                      onChange={(e) => handleUpdate(index, 'start_time', e.target.value)}
                      className="w-28"
                    />
                    <span className="text-muted-foreground">to</span>
                    <Input
                      type="time"
                      value={slot.end_time}
                      onChange={(e) => handleUpdate(index, 'end_time', e.target.value)}
                      className="w-28"
                    />
                  </div>
                )}

                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleSave(index)}
                  disabled={saving === index}
                >
                  {saving === index ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                </Button>
              </motion.div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
