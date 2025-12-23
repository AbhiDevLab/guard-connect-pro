import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Award, Plus, Trash2, Upload, Calendar, 
  Building2, Hash, CheckCircle, Loader2, FileText
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useGuardCertifications, CreateCertificationData } from "@/hooks/useGuardCertifications";
import { format } from "date-fns";

interface CertificationsWidgetProps {
  guardId: string;
}

const certificationTypes = [
  { value: 'security_license', label: 'Security License' },
  { value: 'first_aid', label: 'First Aid/CPR' },
  { value: 'firearms', label: 'Firearms Permit' },
  { value: 'crowd_control', label: 'Crowd Control' },
  { value: 'executive_protection', label: 'Executive Protection' },
  { value: 'surveillance', label: 'Surveillance' },
  { value: 'other', label: 'Other' }
];

export function CertificationsWidget({ guardId }: CertificationsWidgetProps) {
  const { 
    certifications, 
    loading, 
    addCertification, 
    deleteCertification, 
    uploadCertificateDocument 
  } = useGuardCertifications(guardId);
  
  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState<CreateCertificationData>({
    certification_name: '',
    certification_type: '',
    issuing_authority: '',
    certificate_number: '',
    issued_date: '',
    expiry_date: ''
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.certification_name || !formData.certification_type) return;

    setSaving(true);
    const { error } = await addCertification(formData);
    setSaving(false);

    if (!error) {
      setDialogOpen(false);
      setFormData({
        certification_name: '',
        certification_type: '',
        issuing_authority: '',
        certificate_number: '',
        issued_date: '',
        expiry_date: ''
      });
    }
  };

  const handleFileUpload = async (certId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await uploadCertificateDocument(certId, file);
  };

  const isExpiringSoon = (expiryDate: string | null) => {
    if (!expiryDate) return false;
    const expiry = new Date(expiryDate);
    const thirtyDaysFromNow = new Date();
    thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);
    return expiry <= thirtyDaysFromNow;
  };

  const isExpired = (expiryDate: string | null) => {
    if (!expiryDate) return false;
    return new Date(expiryDate) < new Date();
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
              <Award className="w-5 h-5 text-primary" />
              Certifications & Training
            </CardTitle>
            <CardDescription>
              Manage your professional certifications
            </CardDescription>
          </div>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button size="sm">
                <Plus className="w-4 h-4 mr-2" />
                Add
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add Certification</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label>Certification Name *</Label>
                  <Input
                    value={formData.certification_name}
                    onChange={(e) => setFormData({ ...formData, certification_name: e.target.value })}
                    placeholder="e.g., Security Guard License"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label>Type *</Label>
                  <Select 
                    value={formData.certification_type}
                    onValueChange={(v) => setFormData({ ...formData, certification_type: v })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    <SelectContent>
                      {certificationTypes.map(type => (
                        <SelectItem key={type.value} value={type.value}>
                          {type.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Issuing Authority</Label>
                  <Input
                    value={formData.issuing_authority || ''}
                    onChange={(e) => setFormData({ ...formData, issuing_authority: e.target.value })}
                    placeholder="e.g., State Security Board"
                  />
                </div>

                <div className="space-y-2">
                  <Label>Certificate Number</Label>
                  <Input
                    value={formData.certificate_number || ''}
                    onChange={(e) => setFormData({ ...formData, certificate_number: e.target.value })}
                    placeholder="e.g., SEC-12345"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Issue Date</Label>
                    <Input
                      type="date"
                      value={formData.issued_date || ''}
                      onChange={(e) => setFormData({ ...formData, issued_date: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Expiry Date</Label>
                    <Input
                      type="date"
                      value={formData.expiry_date || ''}
                      onChange={(e) => setFormData({ ...formData, expiry_date: e.target.value })}
                    />
                  </div>
                </div>

                <Button type="submit" className="w-full" disabled={saving}>
                  {saving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    'Add Certification'
                  )}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent>
        {certifications.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <Award className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p>No certifications added yet</p>
            <p className="text-sm">Add your professional certifications to build trust</p>
          </div>
        ) : (
          <div className="space-y-3">
            <AnimatePresence>
              {certifications.map((cert, index) => (
                <motion.div
                  key={cert.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ delay: index * 0.05 }}
                  className="flex items-center gap-4 p-4 rounded-xl bg-secondary/50"
                >
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                    cert.is_verified 
                      ? 'bg-success/10 text-success' 
                      : isExpired(cert.expiry_date)
                        ? 'bg-destructive/10 text-destructive'
                        : isExpiringSoon(cert.expiry_date)
                          ? 'bg-accent/10 text-accent'
                          : 'bg-primary/10 text-primary'
                  }`}>
                    <Award className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-medium truncate">{cert.certification_name}</p>
                      {cert.is_verified && (
                        <CheckCircle className="w-4 h-4 text-success shrink-0" />
                      )}
                    </div>
                    <div className="flex items-center gap-3 text-sm text-muted-foreground">
                      {cert.issuing_authority && (
                        <span className="flex items-center gap-1">
                          <Building2 className="w-3 h-3" />
                          {cert.issuing_authority}
                        </span>
                      )}
                      {cert.expiry_date && (
                        <span className={`flex items-center gap-1 ${
                          isExpired(cert.expiry_date) 
                            ? 'text-destructive' 
                            : isExpiringSoon(cert.expiry_date) 
                              ? 'text-accent' 
                              : ''
                        }`}>
                          <Calendar className="w-3 h-3" />
                          {isExpired(cert.expiry_date) ? 'Expired' : 'Expires'} {format(new Date(cert.expiry_date), 'MMM yyyy')}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {!cert.document_url && (
                      <>
                        <input
                          type="file"
                          id={`cert-upload-${cert.id}`}
                          className="hidden"
                          accept="image/*,.pdf"
                          onChange={(e) => handleFileUpload(cert.id, e)}
                        />
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => document.getElementById(`cert-upload-${cert.id}`)?.click()}
                        >
                          <Upload className="w-4 h-4" />
                        </Button>
                      </>
                    )}
                    {cert.document_url && (
                      <FileText className="w-4 h-4 text-success" />
                    )}
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => deleteCertification(cert.id)}
                    >
                      <Trash2 className="w-4 h-4 text-destructive" />
                    </Button>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
