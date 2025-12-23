import { useState } from "react";
import { motion } from "framer-motion";
import { 
  Shield, CheckCircle, AlertCircle, Clock, Upload, 
  FileText, User, Home, Loader2, BadgeCheck
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useGuardVerification } from "@/hooks/useGuardVerification";

interface VerificationWidgetProps {
  guardId: string;
}

const statusConfig = {
  pending: { color: "text-accent", bg: "bg-accent/10", icon: Clock, label: "Pending" },
  in_review: { color: "text-primary", bg: "bg-primary/10", icon: FileText, label: "In Review" },
  approved: { color: "text-success", bg: "bg-success/10", icon: CheckCircle, label: "Approved" },
  rejected: { color: "text-destructive", bg: "bg-destructive/10", icon: AlertCircle, label: "Rejected" }
};

export function VerificationWidget({ guardId }: VerificationWidgetProps) {
  const { 
    verification, 
    loading, 
    initializeVerification, 
    uploadDocument, 
    requestBackgroundCheck 
  } = useGuardVerification(guardId);
  const [uploading, setUploading] = useState<string | null>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: 'identity' | 'address') => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(type);
    await uploadDocument(file, type);
    setUploading(null);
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

  if (!verification) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-primary" />
            Verification Required
          </CardTitle>
          <CardDescription>
            Complete your verification to start accepting bookings
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button onClick={initializeVerification} className="w-full">
            <BadgeCheck className="w-4 h-4 mr-2" />
            Start Verification Process
          </Button>
        </CardContent>
      </Card>
    );
  }

  const status = statusConfig[verification.status];
  const StatusIcon = status.icon;

  const completedSteps = [
    verification.identity_verified,
    verification.address_verified,
    verification.background_check_status === 'completed'
  ].filter(Boolean).length;
  const progress = (completedSteps / 3) * 100;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-primary" />
            Verification Status
          </CardTitle>
          <span className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-sm ${status.bg} ${status.color}`}>
            <StatusIcon className="w-4 h-4" />
            {status.label}
          </span>
        </div>
        <CardDescription>
          Complete all steps to get verified
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Progress */}
        <div>
          <div className="flex justify-between text-sm mb-2">
            <span className="text-muted-foreground">Verification Progress</span>
            <span className="font-medium">{completedSteps}/3 complete</span>
          </div>
          <Progress value={progress} className="h-2" />
        </div>

        {/* Verification Steps */}
        <div className="space-y-4">
          {/* Identity Verification */}
          <motion.div 
            className="flex items-center gap-4 p-4 rounded-xl bg-secondary/50"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
              verification.identity_verified ? 'bg-success/10 text-success' : 'bg-muted text-muted-foreground'
            }`}>
              <User className="w-5 h-5" />
            </div>
            <div className="flex-1">
              <p className="font-medium">Identity Verification</p>
              <p className="text-sm text-muted-foreground">
                {verification.identity_verified ? 'Verified' : 'Upload a government-issued ID'}
              </p>
            </div>
            {!verification.identity_verified && (
              <div>
                <input
                  type="file"
                  id="identity-upload"
                  className="hidden"
                  accept="image/*,.pdf"
                  onChange={(e) => handleFileUpload(e, 'identity')}
                />
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => document.getElementById('identity-upload')?.click()}
                  disabled={uploading === 'identity'}
                >
                  {uploading === 'identity' ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <Upload className="w-4 h-4 mr-2" />
                      Upload
                    </>
                  )}
                </Button>
              </div>
            )}
            {verification.identity_verified && (
              <CheckCircle className="w-5 h-5 text-success" />
            )}
          </motion.div>

          {/* Address Verification */}
          <motion.div 
            className="flex items-center gap-4 p-4 rounded-xl bg-secondary/50"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
              verification.address_verified ? 'bg-success/10 text-success' : 'bg-muted text-muted-foreground'
            }`}>
              <Home className="w-5 h-5" />
            </div>
            <div className="flex-1">
              <p className="font-medium">Address Verification</p>
              <p className="text-sm text-muted-foreground">
                {verification.address_verified ? 'Verified' : 'Upload proof of address'}
              </p>
            </div>
            {!verification.address_verified && (
              <div>
                <input
                  type="file"
                  id="address-upload"
                  className="hidden"
                  accept="image/*,.pdf"
                  onChange={(e) => handleFileUpload(e, 'address')}
                />
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => document.getElementById('address-upload')?.click()}
                  disabled={uploading === 'address'}
                >
                  {uploading === 'address' ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <Upload className="w-4 h-4 mr-2" />
                      Upload
                    </>
                  )}
                </Button>
              </div>
            )}
            {verification.address_verified && (
              <CheckCircle className="w-5 h-5 text-success" />
            )}
          </motion.div>

          {/* Background Check */}
          <motion.div 
            className="flex items-center gap-4 p-4 rounded-xl bg-secondary/50"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
              verification.background_check_status === 'completed' 
                ? 'bg-success/10 text-success' 
                : 'bg-muted text-muted-foreground'
            }`}>
              <FileText className="w-5 h-5" />
            </div>
            <div className="flex-1">
              <p className="font-medium">Background Check</p>
              <p className="text-sm text-muted-foreground capitalize">
                {verification.background_check_status === 'not_started' 
                  ? 'Not started' 
                  : verification.background_check_status}
              </p>
            </div>
            {verification.background_check_status === 'not_started' && (
              <Button 
                variant="outline" 
                size="sm"
                onClick={requestBackgroundCheck}
              >
                Request Check
              </Button>
            )}
            {verification.background_check_status === 'completed' && (
              <CheckCircle className="w-5 h-5 text-success" />
            )}
            {verification.background_check_status === 'requested' && (
              <Clock className="w-5 h-5 text-accent" />
            )}
          </motion.div>
        </div>

        {verification.rejection_reason && (
          <div className="p-4 rounded-xl bg-destructive/10 text-destructive">
            <p className="font-medium mb-1">Rejection Reason:</p>
            <p className="text-sm">{verification.rejection_reason}</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
