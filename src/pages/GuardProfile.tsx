import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { 
  User, Phone, Star, Clock, Shield, MapPin, 
  Camera, Edit2, Save, Loader2, Calendar, DollarSign, Bell, Award, BadgeCheck
} from "lucide-react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { NotificationSettings } from "@/components/notifications/NotificationSettings";
import { VerificationWidget } from "@/components/guard/VerificationWidget";
import { CertificationsWidget } from "@/components/guard/CertificationsWidget";
import { AvailabilityCalendar } from "@/components/guard/AvailabilityCalendar";
import { ReviewsList } from "@/components/client/ReviewDialog";

interface GuardProfile {
  id: string;
  full_name: string;
  phone: string | null;
  avatar_url: string | null;
  is_available: boolean;
  hourly_rate: number;
  rating: number;
  total_shifts: number;
}

interface ShiftHistory {
  id: string;
  check_in_time: string | null;
  check_out_time: string | null;
  status: string;
  total_hours: number | null;
  booking?: {
    location_address: string;
    service_type: string;
  };
}

const GuardProfile = () => {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<GuardProfile | null>(null);
  const [shifts, setShifts] = useState<ShiftHistory[]>([]);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  // Form state
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [hourlyRate, setHourlyRate] = useState('');
  const [isAvailable, setIsAvailable] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/auth');
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    async function fetchProfile() {
      if (!user) return;

      // Fetch guard profile
      const { data: guard, error } = await supabase
        .from('guards')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (error) {
        console.error('Error fetching profile:', error);
        setLoading(false);
        return;
      }

      setProfile(guard);
      setFullName(guard.full_name);
      setPhone(guard.phone || '');
      setHourlyRate(guard.hourly_rate?.toString() || '25');
      setIsAvailable(guard.is_available ?? true);

      // Fetch shift history
      const { data: shiftsData } = await supabase
        .from('shifts')
        .select(`
          *,
          booking:bookings(location_address, service_type)
        `)
        .eq('guard_id', guard.id)
        .order('created_at', { ascending: false })
        .limit(20);

      setShifts(shiftsData || []);
      setLoading(false);
    }

    fetchProfile();
  }, [user]);

  const handleSave = async () => {
    if (!profile) return;

    setSaving(true);
    const { error } = await supabase
      .from('guards')
      .update({
        full_name: fullName,
        phone: phone || null,
        hourly_rate: parseFloat(hourlyRate) || 25,
        is_available: isAvailable,
      })
      .eq('id', profile.id);

    if (error) {
      toast.error('Failed to update profile');
    } else {
      toast.success('Profile updated successfully');
      setProfile(prev => prev ? {
        ...prev,
        full_name: fullName,
        phone,
        hourly_rate: parseFloat(hourlyRate) || 25,
        is_available: isAvailable,
      } : null);
      setEditing(false);
    }
    setSaving(false);
  };

  const totalHours = shifts
    .filter(s => s.status === 'completed')
    .reduce((acc, s) => acc + (s.total_hours || 0), 0);

  const totalEarnings = totalHours * (profile?.hourly_rate || 25);

  if (loading || authLoading) {
    return (
      <DashboardLayout role="guard">
        <div className="flex items-center justify-center h-96">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout role="guard">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-6"
      >
        {/* Header */}
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold text-foreground">My Profile</h1>
          {!editing ? (
            <Button variant="outline" onClick={() => setEditing(true)}>
              <Edit2 className="w-4 h-4 mr-2" />
              Edit Profile
            </Button>
          ) : (
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setEditing(false)}>
                Cancel
              </Button>
              <Button onClick={handleSave} disabled={saving}>
                {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
                Save Changes
              </Button>
            </div>
          )}
        </div>

        <Tabs defaultValue="profile" className="space-y-6">
          <TabsList className="flex-wrap h-auto gap-1">
            <TabsTrigger value="profile">Profile</TabsTrigger>
            <TabsTrigger value="reviews">Reviews</TabsTrigger>
            <TabsTrigger value="verification">Verification</TabsTrigger>
            <TabsTrigger value="certifications">Certifications</TabsTrigger>
            <TabsTrigger value="availability">Availability</TabsTrigger>
            <TabsTrigger value="history">History</TabsTrigger>
            <TabsTrigger value="earnings">Earnings</TabsTrigger>
            <TabsTrigger value="notifications">Notifications</TabsTrigger>
          </TabsList>

          {/* Profile Tab */}
          <TabsContent value="profile">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Profile Card */}
              <div className="glass-card-elevated p-6">
                <div className="text-center">
                  <div className="w-24 h-24 mx-auto rounded-full bg-primary/10 flex items-center justify-center text-primary text-3xl font-bold mb-4">
                    {profile?.full_name.charAt(0)}
                  </div>
                  <h2 className="text-xl font-semibold text-foreground">{profile?.full_name}</h2>
                  <div className="flex items-center justify-center gap-1 mt-2">
                    <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />
                    <span className="text-muted-foreground">{profile?.rating} rating</span>
                  </div>
                  <div className={`inline-flex items-center gap-2 mt-4 px-4 py-2 rounded-full ${
                    isAvailable ? 'bg-success/10 text-success' : 'bg-muted text-muted-foreground'
                  }`}>
                    <div className={`w-2 h-2 rounded-full ${isAvailable ? 'bg-success' : 'bg-muted-foreground'}`} />
                    {isAvailable ? 'Available for Shifts' : 'Not Available'}
                  </div>
                </div>

                <div className="mt-6 space-y-4">
                  <div className="flex items-center gap-3 text-muted-foreground">
                    <Phone className="w-4 h-4" />
                    <span>{profile?.phone || 'No phone added'}</span>
                  </div>
                  <div className="flex items-center gap-3 text-muted-foreground">
                    <DollarSign className="w-4 h-4" />
                    <span>${profile?.hourly_rate}/hour</span>
                  </div>
                  <div className="flex items-center gap-3 text-muted-foreground">
                    <Shield className="w-4 h-4" />
                    <span>{profile?.total_shifts} total shifts</span>
                  </div>
                </div>
              </div>

              {/* Edit Form */}
              <div className="lg:col-span-2 glass-card p-6 space-y-6">
                <h3 className="text-lg font-semibold text-foreground">Profile Information</h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Full Name</Label>
                    <Input
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      disabled={!editing}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Phone Number</Label>
                    <Input
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+1 (555) 123-4567"
                      disabled={!editing}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Hourly Rate ($)</Label>
                    <Input
                      type="number"
                      value={hourlyRate}
                      onChange={(e) => setHourlyRate(e.target.value)}
                      disabled={!editing}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Availability</Label>
                    <div className="flex items-center gap-3 h-10">
                      <Switch
                        checked={isAvailable}
                        onCheckedChange={setIsAvailable}
                        disabled={!editing}
                      />
                      <span className="text-sm text-muted-foreground">
                        {isAvailable ? 'Available for new shifts' : 'Not accepting shifts'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </TabsContent>

          {/* Reviews Tab */}
          <TabsContent value="reviews">
            {profile && (
              <div className="glass-card p-6">
                <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                  <Star className="w-5 h-5 text-yellow-500 fill-yellow-500" />
                  Client Reviews
                </h3>
                <ReviewsList guardId={profile.id} />
              </div>
            )}
          </TabsContent>

          {/* Verification Tab */}
          <TabsContent value="verification">
            {profile && <VerificationWidget guardId={profile.id} />}
          </TabsContent>

          {/* Certifications Tab */}
          <TabsContent value="certifications">
            {profile && <CertificationsWidget guardId={profile.id} />}
          </TabsContent>

          {/* Availability Tab */}
          <TabsContent value="availability">
            {profile && <AvailabilityCalendar guardId={profile.id} />}
          </TabsContent>

          {/* Shift History Tab */}
          <TabsContent value="history">
            <div className="glass-card p-6">
              <h3 className="text-lg font-semibold text-foreground mb-4">Recent Shifts</h3>
              
              {shifts.length > 0 ? (
                <div className="space-y-3">
                  {shifts.map(shift => (
                    <div 
                      key={shift.id} 
                      className="flex items-center justify-between p-4 rounded-xl bg-secondary/50"
                    >
                      <div className="flex items-center gap-4">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                          shift.status === 'completed' ? 'bg-success/10 text-success' :
                          shift.status === 'active' ? 'bg-primary/10 text-primary' :
                          'bg-muted text-muted-foreground'
                        }`}>
                          <Clock className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="font-medium text-foreground">
                            {shift.booking?.location_address || 'Shift'}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {shift.check_in_time 
                              ? new Date(shift.check_in_time).toLocaleDateString()
                              : 'Not started'
                            }
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-foreground">
                          {shift.total_hours?.toFixed(1) || '0'} hours
                        </p>
                        <span className={`text-xs px-2 py-1 rounded-full ${
                          shift.status === 'completed' ? 'bg-success/10 text-success' :
                          shift.status === 'active' ? 'bg-primary/10 text-primary' :
                          'bg-muted text-muted-foreground'
                        }`}>
                          {shift.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 text-muted-foreground">
                  <Clock className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p>No shift history yet</p>
                </div>
              )}
            </div>
          </TabsContent>

          {/* Earnings Tab */}
          <TabsContent value="earnings">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="glass-card-elevated p-6 text-center">
                <Clock className="w-10 h-10 text-primary mx-auto mb-3" />
                <p className="text-3xl font-bold text-foreground">{totalHours.toFixed(1)}</p>
                <p className="text-muted-foreground">Total Hours</p>
              </div>
              <div className="glass-card-elevated p-6 text-center">
                <DollarSign className="w-10 h-10 text-success mx-auto mb-3" />
                <p className="text-3xl font-bold text-foreground">${totalEarnings.toFixed(2)}</p>
                <p className="text-muted-foreground">Total Earnings</p>
              </div>
              <div className="glass-card-elevated p-6 text-center">
                <Calendar className="w-10 h-10 text-accent mx-auto mb-3" />
                <p className="text-3xl font-bold text-foreground">{shifts.filter(s => s.status === 'completed').length}</p>
                <p className="text-muted-foreground">Completed Shifts</p>
              </div>
            </div>
          </TabsContent>

          {/* Notifications Tab */}
          <TabsContent value="notifications">
            <NotificationSettings />
          </TabsContent>
        </Tabs>
      </motion.div>
    </DashboardLayout>
  );
};

export default GuardProfile;
