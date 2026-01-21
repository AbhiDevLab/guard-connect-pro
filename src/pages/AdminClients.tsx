import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { 
  Search, 
  Users, 
  Calendar, 
  CreditCard, 
  Eye,
  Mail,
  Phone,
  MapPin,
  DollarSign
} from "lucide-react";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";

interface Client {
  user_id: string;
  full_name: string | null;
  phone: string | null;
  avatar_url: string | null;
  created_at: string;
  total_bookings: number;
  total_spent: number;
  last_booking: string | null;
}

export default function AdminClients() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);

  const { data: clients = [], isLoading } = useQuery({
    queryKey: ["admin-clients"],
    queryFn: async () => {
      // Get all profiles (clients are users without guard role)
      const { data: profiles, error: profilesError } = await supabase
        .from("profiles")
        .select("*");
      
      if (profilesError) throw profilesError;

      // Get user roles to filter out guards/admins
      const { data: roles } = await supabase
        .from("user_roles")
        .select("user_id, role");

      const clientRoles = roles?.filter(r => r.role === "client") || [];
      const clientUserIds = new Set(clientRoles.map(r => r.user_id));

      // Get bookings for spending data
      const { data: bookings } = await supabase
        .from("bookings")
        .select("client_id, total_amount, created_at, status");

      // Map clients with their booking data
      const clientsWithData: Client[] = (profiles || [])
        .filter(p => clientUserIds.has(p.user_id))
        .map(profile => {
          const clientBookings = bookings?.filter(b => b.client_id === profile.user_id) || [];
          const completedBookings = clientBookings.filter(b => b.status === "completed");
          const totalSpent = completedBookings.reduce((sum, b) => sum + (Number(b.total_amount) || 0), 0);
          const sortedBookings = [...clientBookings].sort((a, b) => 
            new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
          );

          return {
            user_id: profile.user_id,
            full_name: profile.full_name,
            phone: profile.phone,
            avatar_url: profile.avatar_url,
            created_at: profile.created_at,
            total_bookings: clientBookings.length,
            total_spent: totalSpent,
            last_booking: sortedBookings[0]?.created_at || null,
          };
        });

      return clientsWithData;
    }
  });

  const { data: clientBookings = [] } = useQuery({
    queryKey: ["client-bookings", selectedClient?.user_id],
    queryFn: async () => {
      if (!selectedClient) return [];
      const { data } = await supabase
        .from("bookings")
        .select("*, guards(full_name)")
        .eq("client_id", selectedClient.user_id)
        .order("created_at", { ascending: false })
        .limit(10);
      return data || [];
    },
    enabled: !!selectedClient
  });

  const filteredClients = clients.filter(client =>
    client.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    client.phone?.includes(searchTerm)
  );

  const stats = {
    totalClients: clients.length,
    activeClients: clients.filter(c => c.total_bookings > 0).length,
    totalRevenue: clients.reduce((sum, c) => sum + c.total_spent, 0),
    avgSpend: clients.length > 0 
      ? clients.reduce((sum, c) => sum + c.total_spent, 0) / clients.length 
      : 0
  };

  return (
    <DashboardLayout role="admin">
      <div className="space-y-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <h1 className="text-3xl font-bold text-foreground mb-2">Client Management</h1>
          <p className="text-muted-foreground">View and manage all registered clients</p>
        </motion.div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className="glass-card">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Clients</p>
                  <p className="text-2xl font-bold text-foreground">{stats.totalClients}</p>
                </div>
                <Users className="w-8 h-8 text-primary" />
              </div>
            </CardContent>
          </Card>
          <Card className="glass-card">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Active Clients</p>
                  <p className="text-2xl font-bold text-foreground">{stats.activeClients}</p>
                </div>
                <Calendar className="w-8 h-8 text-success" />
              </div>
            </CardContent>
          </Card>
          <Card className="glass-card">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Revenue</p>
                  <p className="text-2xl font-bold text-foreground">${stats.totalRevenue.toFixed(2)}</p>
                </div>
                <DollarSign className="w-8 h-8 text-accent" />
              </div>
            </CardContent>
          </Card>
          <Card className="glass-card">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Avg. Spend</p>
                  <p className="text-2xl font-bold text-foreground">${stats.avgSpend.toFixed(2)}</p>
                </div>
                <CreditCard className="w-8 h-8 text-warning" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Search */}
        <Card className="glass-card">
          <CardContent className="pt-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search clients by name or phone..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </CardContent>
        </Card>

        {/* Clients Table */}
        <Card className="glass-card">
          <CardHeader>
            <CardTitle>All Clients</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
              </div>
            ) : filteredClients.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">No clients found</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Client</TableHead>
                    <TableHead>Phone</TableHead>
                    <TableHead>Bookings</TableHead>
                    <TableHead>Total Spent</TableHead>
                    <TableHead>Last Booking</TableHead>
                    <TableHead>Joined</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredClients.map((client) => (
                    <TableRow key={client.user_id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar className="h-8 w-8">
                            <AvatarImage src={client.avatar_url || undefined} />
                            <AvatarFallback>
                              {client.full_name?.charAt(0) || "C"}
                            </AvatarFallback>
                          </Avatar>
                          <span className="font-medium">{client.full_name || "Unknown"}</span>
                        </div>
                      </TableCell>
                      <TableCell>{client.phone || "N/A"}</TableCell>
                      <TableCell>
                        <Badge variant="secondary">{client.total_bookings}</Badge>
                      </TableCell>
                      <TableCell>${client.total_spent.toFixed(2)}</TableCell>
                      <TableCell>
                        {client.last_booking 
                          ? format(new Date(client.last_booking), "MMM d, yyyy")
                          : "Never"
                        }
                      </TableCell>
                      <TableCell>
                        {format(new Date(client.created_at), "MMM d, yyyy")}
                      </TableCell>
                      <TableCell>
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button 
                              variant="ghost" 
                              size="sm"
                              onClick={() => setSelectedClient(client)}
                            >
                              <Eye className="w-4 h-4" />
                            </Button>
                          </DialogTrigger>
                          <DialogContent className="max-w-2xl">
                            <DialogHeader>
                              <DialogTitle>Client Details</DialogTitle>
                            </DialogHeader>
                            <div className="space-y-6">
                              {/* Client Info */}
                              <div className="flex items-center gap-4">
                                <Avatar className="h-16 w-16">
                                  <AvatarImage src={client.avatar_url || undefined} />
                                  <AvatarFallback className="text-xl">
                                    {client.full_name?.charAt(0) || "C"}
                                  </AvatarFallback>
                                </Avatar>
                                <div>
                                  <h3 className="text-xl font-semibold">{client.full_name || "Unknown"}</h3>
                                  <div className="flex items-center gap-4 text-sm text-muted-foreground mt-1">
                                    {client.phone && (
                                      <span className="flex items-center gap-1">
                                        <Phone className="w-3 h-3" />
                                        {client.phone}
                                      </span>
                                    )}
                                    <span className="flex items-center gap-1">
                                      <Calendar className="w-3 h-3" />
                                      Joined {format(new Date(client.created_at), "MMM yyyy")}
                                    </span>
                                  </div>
                                </div>
                              </div>

                              {/* Stats */}
                              <div className="grid grid-cols-3 gap-4">
                                <div className="bg-secondary/50 rounded-lg p-4 text-center">
                                  <p className="text-2xl font-bold text-primary">{client.total_bookings}</p>
                                  <p className="text-sm text-muted-foreground">Total Bookings</p>
                                </div>
                                <div className="bg-secondary/50 rounded-lg p-4 text-center">
                                  <p className="text-2xl font-bold text-success">${client.total_spent.toFixed(2)}</p>
                                  <p className="text-sm text-muted-foreground">Total Spent</p>
                                </div>
                                <div className="bg-secondary/50 rounded-lg p-4 text-center">
                                  <p className="text-2xl font-bold text-accent">
                                    ${client.total_bookings > 0 
                                      ? (client.total_spent / client.total_bookings).toFixed(2)
                                      : "0.00"
                                    }
                                  </p>
                                  <p className="text-sm text-muted-foreground">Avg. Order</p>
                                </div>
                              </div>

                              {/* Recent Bookings */}
                              <div>
                                <h4 className="font-medium mb-3">Recent Bookings</h4>
                                {clientBookings.length === 0 ? (
                                  <p className="text-muted-foreground text-sm">No bookings yet</p>
                                ) : (
                                  <div className="space-y-2 max-h-48 overflow-y-auto">
                                    {clientBookings.map((booking: any) => (
                                      <div 
                                        key={booking.id}
                                        className="flex items-center justify-between p-3 bg-secondary/30 rounded-lg"
                                      >
                                        <div>
                                          <p className="font-medium text-sm">{booking.service_type}</p>
                                          <p className="text-xs text-muted-foreground flex items-center gap-1">
                                            <MapPin className="w-3 h-3" />
                                            {booking.location_address}
                                          </p>
                                        </div>
                                        <div className="text-right">
                                          <Badge variant={
                                            booking.status === "completed" ? "default" :
                                            booking.status === "in_progress" ? "secondary" :
                                            "outline"
                                          }>
                                            {booking.status}
                                          </Badge>
                                          <p className="text-xs text-muted-foreground mt-1">
                                            {format(new Date(booking.scheduled_date), "MMM d, yyyy")}
                                          </p>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>
                          </DialogContent>
                        </Dialog>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
