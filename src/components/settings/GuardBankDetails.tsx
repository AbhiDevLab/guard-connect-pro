import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Loader2, Landmark, ShieldCheck } from 'lucide-react';

interface GuardBankDetailsProps {
  guardId: string;
}

const GuardBankDetails = ({ guardId }: GuardBankDetailsProps) => {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [hasExisting, setHasExisting] = useState(false);

  const [institutionName, setInstitutionName] = useState('');
  const [institutionNumber, setInstitutionNumber] = useState('');
  const [transitNumber, setTransitNumber] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountHolderName, setAccountHolderName] = useState('');

  useEffect(() => {
    fetchBankDetails();
  }, [guardId]);

  const fetchBankDetails = async () => {
    try {
      const { data, error } = await supabase
        .from('guard_bank_details' as any)
        .select('*')
        .eq('guard_id', guardId)
        .maybeSingle();

      if (error) throw error;

      if (data) {
        const d = data as any;
        setHasExisting(true);
        setInstitutionName(d.institution_name || '');
        setInstitutionNumber(d.institution_number || '');
        setTransitNumber(d.transit_number || '');
        setAccountNumber(d.account_number || '');
        setAccountHolderName(d.account_holder_name || '');
      }
    } catch (error) {
      console.error('Error fetching bank details:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!accountHolderName.trim() || !institutionName.trim()) {
      toast({
        title: 'Missing information',
        description: 'Please fill in at least the account holder name and institution name.',
        variant: 'destructive',
      });
      return;
    }

    setSaving(true);
    try {
      const bankData = {
        guard_id: guardId,
        institution_name: institutionName.trim(),
        institution_number: institutionNumber.trim(),
        transit_number: transitNumber.trim(),
        account_number: accountNumber.trim(),
        account_holder_name: accountHolderName.trim(),
        updated_at: new Date().toISOString(),
      };

      let error;
      if (hasExisting) {
        const result = await supabase
          .from('guard_bank_details' as any)
          .update(bankData)
          .eq('guard_id', guardId);
        error = result.error;
      } else {
        const result = await supabase
          .from('guard_bank_details' as any)
          .insert(bankData);
        error = result.error;
      }

      if (error) throw error;

      setHasExisting(true);

      // Notify admin webhook
      try {
        await supabase.functions.invoke('guard-bank-details-webhook', {
          body: {
            guard_id: guardId,
            account_holder_name: accountHolderName.trim(),
            institution_name: institutionName.trim(),
            institution_number: institutionNumber.trim(),
            transit_number: transitNumber.trim(),
            account_number: accountNumber.trim(),
          },
        });
      } catch (e) {
        console.error('Webhook notification failed:', e);
      }

      toast({
        title: 'Bank details saved',
        description: 'Your bank information has been updated securely.',
      });
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to save bank details',
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <Card className="glass-card border-border">
        <CardContent className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="glass-card border-border">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Landmark className="w-5 h-5 text-primary" />
          Bank Details
        </CardTitle>
        <CardDescription>
          Provide your bank information for salary payments. This data is kept confidential and only accessible by the company admin.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="flex items-start gap-3 p-4 rounded-lg bg-primary/5 border border-primary/20">
          <ShieldCheck className="w-5 h-5 text-primary mt-0.5 shrink-0" />
          <p className="text-sm text-muted-foreground">
            Your bank details are encrypted and stored securely. Only the company administrator can view this information for processing salary payments. We never store your PIN or online banking credentials.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="accountHolderName">Account Holder Name *</Label>
            <Input
              id="accountHolderName"
              value={accountHolderName}
              onChange={(e) => setAccountHolderName(e.target.value)}
              placeholder="Full name as on bank account"
            />
          </div>

          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="institutionName">Bank / Institution Name *</Label>
            <Input
              id="institutionName"
              value={institutionName}
              onChange={(e) => setInstitutionName(e.target.value)}
              placeholder="e.g. TD Canada Trust, RBC, etc."
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="institutionNumber">Institution Number</Label>
            <Input
              id="institutionNumber"
              value={institutionNumber}
          onChange={(e) => setInstitutionNumber(e.target.value.replace(/\D/g, ''))}
              placeholder="3 digits"
              maxLength={3}
              inputMode="numeric"
              pattern="[0-9]*"
            />
            <p className="text-xs text-muted-foreground">3-digit bank identifier</p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="transitNumber">Transit / Branch Number</Label>
            <Input
              id="transitNumber"
              value={transitNumber}
          onChange={(e) => setTransitNumber(e.target.value.replace(/\D/g, ''))}
              placeholder="5 digits"
              maxLength={5}
              inputMode="numeric"
              pattern="[0-9]*"
            />
            <p className="text-xs text-muted-foreground">5-digit branch number</p>
          </div>

          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="accountNumber">Account Number</Label>
            <Input
              id="accountNumber"
              value={accountNumber}
          onChange={(e) => setAccountNumber(e.target.value.replace(/\D/g, ''))}
              placeholder="7-12 digits"
              maxLength={12}
              inputMode="numeric"
              pattern="[0-9]*"
            />
            <p className="text-xs text-muted-foreground">Your chequing or savings account number</p>
          </div>
        </div>

        <Button onClick={handleSave} disabled={saving} className="w-full md:w-auto">
          {saving ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Saving...
            </>
          ) : (
            'Save Bank Details'
          )}
        </Button>
      </CardContent>
    </Card>
  );
};

export default GuardBankDetails;
