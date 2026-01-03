import { useState } from 'react';
import { motion } from 'framer-motion';
import { Phone, User, Trash2, Save, Plus, AlertTriangle } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useEmergencyContacts } from '@/hooks/useEmergencyContacts';
import { Skeleton } from '@/components/ui/skeleton';

interface ContactFormData {
  contact_name: string;
  phone_number: string;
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

  return (
    <Card className="border-destructive/20 bg-destructive/5">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-destructive">
          <AlertTriangle className="h-5 w-5" />
          Emergency Contacts
        </CardTitle>
        <CardDescription>
          These contacts will receive a text message when you trigger an SOS alert.
          You can add up to 3 contacts.
        </CardDescription>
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
              transition={{ delay: priority * 0.1 }}
              className="rounded-lg border bg-card p-4"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-muted-foreground">
                  Contact #{priority}
                </span>
                {contact && !isEditing && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDelete(contact.id)}
                    disabled={saving}
                    className="text-destructive hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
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
                        placeholder="John Doe"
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
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      onClick={handleSave}
                      disabled={saving || !formData.contact_name.trim() || !formData.phone_number.trim()}
                    >
                      <Save className="h-4 w-4 mr-1" />
                      Save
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
                    <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                      <User className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <p className="font-medium">{contact.contact_name}</p>
                      <p className="text-sm text-muted-foreground">{contact.phone_number}</p>
                    </div>
                  </div>
                  <span className="text-xs text-muted-foreground">Click to edit</span>
                </div>
              ) : (
                <Button
                  variant="outline"
                  className="w-full border-dashed"
                  onClick={() => handleEdit(priority)}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Emergency Contact
                </Button>
              )}
            </motion.div>
          );
        })}

        <p className="text-xs text-muted-foreground mt-4">
          💡 Tip: Add trusted family members or friends who can assist you in an emergency.
        </p>
      </CardContent>
    </Card>
  );
}
