import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  AlertTriangle,
  Plus,
  Trash2,
  Volume2,
  Loader2,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  PhoneCall,
} from 'lucide-react';
import { useSmartDevices, DeviceBrand, DeviceType } from '@/hooks/useSmartDevices';
import { formatDistanceToNow } from 'date-fns';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';

const BRAND_LABELS: Record<DeviceBrand, string> = {
  gsm_call: 'GSM Siren (SIM call)',
  ifttt: 'IFTTT Webhook',
  home_assistant: 'Home Assistant',
  other: 'Other Webhook',
};

export function SmartDevicesSettings() {
  const {
    sirenDevices,
    loading,
    saving,
    testing,
    addDevice,
    deleteDevice,
    toggleDevice,
    testDevice,
  } = useSmartDevices();

  const [showAddDialog, setShowAddDialog] = useState(false);
  const [newDevice, setNewDevice] = useState({
    device_name: '',
    device_brand: 'gsm_call' as DeviceBrand,
    webhook_url: '',
    phone_number: '',
  });

  const isGsm = newDevice.device_brand === 'gsm_call';

  const handleAddDevice = async () => {
    const result = await addDevice({
      device_type: 'siren' as DeviceType,
      device_brand: newDevice.device_brand,
      device_name: newDevice.device_name,
      webhook_url: isGsm ? undefined : newDevice.webhook_url,
      phone_number: isGsm ? newDevice.phone_number : undefined,
    });

    if (result) {
      setShowAddDialog(false);
      setNewDevice({ device_name: '', device_brand: 'gsm_call', webhook_url: '', phone_number: '' });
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

  const canSubmit =
    !!newDevice.device_name &&
    (isGsm ? !!newDevice.phone_number : !!newDevice.webhook_url);

  return (
    <Card className="glass-card border-border">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Volume2 className="w-5 h-5 text-primary" />
          Smart Siren Integration
        </CardTitle>
        <CardDescription>
          Connect your siren so it sounds automatically when you trigger SOS
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Info Box */}
        <div className="p-4 rounded-lg bg-primary/10 border border-primary/20">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-primary mt-0.5" />
            <div className="space-y-1">
              <p className="text-sm font-medium text-foreground">How it works</p>
              <p className="text-sm text-muted-foreground">
                When you press SOS, GetAGuards will either place a silent phone call to your
                GSM siren's SIM number (which makes it ring and triggers the alarm) or fire a
                webhook to your smart-home platform.
              </p>
            </div>
          </div>
        </div>

        {/* Setup Guide */}
        <Accordion type="single" collapsible className="w-full">
          <AccordionItem value="setup" className="border-border">
            <AccordionTrigger className="text-sm font-medium hover:no-underline">
              <div className="flex items-center gap-2">
                <HelpCircle className="w-4 h-4 text-primary" />
                <span className="text-foreground">Setup Guide — GSM Siren</span>
              </div>
            </AccordionTrigger>
            <AccordionContent className="pt-4 space-y-4">
              <div className="p-3 rounded-lg bg-muted/30 border border-border text-sm text-muted-foreground">
                A GSM siren is essentially a small cellphone wired to an alarm. Insert a
                voice-capable SIM, give it a number, and any incoming call will trigger the
                siren — the call is never answered, so it stays free.
              </div>

              {/* Step 1 */}
              <div className="flex gap-4">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold text-sm">1</div>
                <div className="flex-1 space-y-1">
                  <h4 className="font-medium text-foreground">Insert a SIM card</h4>
                  <p className="text-sm text-muted-foreground">
                    Power the device off, slide the SIM tray out (front-left slot), insert a
                    Nano/Micro SIM with gold contacts facing down, reconnect power and wait
                    ~60 seconds for the network LED to go solid.
                  </p>
                </div>
              </div>

              {/* Step 2 */}
              <div className="flex gap-4">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold text-sm">2</div>
                <div className="flex-1 space-y-1">
                  <h4 className="font-medium text-foreground">Authorize GetAGuards' number</h4>
                  <p className="text-sm text-muted-foreground">
                    Most GSM sirens only trigger from pre-authorized callers. Send the
                    manufacturer's SMS commands (e.g. <code className="px-1 bg-muted rounded">#00#</code> /
                    <code className="px-1 bg-muted rounded ml-1">#01#+1XXXXXXXXXX#</code>) to add
                    our Twilio number to its allow-list.
                  </p>
                </div>
              </div>

              {/* Step 3 */}
              <div className="flex gap-4">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-success text-success-foreground flex items-center justify-center">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div className="flex-1 space-y-1">
                  <h4 className="font-medium text-foreground">Register the SIM number below</h4>
                  <p className="text-sm text-muted-foreground">
                    Click <strong>Add Siren</strong>, pick <strong>GSM Siren (SIM call)</strong>,
                    and paste the SIM's phone number in international format
                    (<code className="px-1 bg-muted rounded">+14155551234</code>). Use the
                    Test button to confirm the alarm sounds.
                  </p>
                </div>
              </div>
            </AccordionContent>
          </AccordionItem>
        </Accordion>

        {/* Device List */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-medium text-foreground">Your Devices</h3>
            <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
              <DialogTrigger asChild>
                <Button size="sm" className="gap-2">
                  <Plus className="w-4 h-4" />
                  Add Siren
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add Smart Siren</DialogTitle>
                  <DialogDescription>
                    Connect a GSM siren via SIM phone number, or a smart-home platform via webhook
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label htmlFor="device_name">Device Name</Label>
                    <Input
                      id="device_name"
                      placeholder="e.g., Front Door Siren"
                      value={newDevice.device_name}
                      onChange={(e) => setNewDevice({ ...newDevice, device_name: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="device_brand">Integration Type</Label>
                    <Select
                      value={newDevice.device_brand}
                      onValueChange={(value) =>
                        setNewDevice({ ...newDevice, device_brand: value as DeviceBrand })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="gsm_call">GSM Siren (SIM call) — Recommended</SelectItem>
                        <SelectItem value="ifttt">IFTTT Webhook</SelectItem>
                        <SelectItem value="home_assistant">Home Assistant</SelectItem>
                        <SelectItem value="other">Other Webhook</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {isGsm ? (
                    <div className="space-y-2">
                      <Label htmlFor="phone_number">SIM Phone Number</Label>
                      <Input
                        id="phone_number"
                        type="tel"
                        placeholder="+14155551234 or +919876543210"
                        value={newDevice.phone_number}
                        onChange={(e) =>
                          setNewDevice({ ...newDevice, phone_number: e.target.value })
                        }
                      />
                      <p className="text-xs text-muted-foreground">
                        Use international (E.164) format — US (<code className="px-1 bg-muted rounded">+1XXXXXXXXXX</code>),
                        India (<code className="px-1 bg-muted rounded">+91XXXXXXXXXX</code>), or any other country.
                        We'll place a short call to this number on SOS — the ring itself triggers the siren.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <Label htmlFor="webhook_url">Webhook URL</Label>
                      <Input
                        id="webhook_url"
                        type="url"
                        placeholder="https://maker.ifttt.com/trigger/..."
                        value={newDevice.webhook_url}
                        onChange={(e) =>
                          setNewDevice({ ...newDevice, webhook_url: e.target.value })
                        }
                      />
                      <p className="text-xs text-muted-foreground">
                        Called when SOS is triggered.
                      </p>
                    </div>
                  )}
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setShowAddDialog(false)}>
                    Cancel
                  </Button>
                  <Button onClick={handleAddDevice} disabled={saving || !canSubmit}>
                    {saving ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Adding...
                      </>
                    ) : (
                      'Add Device'
                    )}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>

          {sirenDevices.length === 0 ? (
            <div className="p-8 rounded-lg bg-secondary/30 border border-border text-center">
              <Volume2 className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="font-medium text-foreground mb-2">No Sirens Connected</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Add a smart siren to enable automatic alerts during emergencies
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {sirenDevices.map((device) => {
                const isGsmDevice = device.device_brand === 'gsm_call';
                return (
                  <div
                    key={device.id}
                    className="flex items-center justify-between p-4 rounded-lg bg-secondary/30 border border-border"
                  >
                    <div className="flex items-center gap-4">
                      <div
                        className={`p-2 rounded-full ${
                          device.is_enabled ? 'bg-primary/20' : 'bg-muted'
                        }`}
                      >
                        {isGsmDevice ? (
                          <PhoneCall
                            className={`w-5 h-5 ${
                              device.is_enabled ? 'text-primary' : 'text-muted-foreground'
                            }`}
                          />
                        ) : (
                          <Volume2
                            className={`w-5 h-5 ${
                              device.is_enabled ? 'text-primary' : 'text-muted-foreground'
                            }`}
                          />
                        )}
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-medium text-foreground">{device.device_name}</span>
                          <span className="text-xs px-2 py-0.5 rounded bg-muted text-muted-foreground">
                            {BRAND_LABELS[device.device_brand as DeviceBrand] ?? device.device_brand}
                          </span>
                        </div>
                        {isGsmDevice && device.phone_number && (
                          <div className="text-xs text-muted-foreground mt-0.5 font-mono">
                            {device.phone_number}
                          </div>
                        )}
                        <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1">
                          {device.last_triggered_at ? (
                            <>
                              <CheckCircle2 className="w-3 h-3 text-success" />
                              Last triggered{' '}
                              {formatDistanceToNow(new Date(device.last_triggered_at), {
                                addSuffix: true,
                              })}
                            </>
                          ) : (
                            <>
                              <AlertCircle className="w-3 h-3" />
                              Never triggered
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => testDevice(device.id)}
                        disabled={testing === device.id}
                      >
                        {testing === device.id ? (
                          <>
                            <Loader2 className="w-4 h-4 mr-1 animate-spin" />
                            Testing...
                          </>
                        ) : (
                          'Test'
                        )}
                      </Button>
                      <Switch
                        checked={device.is_enabled}
                        onCheckedChange={(checked) => toggleDevice(device.id, checked)}
                      />
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => deleteDevice(device.id)}
                        className="text-destructive hover:text-destructive hover:bg-destructive/10"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
