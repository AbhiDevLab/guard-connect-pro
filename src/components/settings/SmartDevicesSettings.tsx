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

        {/* Setup Instructions */}
        <Accordion type="single" collapsible className="w-full">
          <AccordionItem value="setup" className="border-border">
            <AccordionTrigger className="text-sm font-medium hover:no-underline">
              <div className="flex items-center gap-2">
                <HelpCircle className="w-4 h-4" />
                How to set up IFTTT with YoLink Siren
              </div>
            </AccordionTrigger>
            <AccordionContent className="text-sm text-muted-foreground space-y-3 pt-2">
              <ol className="list-decimal list-inside space-y-2">
                <li>
                  Go to{' '}
                  <a 
                    href="https://ifttt.com" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-primary hover:underline inline-flex items-center gap-1"
                  >
                    ifttt.com <ExternalLink className="w-3 h-3" />
                  </a>
                  {' '}and create a free account
                </li>
                <li>Search for "Webhooks" and connect it to your account</li>
                <li>Search for "YoLink" and connect your YoLink account</li>
                <li>
                  Create a new Applet:
                  <ul className="list-disc list-inside ml-4 mt-1 space-y-1">
                    <li><strong>If:</strong> Select "Webhooks" → "Receive a web request"</li>
                    <li><strong>Event Name:</strong> Enter "sos_siren"</li>
                    <li><strong>Then:</strong> Select "YoLink" → "Trigger siren"</li>
                  </ul>
                </li>
                <li>
                  Go to{' '}
                  <a 
                    href="https://ifttt.com/maker_webhooks" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-primary hover:underline inline-flex items-center gap-1"
                  >
                    Webhooks settings <ExternalLink className="w-3 h-3" />
                  </a>
                  {' '}→ Documentation
                </li>
                <li>Copy your unique webhook URL (it includes your key)</li>
                <li>Paste the URL below and replace <code>{'{event}'}</code> with "sos_siren"</li>
              </ol>
              <p className="text-xs bg-muted/50 p-2 rounded font-mono">
                Example: https://maker.ifttt.com/trigger/sos_siren/with/key/YOUR_KEY
              </p>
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
