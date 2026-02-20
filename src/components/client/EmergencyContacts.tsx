import { useState } from 'react';
import { motion } from 'framer-motion';
import { Phone, User, Trash2, Save, Plus, AlertTriangle, Volume2, ChevronDown, ChevronUp, Shield, MapPin, Clock } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useEmergencyContacts } from '@/hooks/useEmergencyContacts';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';

interface ContactFormData {
  contact_name: string;
  phone_number: string;
}

function VoiceScriptPreview() {
  const [open, setOpen] = useState(false);

  return (
    <div className="rounded-xl border border-destructive/30 bg-destructive/5 overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between p-4 text-left hover:bg-destructive/10 transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-full bg-destructive/15 flex items-center justify-center shrink-0">
            <Volume2 className="h-4 w-4 text-destructive" />
          </div>
          <div>
            <p className="font-semibold text-sm text-foreground">Automated Voice Call Script</p>
            <p className="text-xs text-muted-foreground">Hear exactly what your contacts will be told</p>
          </div>
        </div>
        {open ? (
          <ChevronUp className="h-4 w-4 text-muted-foreground shrink-0" />
        ) : (
          <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0" />
        )}
      </button>

      {open && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.2 }}
          className="px-4 pb-4 space-y-4"
        >
          {/* Voice badge */}
          <div className="flex items-center gap-2 flex-wrap">
            <Badge variant="outline" className="border-destructive/40 text-destructive text-xs gap-1.5">
              <Volume2 className="h-3 w-3" /> Polly.Joanna (en-US)
            </Badge>
            <Badge variant="outline" className="border-primary/40 text-primary text-xs gap-1.5">
              <Phone className="h-3 w-3" /> Simultaneous Calls
            </Badge>
            <Badge variant="outline" className="border-success/40 text-success text-xs gap-1.5">
              <Clock className="h-3 w-3" /> Auto-triggered
            </Badge>
          </div>

          {/* Script box */}
          <div className="rounded-lg border border-border bg-card p-4 space-y-3">
            <div className="flex items-center gap-2 mb-1">
              <Shield className="h-4 w-4 text-destructive shrink-0" />
              <span className="text-xs font-semibold uppercase tracking-wide text-destructive">Live Call Script</span>
            </div>
            <div className="space-y-2 text-sm text-foreground font-mono leading-relaxed">
              <p>
                <span className="text-muted-foreground text-xs">[Opening] </span>
                <span className="font-medium">"Urgent emergency alert from Get A Guards."</span>
              </p>
              <p>
                <span className="text-muted-foreground text-xs">[Identity] </span>
                <span className="font-medium">"<span className="text-primary italic">[Client Name]</span> needs immediate assistance."</span>
              </p>
              <p>
                <span className="text-muted-foreground text-xs">[Custom Msg] </span>
                <span className="font-medium">"Message: <span className="text-primary italic">[Any custom note if added]</span>."</span>
              </p>
              <p>
                <span className="text-muted-foreground text-xs">[Location] </span>
                <span className="font-medium">"Location coordinates: <span className="text-primary italic">[GPS Lat/Lng]</span>. A map link has been sent to your phone."</span>
              </p>
              <p>
                <span className="text-muted-foreground text-xs">[CTA] </span>
                <span className="font-medium">"Please respond immediately."</span>
              </p>
              <p className="border-t border-border pt-2">
                <span className="text-muted-foreground text-xs">[Confirm] </span>
                <span className="font-medium">"Press any key to confirm you received this alert."</span>
              </p>
              <p>
                <span className="text-muted-foreground text-xs">[No reply] </span>
                <span className="font-medium text-muted-foreground">"No response received. We will try again. Goodbye."</span>
              </p>
            </div>
          </div>

          {/* How it works */}
          <div className="rounded-lg bg-secondary/40 border border-border p-3 space-y-2">
            <p className="text-xs font-semibold text-foreground">How it works when Panic is triggered:</p>
            <ol className="text-xs text-muted-foreground space-y-1 list-none">
              <li className="flex items-start gap-2">
                <span className="bg-destructive text-destructive-foreground rounded-full w-4 h-4 flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">1</span>
                GPS location is captured instantly
              </li>
              <li className="flex items-start gap-2">
                <span className="bg-destructive text-destructive-foreground rounded-full w-4 h-4 flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">2</span>
                All 3 contacts receive a simultaneous call from our company number
              </li>
              <li className="flex items-start gap-2">
                <span className="bg-destructive text-destructive-foreground rounded-full w-4 h-4 flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">3</span>
                A Google Maps SMS link is sent to each contact's phone
              </li>
              <li className="flex items-start gap-2">
                <span className="bg-destructive text-destructive-foreground rounded-full w-4 h-4 flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">4</span>
                Admin & assigned guard are also alerted in real-time
              </li>
            </ol>
          </div>
        </motion.div>
      )}
    </div>
  );
}

export function EmergencyContacts() {
  const { contacts, loading, saving, saveContact, deleteContact } = useEmergencyContacts();
  const [editingPriority, setEditingPriority] = useState<number | null>(null);
  const [formData, setFormData] = useState<ContactFormData>({ contact_name: '', phone_number: '' });

  const priorities = [1, 2, 3];

  const getContactByPriority = (priority: number) => {
    return contacts.find(c => c.priority === priority);
  };

  const handleEdit = (priority: number) => {
    const existing = getContactByPriority(priority);
    if (existing) {
      setFormData({ contact_name: existing.contact_name, phone_number: existing.phone_number });
    } else {
      setFormData({ contact_name: '', phone_number: '' });
    }
    setEditingPriority(priority);
  };

  const handleSave = async () => {
    if (!editingPriority) return;
    
    if (!formData.contact_name.trim() || !formData.phone_number.trim()) {
      return;
    }

    const success = await saveContact(formData.contact_name, formData.phone_number, editingPriority);
    if (success) {
      setEditingPriority(null);
      setFormData({ contact_name: '', phone_number: '' });
    }
  };

  const handleDelete = async (id: string) => {
    await deleteContact(id);
    setEditingPriority(null);
  };

  const handleCancel = () => {
    setEditingPriority(null);
    setFormData({ contact_name: '', phone_number: '' });
  };

  if (loading) {
    return (
      <Card className="border-destructive/20 bg-destructive/5">
        <CardHeader>
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-72" />
        </CardHeader>
        <CardContent className="space-y-4">
          {[1, 2, 3].map(i => (
            <Skeleton key={i} className="h-20 w-full" />
          ))}
        </CardContent>
      </Card>
    );
  }

  const filledCount = contacts.length;

  return (
    <div className="space-y-4">
      <Card className="border-destructive/20 bg-destructive/5">
        <CardHeader>
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <CardTitle className="flex items-center gap-2 text-destructive">
                <AlertTriangle className="h-5 w-5" />
                Emergency Contacts
              </CardTitle>
              <CardDescription>
                When you trigger the <strong>Panic Button</strong>, our system will simultaneously call all your contacts
                with an automated voice message and send them your GPS location via SMS.
              </CardDescription>
            </div>
            <Badge
              variant="outline"
              className={filledCount === 3
                ? 'border-success/50 text-success bg-success/10 shrink-0'
                : 'border-destructive/40 text-destructive bg-destructive/10 shrink-0'
              }
            >
              {filledCount}/3 Added
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {priorities.map((priority) => {
            const contact = getContactByPriority(priority);
            const isEditing = editingPriority === priority;

            return (
              <motion.div
                key={priority}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: priority * 0.08 }}
                className="rounded-lg border bg-card p-4"
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="flex items-center justify-center w-6 h-6 rounded-full bg-destructive/15 text-destructive text-xs font-bold">
                      {priority}
                    </span>
                    <span className="text-sm font-medium text-muted-foreground">
                      Contact #{priority}
                      {priority === 1 && <span className="ml-1.5 text-[10px] text-destructive font-semibold uppercase tracking-wide">Primary</span>}
                    </span>
                  </div>
                  {contact && !isEditing && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDelete(contact.id)}
                      disabled={saving}
                      className="text-destructive hover:text-destructive h-7 w-7 p-0"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>

                {isEditing ? (
                  <div className="space-y-3">
                    <div className="space-y-2">
                      <Label htmlFor={`name-${priority}`}>Contact Name</Label>
                      <div className="relative">
                        <User className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                          id={`name-${priority}`}
                          placeholder="e.g. John Doe"
                          value={formData.contact_name}
                          onChange={(e) => setFormData(prev => ({ ...prev, contact_name: e.target.value }))}
                          className="pl-10"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor={`phone-${priority}`}>Phone Number</Label>
                      <div className="relative">
                        <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                          id={`phone-${priority}`}
                          type="tel"
                          placeholder="+1 (555) 123-4567"
                          value={formData.phone_number}
                          onChange={(e) => setFormData(prev => ({ ...prev, phone_number: e.target.value }))}
                          className="pl-10"
                        />
                      </div>
                      <p className="text-[11px] text-muted-foreground">Include country code, e.g. +1 for Canada/US</p>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        onClick={handleSave}
                        disabled={saving || !formData.contact_name.trim() || !formData.phone_number.trim()}
                      >
                        <Save className="h-4 w-4 mr-1" />
                        {saving ? 'Saving...' : 'Save Contact'}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={handleCancel}
                        disabled={saving}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : contact ? (
                  <div
                    className="flex items-center justify-between cursor-pointer hover:bg-accent/50 rounded-md p-2 -m-2"
                    onClick={() => handleEdit(priority)}
                  >
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-full bg-destructive/10 flex items-center justify-center shrink-0">
                        <User className="h-5 w-5 text-destructive" />
                      </div>
                      <div>
                        <p className="font-medium text-sm">{contact.contact_name}</p>
                        <p className="text-xs text-muted-foreground flex items-center gap-1">
                          <Phone className="h-3 w-3" />
                          {contact.phone_number}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs text-muted-foreground">Tap to edit</span>
                  </div>
                ) : (
                  <Button
                    variant="outline"
                    className="w-full border-dashed border-destructive/30 text-destructive/70 hover:text-destructive hover:border-destructive/60 hover:bg-destructive/5"
                    onClick={() => handleEdit(priority)}
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Add Emergency Contact #{priority}
                  </Button>
                )}
              </motion.div>
            );
          })}

          <p className="text-xs text-muted-foreground mt-2 flex items-start gap-1.5">
            <MapPin className="h-3.5 w-3.5 shrink-0 mt-0.5 text-destructive" />
            Add trusted family members or friends. They'll receive a call <em>and</em> a GPS map link the moment you hit Panic.
          </p>
        </CardContent>
      </Card>

      {/* Voice Script Preview */}
      <VoiceScriptPreview />
    </div>
  );
}
