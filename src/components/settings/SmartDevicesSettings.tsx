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
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
} from 'lucide-react';
import { useSmartDevices, DeviceBrand, DeviceType } from '@/hooks/useSmartDevices';
import { formatDistanceToNow } from 'date-fns';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';

export function SmartDevicesSettings() {
  const { 
    sirenDevices, 
    loading, 
    saving, 
    testing,
    addDevice, 
    deleteDevice, 
    toggleDevice, 
    testDevice 
  } = useSmartDevices();

  const [showAddDialog, setShowAddDialog] = useState(false);
  const [newDevice, setNewDevice] = useState({
    device_name: '',
    device_brand: 'ifttt' as DeviceBrand,
    webhook_url: '',
  });

  const handleAddDevice = async () => {
    const result = await addDevice({
      device_type: 'siren' as DeviceType,
      device_brand: newDevice.device_brand,
      device_name: newDevice.device_name,
      webhook_url: newDevice.webhook_url,
    });

    if (result) {
      setShowAddDialog(false);
      setNewDevice({ device_name: '', device_brand: 'ifttt', webhook_url: '' });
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
          <Volume2 className="w-5 h-5 text-primary" />
          Smart Siren Integration
        </CardTitle>
        <CardDescription>
          Connect your smart home siren to automatically sound during SOS emergencies
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Info Box */}
        <div className="p-4 rounded-lg bg-primary/10 border border-primary/20">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-primary mt-0.5" />
            <div className="space-y-1">
              <p className="text-sm font-medium text-foreground">
                How it works
              </p>
              <p className="text-sm text-muted-foreground">
                When you press the SOS button, your connected siren will automatically 
                sound a loud 110dB alarm to attract immediate attention and deter threats.
              </p>
            </div>
          </div>
        </div>

        {/* Interactive Step-by-Step Setup Guide */}
        <Accordion type="single" collapsible className="w-full">
          <AccordionItem value="setup" className="border-border">
            <AccordionTrigger className="text-sm font-medium hover:no-underline">
              <div className="flex items-center gap-2">
                <HelpCircle className="w-4 h-4 text-primary" />
                <span className="text-foreground">📖 Step-by-Step Setup Guide</span>
              </div>
            </AccordionTrigger>
            <AccordionContent className="pt-4 space-y-4">
              {/* Intro */}
              <div className="p-3 rounded-lg bg-muted/30 border border-border text-sm">
                <p className="text-muted-foreground">
                  This guide will help you connect your <strong>YoLink siren</strong> using{' '}
                  <strong>IFTTT</strong> (a free automation service). It takes about <strong>5 minutes</strong>.
                </p>
              </div>

              {/* Step 1 */}
              <div className="flex gap-4">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold text-sm">
                  1
                </div>
                <div className="flex-1 space-y-2">
                  <h4 className="font-medium text-foreground">Create an IFTTT Account</h4>
                  <p className="text-sm text-muted-foreground">
                    IFTTT (If This Then That) is a free service that connects your devices.
                  </p>
                  <a 
                    href="https://ifttt.com/join" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-3 py-2 rounded-md bg-primary/10 text-primary text-sm font-medium hover:bg-primary/20 transition-colors"
                  >
                    Open IFTTT Signup <ExternalLink className="w-4 h-4" />
                  </a>
                </div>
              </div>

              {/* Step 2 */}
              <div className="flex gap-4">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold text-sm">
                  2
                </div>
                <div className="flex-1 space-y-2">
                  <h4 className="font-medium text-foreground">Connect Webhooks Service</h4>
                  <p className="text-sm text-muted-foreground">
                    Search for <strong>"Webhooks"</strong> in IFTTT and connect it to your account. 
                    This allows GetAGuards to send alerts to your siren.
                  </p>
                  <a 
                    href="https://ifttt.com/maker_webhooks" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-3 py-2 rounded-md bg-primary/10 text-primary text-sm font-medium hover:bg-primary/20 transition-colors"
                  >
                    Connect Webhooks <ExternalLink className="w-4 h-4" />
                  </a>
                </div>
              </div>

              {/* Step 3 */}
              <div className="flex gap-4">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold text-sm">
                  3
                </div>
                <div className="flex-1 space-y-2">
                  <h4 className="font-medium text-foreground">Connect YoLink Service</h4>
                  <p className="text-sm text-muted-foreground">
                    Search for <strong>"YoLink"</strong> in IFTTT and sign in with your YoLink account 
                    (the same account you use in the YoLink app).
                  </p>
                  <a 
                    href="https://ifttt.com/yolink" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-3 py-2 rounded-md bg-primary/10 text-primary text-sm font-medium hover:bg-primary/20 transition-colors"
                  >
                    Connect YoLink <ExternalLink className="w-4 h-4" />
                  </a>
                </div>
              </div>

              {/* Step 4 */}
              <div className="flex gap-4">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold text-sm">
                  4
                </div>
                <div className="flex-1 space-y-3">
                  <h4 className="font-medium text-foreground">Create Your Applet</h4>
                  <p className="text-sm text-muted-foreground">
                    Create a new Applet with these settings:
                  </p>
                  <div className="p-3 rounded-lg bg-secondary/50 border border-border space-y-2 text-sm">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold uppercase bg-primary/20 text-primary px-2 py-0.5 rounded">IF</span>
                      <span className="text-muted-foreground">Webhooks → Receive a web request</span>
                    </div>
                    <div className="flex items-center gap-2 ml-4">
                      <span className="text-xs font-medium text-muted-foreground">Event Name:</span>
                      <code className="px-2 py-0.5 bg-muted rounded text-foreground font-mono">sos_siren</code>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold uppercase bg-success/20 text-success px-2 py-0.5 rounded">THEN</span>
                      <span className="text-muted-foreground">YoLink → Trigger siren</span>
                    </div>
                  </div>
                  <a 
                    href="https://ifttt.com/create" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-3 py-2 rounded-md bg-primary/10 text-primary text-sm font-medium hover:bg-primary/20 transition-colors"
                  >
                    Create New Applet <ExternalLink className="w-4 h-4" />
                  </a>
                </div>
              </div>

              {/* Step 5 */}
              <div className="flex gap-4">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold text-sm">
                  5
                </div>
                <div className="flex-1 space-y-2">
                  <h4 className="font-medium text-foreground">Get Your Webhook URL</h4>
                  <p className="text-sm text-muted-foreground">
                    Go to Webhooks settings → click <strong>"Documentation"</strong> → copy your unique webhook URL.
                  </p>
                  <a 
                    href="https://ifttt.com/maker_webhooks/settings" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-3 py-2 rounded-md bg-primary/10 text-primary text-sm font-medium hover:bg-primary/20 transition-colors"
                  >
                    Open Webhooks Settings <ExternalLink className="w-4 h-4" />
                  </a>
                </div>
              </div>

              {/* Step 6 */}
              <div className="flex gap-4">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-success text-success-foreground flex items-center justify-center">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div className="flex-1 space-y-2">
                  <h4 className="font-medium text-foreground">Add Your Siren Below</h4>
                  <p className="text-sm text-muted-foreground">
                    Click <strong>"Add Siren"</strong> below and paste your webhook URL. Replace{' '}
                    <code className="px-1 py-0.5 bg-muted rounded text-xs">{'{event}'}</code> with{' '}
                    <code className="px-1 py-0.5 bg-muted rounded text-xs">sos_siren</code>.
                  </p>
                  <div className="p-3 rounded-lg bg-muted/50 border border-border font-mono text-xs text-muted-foreground break-all">
                    https://maker.ifttt.com/trigger/<span className="text-primary font-bold">sos_siren</span>/with/key/<span className="text-primary">YOUR_KEY_HERE</span>
                  </div>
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
                    Connect your smart siren using IFTTT or a direct webhook URL
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label htmlFor="device_name">Device Name</Label>
                    <Input
                      id="device_name"
                      placeholder="e.g., Living Room Siren"
                      value={newDevice.device_name}
                      onChange={(e) => setNewDevice({ ...newDevice, device_name: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="device_brand">Integration Type</Label>
                    <Select
                      value={newDevice.device_brand}
                      onValueChange={(value) => setNewDevice({ ...newDevice, device_brand: value as DeviceBrand })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ifttt">IFTTT (Recommended)</SelectItem>
                        <SelectItem value="yolink">YoLink Direct API</SelectItem>
                        <SelectItem value="home_assistant">Home Assistant</SelectItem>
                        <SelectItem value="other">Other Webhook</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="webhook_url">Webhook URL</Label>
                    <Input
                      id="webhook_url"
                      type="url"
                      placeholder="https://maker.ifttt.com/trigger/..."
                      value={newDevice.webhook_url}
                      onChange={(e) => setNewDevice({ ...newDevice, webhook_url: e.target.value })}
                    />
                    <p className="text-xs text-muted-foreground">
                      The URL that will be called when SOS is triggered
                    </p>
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setShowAddDialog(false)}>
                    Cancel
                  </Button>
                  <Button 
                    onClick={handleAddDevice} 
                    disabled={saving || !newDevice.device_name || !newDevice.webhook_url}
                  >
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
              {sirenDevices.map((device) => (
                <div
                  key={device.id}
                  className="flex items-center justify-between p-4 rounded-lg bg-secondary/30 border border-border"
                >
                  <div className="flex items-center gap-4">
                    <div className={`p-2 rounded-full ${device.is_enabled ? 'bg-primary/20' : 'bg-muted'}`}>
                      <Volume2 className={`w-5 h-5 ${device.is_enabled ? 'text-primary' : 'text-muted-foreground'}`} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-foreground">{device.device_name}</span>
                        <span className="text-xs px-2 py-0.5 rounded bg-muted text-muted-foreground uppercase">
                          {device.device_brand}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1">
                        {device.last_triggered_at ? (
                          <>
                            <CheckCircle2 className="w-3 h-3 text-success" />
                            Last triggered {formatDistanceToNow(new Date(device.last_triggered_at), { addSuffix: true })}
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
              ))}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
