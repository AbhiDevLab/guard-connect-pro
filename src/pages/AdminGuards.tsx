import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { motion } from "framer-motion";
import { useState } from "react";
import { 
  Users, 
  Plus, 
  Search, 
  Edit, 
  Trash2,
  Star,
  Phone,
  Mail
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger 
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export default function AdminGuards() {
  const [searchTerm, setSearchTerm] = useState("");
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [newGuard, setNewGuard] = useState({
    full_name: "",
    phone: "",
    hourly_rate: 25,
  });
  const queryClient = useQueryClient();

  const { data: guards, isLoading } = useQuery({
    queryKey: ["admin-guards"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("guards")
        .select("*")
        .order("created_at", { ascending: false });
      
      if (error) throw error;
      return data;
    }
  });

  const updateGuardMutation = useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: any }) => {
      const { error } = await supabase
        .from("guards")
        .update(updates)
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-guards"] });
      toast.success("Guard updated successfully");
    },
    onError: (error) => {
      toast.error("Failed to update guard");
      console.error(error);
    }
  });

  const filteredGuards = guards?.filter(guard =>
    guard.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    guard.phone?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleToggleAvailability = (id: string, currentStatus: boolean) => {
    updateGuardMutation.mutate({ 
      id, 
      updates: { is_available: !currentStatus } 
    });
  };

  return (
    <DashboardLayout role="admin">
      <div className="space-y-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between"
        >
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">Guard Management</h1>
            <p className="text-muted-foreground">Onboard, manage, and monitor security personnel</p>
          </div>
          <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="hero">
                <Plus className="w-4 h-4 mr-2" />
                Add Guard
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-card border-border">
              <DialogHeader>
                <DialogTitle>Onboard New Guard</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label>Full Name</Label>
                  <Input
                    placeholder="Enter full name"
                    value={newGuard.full_name}
                    onChange={(e) => setNewGuard({ ...newGuard, full_name: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Phone Number</Label>
                  <Input
                    placeholder="Enter phone number"
                    value={newGuard.phone}
                    onChange={(e) => setNewGuard({ ...newGuard, phone: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Hourly Rate ($)</Label>
                  <Input
                    type="number"
                    value={newGuard.hourly_rate}
                    onChange={(e) => setNewGuard({ ...newGuard, hourly_rate: Number(e.target.value) })}
                  />
                </div>
                <p className="text-sm text-muted-foreground">
                  Note: Guards must sign up themselves to create their account. This form creates their profile entry.
                </p>
              </div>
            </DialogContent>
          </Dialog>
        </motion.div>

        {/* Search */}
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
          <Input
            placeholder="Search guards..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>

        {/* Guards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredGuards?.map((guard, index) => (
            <motion.div
              key={guard.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
            >
              <Card className="glass-card">
                <CardContent className="pt-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center">
                        <Users className="w-6 h-6 text-primary" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-foreground">{guard.full_name}</h3>
                        <div className="flex items-center gap-1 text-sm text-muted-foreground">
                          <Star className="w-3 h-3 text-warning fill-warning" />
                          {guard.rating?.toFixed(1) || "5.0"}
                        </div>
                      </div>
                    </div>
                    <Badge variant={guard.is_available ? "default" : "secondary"}>
                      {guard.is_available ? "Available" : "Unavailable"}
                    </Badge>
                  </div>

                  <div className="space-y-2 text-sm">
                    {guard.phone && (
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Phone className="w-4 h-4" />
                        {guard.phone}
                      </div>
                    )}
                    <div className="flex items-center justify-between text-muted-foreground">
                      <span>Hourly Rate</span>
                      <span className="font-medium text-foreground">${guard.hourly_rate}/hr</span>
                    </div>
                    <div className="flex items-center justify-between text-muted-foreground">
                      <span>Total Shifts</span>
                      <span className="font-medium text-foreground">{guard.total_shifts || 0}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between mt-4 pt-4 border-t border-border">
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-muted-foreground">Available</span>
                      <Switch
                        checked={guard.is_available || false}
                        onCheckedChange={() => handleToggleAvailability(guard.id, guard.is_available || false)}
                      />
                    </div>
                    <div className="flex gap-2">
                      <Button variant="ghost" size="icon">
                        <Edit className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {isLoading && (
          <div className="text-center py-12 text-muted-foreground">
            Loading guards...
          </div>
        )}

        {!isLoading && filteredGuards?.length === 0 && (
          <div className="text-center py-12 text-muted-foreground">
            No guards found. Add your first guard to get started.
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}