import { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { supabase } from '@/integrations/supabase/client';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useToast } from '@/hooks/use-toast';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { User, Palette, CreditCard, Camera, Moon, Sun, Loader2, Upload, Volume2, Send, Clock, Download, FileText, Phone, Landmark, PhoneCall } from 'lucide-react';
import { getCall911Enabled, setCall911Enabled } from '@/lib/sosPreferences';

import { motion } from 'framer-motion';
import { SmartDevicesSettings } from '@/components/settings/SmartDevicesSettings';
import ProfileDetailsForm from '@/components/settings/ProfileDetailsForm';
import { EmergencyContacts } from '@/components/client/EmergencyContacts';
import GuardBankDetails from '@/components/settings/GuardBankDetails';

interface Profile {
  id: string;
  user_id: string;
  full_name: string | null;
  phone: string | null;
  avatar_url: string | null;
  date_of_birth: string | null;
  gender: string | null;
  current_address: string | null;
  city: string | null;
  province: string | null;
  postal_code: string | null;
  name_changed: boolean;
}

const Settings = () => {
  const { user, role } = useAuth();
  const { theme, setTheme } = useTheme();
  const { toast } = useToast();
  
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [email, setEmail] = useState('');
  const [originalEmail, setOriginalEmail] = useState('');
  
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState<Date | undefined>(undefined);
  const [gender, setGender] = useState('');
  const [currentAddress, setCurrentAddress] = useState('');
  const [city, setCity] = useState('');
  const [province, setProvince] = useState('');
  const [postalCode, setPostalCode] = useState('');

  // Change request states
  const [pendingNameRequest, setPendingNameRequest] = useState(false);
  const [pendingEmailRequest, setPendingEmailRequest] = useState(false);
  const [requestedName, setRequestedName] = useState('');
  const [requestedEmail, setRequestedEmail] = useState('');
  const [nameDialogOpen, setNameDialogOpen] = useState(false);
  const [emailDialogOpen, setEmailDialogOpen] = useState(false);
  const [submittingRequest, setSubmittingRequest] = useState(false);
  const [generatingPdf, setGeneratingPdf] = useState(false);
  const [guardId, setGuardId] = useState<string | null>(null);
  const [call911Enabled, setCall911EnabledState] = useState<boolean>(true);

  useEffect(() => {
    setCall911EnabledState(getCall911Enabled());
  }, []);


  useEffect(() => {
    if (user) {
      fetchProfile();
    }
  }, [user]);

  const fetchProfile = async () => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', user?.id)
        .single();

      if (error && error.code !== 'PGRST116') {
        throw error;
      }

      if (data) {
        setProfile(data);
        setFullName(data.full_name || '');
        setPhone(data.phone || '');
        setDateOfBirth(data.date_of_birth ? new Date(data.date_of_birth + 'T00:00:00') : undefined);
        setGender(data.gender || '');
        setCurrentAddress(data.current_address || '');
        setCity(data.city || '');
        setProvince(data.province || '');
        setPostalCode(data.postal_code || '');

        // For guards, fetch registration details and fill empty profile fields
        const { data: guardData } = await supabase
          .from('guards')
          .select('id, phone')
          .eq('user_id', user?.id)
          .single();

        if (guardData) {
          setGuardId(guardData.id);
          // Use guard phone if profile phone is empty
          if (!data.phone && guardData.phone) {
            setPhone(guardData.phone);
          }

          const { data: regData } = await supabase
            .from('guard_registration_details')
            .select('*')
            .eq('guard_id', guardData.id)
            .maybeSingle();

          if (regData) {
            // Fill empty profile fields with registration data
            if (!data.date_of_birth && regData.date_of_birth) {
              setDateOfBirth(new Date(regData.date_of_birth + 'T00:00:00'));
            }
            if (!data.gender && regData.gender) {
              setGender(regData.gender);
            }
            if (!data.current_address && regData.current_address) {
              setCurrentAddress(regData.current_address);
            }
            if (!data.city && regData.city) {
              setCity(regData.city);
            }
            if (!data.province && regData.province) {
              setProvince(regData.province);
            }
            if (!data.postal_code && regData.postal_code) {
              setPostalCode(regData.postal_code);
            }
          }
        }
      }

      // Set email state
      setEmail(user?.email || '');
      setOriginalEmail(user?.email || '');

      // Check for pending change requests
      if (user) {
        const { data: requests } = await supabase
          .from('profile_change_requests')
          .select('*')
          .eq('user_id', user.id)
          .eq('status', 'pending');
        
        if (requests) {
          setPendingNameRequest(requests.some((r: any) => r.field_name === 'full_name'));
          setPendingEmailRequest(requests.some((r: any) => r.field_name === 'email'));
        }
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitChangeRequest = async (fieldName: 'full_name' | 'email', value: string) => {
    if (!user || !value.trim()) return;
    
    setSubmittingRequest(true);
    try {
      const { data, error } = await supabase.functions.invoke('profile-change-request', {
        body: { field_name: fieldName, requested_value: value.trim() }
      });

      if (error) throw error;

      toast({
        title: 'Request submitted',
        description: 'Your change request has been sent to the admin for approval.',
      });

      if (fieldName === 'full_name') {
        setPendingNameRequest(true);
        setNameDialogOpen(false);
      } else {
        setPendingEmailRequest(true);
        setEmailDialogOpen(false);
      }
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to submit change request',
        variant: 'destructive',
      });
    } finally {
      setSubmittingRequest(false);
    }
  };

  const handleSaveProfile = async () => {
    if (!user) return;
    
    setSaving(true);
    try {
      // Handle email change (one-time)
      if (email !== originalEmail) {
        const { error: emailError } = await supabase.auth.updateUser({ email });
        if (emailError) throw emailError;
        toast({
          title: 'Email update initiated',
          description: 'A confirmation email has been sent to your new email address.',
        });
      }

      const nameHasChanged = fullName !== (profile?.full_name || '') && !!fullName;
      const profileData: any = {
        user_id: user.id,
        full_name: fullName,
        phone: phone,
        date_of_birth: dateOfBirth ? dateOfBirth.toISOString().split('T')[0] : null,
        gender: gender || null,
        current_address: currentAddress || null,
        city: city || null,
        province: province || null,
        postal_code: postalCode || null,
        updated_at: new Date().toISOString(),
        ...(nameHasChanged && !profile?.name_changed ? { name_changed: true } : {})
      };

      const { error } = await supabase
        .from('profiles')
        .upsert(profileData, { onConflict: 'user_id' });

      if (error) throw error;

      // Sync name to auth user metadata so it's available everywhere
      if (fullName) {
        await supabase.auth.updateUser({ data: { full_name: fullName } });
      }
      // Sync to guard_registration_details for guard users
      if (role === 'guard') {
        const { data: guardData } = await supabase
          .from('guards')
          .select('id')
          .eq('user_id', user.id)
          .single();

        if (guardData) {
          await supabase
            .from('guard_registration_details')
            .update({
              date_of_birth: profileData.date_of_birth,
              gender: gender as any || null,
              current_address: currentAddress || null,
              city: city || null,
              province: province || null,
              postal_code: postalCode || null,
              updated_at: new Date().toISOString()
            })
            .eq('guard_id', guardData.id);
        }
      }

      if (error) throw error;

      toast({
        title: 'Profile updated',
        description: 'Your profile has been saved successfully.',
      });
      
      fetchProfile();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to update profile',
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast({
        title: 'Invalid file',
        description: 'Please upload an image file.',
        variant: 'destructive',
      });
      return;
    }

    // Validate file size (max 2MB)
    if (file.size > 2 * 1024 * 1024) {
      toast({
        title: 'File too large',
        description: 'Please upload an image smaller than 2MB.',
        variant: 'destructive',
      });
      return;
    }

    setUploading(true);
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${user.id}/avatar.${fileExt}`;

      // Upload to storage
      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(fileName, file, { upsert: true });

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: urlData } = supabase.storage
        .from('avatars')
        .getPublicUrl(fileName);

      // Update profile with new avatar URL
      const { error: updateError } = await supabase
        .from('profiles')
        .upsert({
          user_id: user.id,
          avatar_url: urlData.publicUrl,
          updated_at: new Date().toISOString()
        }, { onConflict: 'user_id' });

      if (updateError) throw updateError;

      toast({
        title: 'Avatar updated',
        description: 'Your profile picture has been changed.',
      });
      
      fetchProfile();
    } catch (error: any) {
      toast({
        title: 'Upload failed',
        description: error.message || 'Failed to upload avatar',
        variant: 'destructive',
      });
    } finally {
      setUploading(false);
    }
  };

  const getInitials = () => {
    if (fullName) {
      return fullName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    }
    return user?.email?.slice(0, 2).toUpperCase() || 'U';
  };

  if (loading) {
    return (
      <DashboardLayout role={role || 'client'}>
        <div className="flex items-center justify-center min-h-[60vh]">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout role={role || 'client'}>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-6"
      >
        <div>
          <h1 className="text-2xl font-bold text-foreground">Settings</h1>
          <p className="text-muted-foreground">Manage your account settings and preferences</p>
        </div>

        <Tabs defaultValue="profile" className="space-y-6">
          <TabsList className="bg-secondary/50 border border-border flex-wrap h-auto gap-1">
            <TabsTrigger value="profile" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              <User className="w-4 h-4 mr-2" />
              Profile
            </TabsTrigger>
            {role === 'client' && (
              <TabsTrigger value="emergency" className="data-[state=active]:bg-destructive data-[state=active]:text-destructive-foreground">
                <Phone className="w-4 h-4 mr-2" />
                Emergency Contacts
              </TabsTrigger>
            )}
            {role === 'client' && (
              <TabsTrigger value="devices" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                <Volume2 className="w-4 h-4 mr-2" />
                Smart Devices
              </TabsTrigger>
            )}
            <TabsTrigger value="appearance" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              <Palette className="w-4 h-4 mr-2" />
              Appearance
            </TabsTrigger>
            {role === 'guard' && guardId && (
              <TabsTrigger value="bank" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                <Landmark className="w-4 h-4 mr-2" />
                Bank Details
              </TabsTrigger>
            )}
            {role === 'client' && (
              <TabsTrigger value="payment" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                <CreditCard className="w-4 h-4 mr-2" />
                Payment
              </TabsTrigger>
            )}
          </TabsList>

          {/* Profile Tab */}
          <TabsContent value="profile">
            <Card className="glass-card border-border">
              <CardHeader>
                <CardTitle>Profile Information</CardTitle>
                <CardDescription>Update your personal details and profile picture</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Avatar Section */}
                <div className="flex items-center gap-6">
                  <div className="relative">
                    <Avatar className="w-24 h-24 border-2 border-primary">
                      <AvatarImage src={profile?.avatar_url || ''} alt={fullName} />
                      <AvatarFallback className="bg-primary/20 text-primary text-xl font-semibold">
                        {getInitials()}
                      </AvatarFallback>
                    </Avatar>
                    <label 
                      htmlFor="avatar-upload" 
                      className="absolute bottom-0 right-0 p-2 bg-primary rounded-full cursor-pointer hover:bg-primary/90 transition-colors"
                    >
                      {uploading ? (
                        <Loader2 className="w-4 h-4 text-primary-foreground animate-spin" />
                      ) : (
                        <Camera className="w-4 h-4 text-primary-foreground" />
                      )}
                    </label>
                    <input
                      id="avatar-upload"
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleAvatarUpload}
                      disabled={uploading}
                    />
                  </div>
                  <div>
                    <h3 className="font-medium text-foreground">Profile Picture</h3>
                    <p className="text-sm text-muted-foreground">
                      Click the camera icon to upload a new photo
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Max file size: 2MB. Supported formats: JPG, PNG, GIF
                    </p>
                  </div>
                </div>

                {/* Form Fields */}
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      disabled={profile?.name_changed !== undefined && originalEmail !== (user?.email || '') ? true : false}
                      className={originalEmail !== (user?.email || '') ? 'bg-muted/50' : ''}
                      placeholder="Enter your email"
                    />
                    {originalEmail !== (user?.email || '') ? (
                      <div className="flex items-center gap-2">
                        <p className="text-xs text-muted-foreground flex-1">Email has already been changed</p>
                        {pendingEmailRequest ? (
                          <span className="text-xs text-amber-500 flex items-center gap-1">
                            <Clock className="w-3 h-3" /> Pending approval
                          </span>
                        ) : (
                          <Dialog open={emailDialogOpen} onOpenChange={setEmailDialogOpen}>
                            <DialogTrigger asChild>
                              <Button variant="outline" size="sm" className="h-7 text-xs">
                                <Send className="w-3 h-3 mr-1" /> Request Change
                              </Button>
                            </DialogTrigger>
                            <DialogContent>
                              <DialogHeader>
                                <DialogTitle>Request Email Change</DialogTitle>
                                <DialogDescription>
                                  Submit a request to change your email. An admin will review and approve it.
                                </DialogDescription>
                              </DialogHeader>
                              <div className="space-y-2">
                                <Label>New Email</Label>
                                <Input
                                  type="email"
                                  value={requestedEmail}
                                  onChange={(e) => setRequestedEmail(e.target.value)}
                                  placeholder="Enter new email address"
                                />
                              </div>
                              <DialogFooter>
                                <Button
                                  onClick={() => handleSubmitChangeRequest('email', requestedEmail)}
                                  disabled={submittingRequest || !requestedEmail.trim()}
                                >
                                  {submittingRequest ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                                  Submit Request
                                </Button>
                              </DialogFooter>
                            </DialogContent>
                          </Dialog>
                        )}
                      </div>
                    ) : (
                      <p className="text-xs text-muted-foreground">Email can only be changed once</p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="fullName">Full Name</Label>
                    <Input
                      id="fullName"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Enter your full name"
                      disabled={profile?.name_changed === true}
                      className={profile?.name_changed ? 'bg-muted/50' : ''}
                    />
                    {profile?.name_changed && (
                      <div className="flex items-center gap-2">
                        <p className="text-xs text-muted-foreground flex-1">Name has already been changed</p>
                        {pendingNameRequest ? (
                          <span className="text-xs text-amber-500 flex items-center gap-1">
                            <Clock className="w-3 h-3" /> Pending approval
                          </span>
                        ) : (
                          <Dialog open={nameDialogOpen} onOpenChange={setNameDialogOpen}>
                            <DialogTrigger asChild>
                              <Button variant="outline" size="sm" className="h-7 text-xs">
                                <Send className="w-3 h-3 mr-1" /> Request Change
                              </Button>
                            </DialogTrigger>
                            <DialogContent>
                              <DialogHeader>
                                <DialogTitle>Request Name Change</DialogTitle>
                                <DialogDescription>
                                  Submit a request to change your name. An admin will review and approve it.
                                </DialogDescription>
                              </DialogHeader>
                              <div className="space-y-2">
                                <Label>New Full Name</Label>
                                <Input
                                  value={requestedName}
                                  onChange={(e) => setRequestedName(e.target.value)}
                                  placeholder="Enter new full name"
                                />
                              </div>
                              <DialogFooter>
                                <Button
                                  onClick={() => handleSubmitChangeRequest('full_name', requestedName)}
                                  disabled={submittingRequest || !requestedName.trim()}
                                >
                                  {submittingRequest ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                                  Submit Request
                                </Button>
                              </DialogFooter>
                            </DialogContent>
                          </Dialog>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone Number</Label>
                    <Input
                      id="phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="Enter your phone number"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Role</Label>
                    <Input
                      value={role ? role.charAt(0).toUpperCase() + role.slice(1) : 'User'}
                      disabled
                      className="bg-muted/50"
                    />
                  </div>
                </div>

                <ProfileDetailsForm
                  dateOfBirth={dateOfBirth}
                  setDateOfBirth={setDateOfBirth}
                  gender={gender}
                  setGender={setGender}
                  currentAddress={currentAddress}
                  setCurrentAddress={setCurrentAddress}
                  city={city}
                  setCity={setCity}
                  province={province}
                  setProvince={setProvince}
                  postalCode={postalCode}
                  setPostalCode={setPostalCode}
                />

                <Button 
                  onClick={handleSaveProfile} 
                  disabled={saving}
                  className="w-full md:w-auto"
                >
                {saving ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    'Save Changes'
                  )}
                </Button>

                {/* Download Registration PDF for Guards */}
                {role === 'guard' && guardId && (
                  <Button
                    variant="outline"
                    onClick={async () => {
                      setGeneratingPdf(true);
                      try {
                        const response = await supabase.functions.invoke('generate-registration-pdf', {
                          body: { guard_id: guardId },
                        });
                        if (response.data?.pdf_url) {
                          window.open(response.data.pdf_url, '_blank');
                        } else {
                          toast({
                            title: 'Error',
                            description: response.data?.error || 'Failed to generate PDF',
                            variant: 'destructive',
                          });
                        }
                      } catch (error: any) {
                        toast({
                          title: 'Error',
                          description: 'Failed to generate registration PDF',
                          variant: 'destructive',
                        });
                      } finally {
                        setGeneratingPdf(false);
                      }
                    }}
                    disabled={generatingPdf}
                    className="w-full md:w-auto gap-2"
                  >
                    {generatingPdf ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Download className="w-4 h-4" />
                    )}
                    {generatingPdf ? 'Generating PDF...' : 'Download Registration PDF'}
                  </Button>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Smart Devices Tab - Client Only */}
          {role === 'client' && (
            <TabsContent value="devices">
              <SmartDevicesSettings />
            </TabsContent>
          )}

          {/* Bank Details Tab - Guard Only */}
          {role === 'guard' && guardId && (
            <TabsContent value="bank">
              <GuardBankDetails guardId={guardId} />
            </TabsContent>
          )}

          {/* Emergency Contacts Tab - Client Only */}
          {role === 'client' && (
            <TabsContent value="emergency">
              <EmergencyContacts />
            </TabsContent>
          )}

          {/* Appearance Tab */}

          <TabsContent value="appearance" className="space-y-6">
            <Card className="glass-card border-destructive/30">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <PhoneCall className="w-5 h-5 text-destructive" />
                  Emergency Call Preferences
                </CardTitle>
                <CardDescription>
                  Control whether your device automatically dials 911 when you trigger the panic / SOS button.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-start justify-between gap-4 p-4 rounded-lg bg-secondary/30 border border-border">
                  <div className="flex items-start gap-4 flex-1">
                    <div className="w-10 h-10 rounded-full bg-destructive/10 flex items-center justify-center shrink-0">
                      <PhoneCall className="w-5 h-5 text-destructive" />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-medium text-foreground">Auto-call 911 on SOS</h3>
                      <p className="text-sm text-muted-foreground mt-1">
                        When enabled, your phone will automatically dial 911 after the 10-second countdown.
                        When disabled, only your emergency contacts and smart siren will be notified.
                      </p>
                      <p className="text-xs text-muted-foreground mt-2">
                        This setting is stored on this device.
                      </p>
                    </div>
                  </div>
                  <Switch
                    checked={call911Enabled}
                    onCheckedChange={(checked) => {
                      setCall911EnabledState(checked);
                      setCall911Enabled(checked);
                      toast({
                        title: checked ? '911 auto-call enabled' : '911 auto-call disabled',
                        description: checked
                          ? 'Your device will dial 911 when SOS is triggered.'
                          : 'Your device will not call 911 on SOS. Emergency contacts will still be notified.',
                      });
                    }}
                  />
                </div>
              </CardContent>
            </Card>

            <Card className="glass-card border-border">
              <CardHeader>
                <CardTitle>Appearance</CardTitle>
                <CardDescription>Customize how the app looks and feels</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">

                <div className="flex items-center justify-between p-4 rounded-lg bg-secondary/30 border border-border">
                  <div className="flex items-center gap-4">
                    {theme === 'dark' ? (
                      <Moon className="w-6 h-6 text-primary" />
                    ) : (
                      <Sun className="w-6 h-6 text-primary" />
                    )}
                    <div>
                      <h3 className="font-medium text-foreground">Dark Mode</h3>
                      <p className="text-sm text-muted-foreground">
                        Toggle between light and dark themes
                      </p>
                    </div>
                  </div>
                  <Switch
                    checked={theme === 'dark'}
                    onCheckedChange={(checked) => setTheme(checked ? 'dark' : 'light')}
                  />
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <button
                    onClick={() => setTheme('light')}
                    className={`p-6 rounded-xl border-2 transition-all ${
                      theme === 'light' 
                        ? 'border-primary bg-primary/10' 
                        : 'border-border hover:border-primary/50'
                    }`}
                  >
                    <div className="flex items-center gap-3 mb-3">
                      <Sun className="w-5 h-5" />
                      <span className="font-medium">Light Mode</span>
                    </div>
                    <div className="h-20 rounded-lg bg-white border border-gray-200 flex items-center justify-center">
                      <div className="w-3/4 h-2 bg-gray-300 rounded" />
                    </div>
                  </button>

                  <button
                    onClick={() => setTheme('dark')}
                    className={`p-6 rounded-xl border-2 transition-all ${
                      theme === 'dark' 
                        ? 'border-primary bg-primary/10' 
                        : 'border-border hover:border-primary/50'
                    }`}
                  >
                    <div className="flex items-center gap-3 mb-3">
                      <Moon className="w-5 h-5" />
                      <span className="font-medium">Dark Mode</span>
                    </div>
                    <div className="h-20 rounded-lg bg-gray-900 border border-gray-700 flex items-center justify-center">
                      <div className="w-3/4 h-2 bg-gray-600 rounded" />
                    </div>
                  </button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Payment Tab - Client Only */}
          {role === 'client' && (
          <TabsContent value="payment">
            <Card className="glass-card border-border">
              <CardHeader>
                <CardTitle>Payment Methods</CardTitle>
                <CardDescription>Manage your payment options and billing information</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="p-6 rounded-lg bg-secondary/30 border border-border text-center">
                  <CreditCard className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                  <h3 className="font-medium text-foreground mb-2">No Payment Methods</h3>
                  <p className="text-sm text-muted-foreground mb-4">
                    You haven't added any payment methods yet. Add one to make booking guards easier.
                  </p>
                  <Button variant="outline" className="gap-2">
                    <CreditCard className="w-4 h-4" />
                    Add Payment Method
                  </Button>
                </div>

                <div className="border-t border-border pt-6">
                  <h3 className="font-medium text-foreground mb-4">Billing History</h3>
                  <div className="text-center py-8 text-muted-foreground">
                    <p>No billing history available</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
          )}
        </Tabs>
      </motion.div>
    </DashboardLayout>
  );
};

export default Settings;
