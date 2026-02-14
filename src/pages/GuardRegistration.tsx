import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Shield, CheckCircle, Download } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { GuardRegistrationForm } from "@/components/guard/registration/GuardRegistrationForm";
import { PageLoader } from "@/components/PageLoader";
import { Button } from "@/components/ui/button";

const GuardRegistration = () => {
  const navigate = useNavigate();
  const { user, role, loading: authLoading } = useAuth();
  const [guardId, setGuardId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [registrationComplete, setRegistrationComplete] = useState(false);
  const [alreadyRegistered, setAlreadyRegistered] = useState(false);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);

  useEffect(() => {
    const checkGuardProfile = async () => {
      if (!user) {
        setLoading(false);
        return;
      }

      // Fetch guard profile
      const { data: guard, error } = await supabase
        .from('guards')
        .select('id')
        .eq('user_id', user.id)
        .maybeSingle();

      if (error) {
        console.error('Error fetching guard profile:', error);
        setLoading(false);
        return;
      }

      if (guard) {
        setGuardId(guard.id);

        // Check if registration is already complete
        const { data: registration } = await supabase
          .from('guard_registration_details')
          .select('registration_completed')
          .eq('guard_id', guard.id)
          .maybeSingle();

        if (registration?.registration_completed) {
          setAlreadyRegistered(true);
        }
      }

      setLoading(false);
    };

    if (!authLoading) {
      checkGuardProfile();
    }
  }, [user, authLoading]);

  // Redirect non-guards
  useEffect(() => {
    if (!authLoading && !loading) {
      if (!user) {
        navigate('/auth', { replace: true });
      } else if (role && role !== 'guard') {
        navigate(`/${role}`, { replace: true });
      }
    }
  }, [user, role, authLoading, loading, navigate]);

  const handleComplete = (returnedPdfUrl?: string) => {
    if (returnedPdfUrl) setPdfUrl(returnedPdfUrl);
    setRegistrationComplete(true);
  };

  const handleGoToDashboard = () => {
    navigate('/guard', { replace: true });
  };

  if (authLoading || loading) {
    return <PageLoader />;
  }

  if (!user || !guardId) {
    return <PageLoader />;
  }

  // Already registered
  if (alreadyRegistered && !registrationComplete) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="glass-card p-8 text-center max-w-md"
        >
          <CheckCircle className="w-16 h-16 text-success mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-foreground mb-2">Already Registered!</h2>
          <p className="text-muted-foreground mb-6">
            You have already completed your registration. You can access your dashboard.
          </p>
          <Button variant="hero" onClick={handleGoToDashboard} className="w-full">
            Go to Dashboard
          </Button>
        </motion.div>
      </div>
    );
  }

  // Registration complete success
  if (registrationComplete) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="glass-card p-8 text-center max-w-md"
        >
          <div className="w-20 h-20 rounded-full bg-success/20 flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="w-10 h-10 text-success" />
          </div>
          <h2 className="text-2xl font-bold text-foreground mb-2">Registration Complete!</h2>
          <p className="text-muted-foreground mb-6">
            Thank you for completing your registration. Your application is now being reviewed.
            You can start exploring your dashboard.
          </p>
          {pdfUrl && (
            <Button
              variant="outline"
              className="w-full mb-3"
              onClick={() => window.open(pdfUrl, '_blank')}
            >
              <Download className="w-4 h-4 mr-2" />
              Download Registration PDF
            </Button>
          )}
          <Button variant="hero" onClick={handleGoToDashboard} className="w-full">
            Go to Dashboard
          </Button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background py-8 px-4">
      {/* Header */}
      <div className="max-w-4xl mx-auto mb-8">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary to-primary/70 flex items-center justify-center shadow-lg shadow-primary/25">
            <Shield className="w-6 h-6 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-foreground">
              Security Guard Registration
            </h1>
            <p className="text-muted-foreground">
              Complete your profile to start receiving assignments
            </p>
          </div>
        </div>
      </div>

      {/* Registration Form */}
      <GuardRegistrationForm
        guardId={guardId}
        userEmail={user.email || ""}
        userName={user.user_metadata?.full_name || ""}
        onComplete={handleComplete}
      />
    </div>
  );
};

export default GuardRegistration;
