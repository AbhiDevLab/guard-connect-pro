import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Shield, Mail, Lock, ArrowRight, User, Eye, EyeOff, Phone, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Link, useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";

type UserRole = "client" | "guard";
type LoginMethod = "email" | "phone";
type PhoneStep = "enter" | "verify";

const Auth = () => {
  const navigate = useNavigate();
  const { signIn, signUp, user, role: userRole, loading: authLoading } = useAuth();
  const { toast } = useToast();

  const [isLogin, setIsLogin] = useState(true);
  const [selectedRole, setSelectedRole] = useState<UserRole>("client");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Phone login state
  const [loginMethod, setLoginMethod] = useState<LoginMethod>("email");
  const [phone, setPhone] = useState("");
  const [phoneStep, setPhoneStep] = useState<PhoneStep>("enter");
  const [otpCode, setOtpCode] = useState("");
  const [maskedPhone, setMaskedPhone] = useState("");
  const [resendTimer, setResendTimer] = useState(0);

  // Redirect when authenticated
  useEffect(() => {
    if (authLoading) return;
    if (!user || !userRole) return;
    const routes: Record<string, string> = { admin: "/admin", guard: "/guard", client: "/client" };
    const target = routes[userRole];
    if (target) navigate(target, { replace: true });
  }, [authLoading, user, userRole, navigate]);

  // Resend timer countdown
  useEffect(() => {
    if (resendTimer <= 0) return;
    const interval = setInterval(() => setResendTimer((t) => t - 1), 1000);
    return () => clearInterval(interval);
  }, [resendTimer]);

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (isLogin) {
        const { error } = await signIn(email, password);
        if (error) {
          toast({ title: "Sign in failed", description: error.message, variant: "destructive" });
        } else {
          toast({ title: "Welcome back!", description: "Successfully signed in." });
        }
      } else {
        if (!fullName.trim()) {
          toast({ title: "Name required", description: "Please enter your full name.", variant: "destructive" });
          setLoading(false);
          return;
        }
        const { error } = await signUp(email, password, fullName, selectedRole);
        if (error) {
          toast({ title: "Sign up failed", description: error.message, variant: "destructive" });
        } else {
          toast({ title: "Account created!", description: `Welcome to GetAGuards as a ${selectedRole}.` });
          navigate(`/${selectedRole}`, { replace: true });
        }
      }
    } catch {
      toast({ title: "Error", description: "An unexpected error occurred.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleSendOTP = async () => {
    if (!phone.trim()) {
      toast({ title: "Phone required", description: "Please enter your phone number.", variant: "destructive" });
      return;
    }
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("send-phone-otp", {
        body: { phone: phone.trim() },
      });
      if (error) throw error;
      if (data?.error) {
        toast({ title: "OTP failed", description: data.error, variant: "destructive" });
        return;
      }
      setMaskedPhone(data.phone || phone);
      setPhoneStep("verify");
      setResendTimer(60);
      toast({ title: "OTP Sent!", description: `A 6-digit code has been sent to ${data.phone || phone}` });
    } catch (err: any) {
      toast({ title: "Error", description: err?.message || "Failed to send OTP", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOTP = async () => {
    if (otpCode.length !== 6) {
      toast({ title: "Invalid code", description: "Please enter the full 6-digit code.", variant: "destructive" });
      return;
    }
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("verify-phone-otp", {
        body: { phone: phone.trim(), otp_code: otpCode },
      });
      if (error) throw error;
      if (data?.error) {
        toast({ title: "Verification failed", description: data.error, variant: "destructive" });
        setLoading(false);
        return;
      }

      // Use the token to complete sign-in via magic link verification
      const { error: verifyError } = await supabase.auth.verifyOtp({
        token_hash: data.token_hash,
        type: "magiclink",
      });

      if (verifyError) {
        toast({ title: "Sign in failed", description: verifyError.message, variant: "destructive" });
      } else {
        toast({ title: "Welcome back!", description: "Successfully signed in via phone." });
      }
    } catch (err: any) {
      toast({ title: "Error", description: err?.message || "Failed to verify OTP", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const resetPhoneLogin = () => {
    setPhoneStep("enter");
    setOtpCode("");
    setMaskedPhone("");
    setResendTimer(0);
  };

  const roles = [
    { id: "client" as UserRole, label: "Client", icon: User, description: "Book security guards" },
    { id: "guard" as UserRole, label: "Guard", icon: Shield, description: "Provide security services" },
  ];

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background Effects */}
      <div className="absolute inset-0">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/10 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-accent/10 rounded-full blur-3xl" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-card-elevated w-full max-w-md p-8 relative z-10"
      >
        {/* Logo */}
        <Link to="/" className="flex items-center justify-center gap-3 mb-8">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary to-blue-600 flex items-center justify-center shadow-lg shadow-primary/25">
            <Shield className="w-6 h-6 text-primary-foreground" />
          </div>
          <span className="text-2xl font-bold text-foreground">
            Get<span className="text-primary">A</span>Guards
          </span>
        </Link>

        {/* Sign In / Sign Up Toggle */}
        <div className="flex bg-secondary rounded-lg p-1 mb-6">
          <button
            onClick={() => { setIsLogin(true); resetPhoneLogin(); }}
            className={cn(
              "flex-1 py-2 px-4 rounded-md text-sm font-medium transition-all",
              isLogin ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"
            )}
          >
            Sign In
          </button>
          <button
            onClick={() => { setIsLogin(false); setLoginMethod("email"); resetPhoneLogin(); }}
            className={cn(
              "flex-1 py-2 px-4 rounded-md text-sm font-medium transition-all",
              !isLogin ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"
            )}
          >
            Sign Up
          </button>
        </div>

        {/* Login Method Toggle (Sign In only) */}
        {isLogin && (
          <div className="flex bg-secondary/50 rounded-lg p-1 mb-6">
            <button
              onClick={() => { setLoginMethod("email"); resetPhoneLogin(); }}
              className={cn(
                "flex-1 py-2 px-3 rounded-md text-xs font-medium transition-all flex items-center justify-center gap-1.5",
                loginMethod === "email" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"
              )}
            >
              <Mail className="w-3.5 h-3.5" />
              Email
            </button>
            <button
              onClick={() => { setLoginMethod("phone"); }}
              className={cn(
                "flex-1 py-2 px-3 rounded-md text-xs font-medium transition-all flex items-center justify-center gap-1.5",
                loginMethod === "phone" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"
              )}
            >
              <Phone className="w-3.5 h-3.5" />
              Phone OTP
            </button>
          </div>
        )}

        {/* Role Selector - Only show for signup */}
        {!isLogin && (
          <div className="mb-6">
            <Label className="text-sm text-muted-foreground mb-3 block">I want to register as</Label>
            <div className="grid grid-cols-2 gap-3">
              {roles.map((role) => (
                <button
                  key={role.id}
                  onClick={() => setSelectedRole(role.id)}
                  className={cn(
                    "p-4 rounded-lg border text-center transition-all",
                    selectedRole === role.id
                      ? "bg-primary/10 border-primary text-primary"
                      : "bg-secondary border-border text-muted-foreground hover:border-primary/30"
                  )}
                >
                  <role.icon className="w-6 h-6 mx-auto mb-2" />
                  <span className="text-sm font-medium block">{role.label}</span>
                  <span className="text-xs text-muted-foreground">{role.description}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ======= EMAIL FORM (Sign In + Sign Up) ======= */}
        {(loginMethod === "email" || !isLogin) && (
          <form onSubmit={handleEmailSubmit} className="space-y-4">
            {!isLogin && (
              <div>
                <Label htmlFor="fullName">Full Name</Label>
                <div className="relative mt-1">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="fullName"
                    type="text"
                    placeholder="John Doe"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="pl-10"
                    required={!isLogin}
                  />
                </div>
              </div>
            )}

            <div>
              <Label htmlFor="email">Email</Label>
              <div className="relative mt-1">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-10"
                  required
                />
              </div>
            </div>

            <div>
              <Label htmlFor="password">Password</Label>
              <div className="relative mt-1">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-10 pr-10"
                  required
                  minLength={6}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {isLogin && (
              <div className="text-right">
                <a href="#" className="text-sm text-primary hover:underline">
                  Forgot password?
                </a>
              </div>
            )}

            <Button type="submit" variant="hero" className="w-full" size="lg" disabled={loading}>
              {loading ? "Please wait..." : isLogin ? "Sign In" : "Create Account"}
              {!loading && <ArrowRight className="w-4 h-4" />}
            </Button>
          </form>
        )}

        {/* ======= PHONE OTP FORM (Sign In only) ======= */}
        {isLogin && loginMethod === "phone" && (
          <div className="space-y-4">
            {phoneStep === "enter" && (
              <>
                <div>
                  <Label htmlFor="phone">Phone Number</Label>
                  <div className="relative mt-1">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      id="phone"
                      type="tel"
                      placeholder="+1 (XXX) XXX-XXXX"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                  <p className="text-xs text-muted-foreground mt-1.5">
                    Enter the phone number linked to your account
                  </p>
                </div>
                <Button
                  variant="hero"
                  className="w-full"
                  size="lg"
                  disabled={loading || !phone.trim()}
                  onClick={handleSendOTP}
                >
                  {loading ? "Sending..." : "Send OTP"}
                  {!loading && <ArrowRight className="w-4 h-4" />}
                </Button>
              </>
            )}

            {phoneStep === "verify" && (
              <>
                <button
                  onClick={resetPhoneLogin}
                  className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Change number
                </button>

                <div className="text-center">
                  <p className="text-sm text-muted-foreground mb-1">
                    Enter the 6-digit code sent to
                  </p>
                  <p className="font-medium text-foreground">{maskedPhone}</p>
                </div>

                <div className="flex justify-center">
                  <InputOTP maxLength={6} value={otpCode} onChange={setOtpCode}>
                    <InputOTPGroup>
                      <InputOTPSlot index={0} />
                      <InputOTPSlot index={1} />
                      <InputOTPSlot index={2} />
                      <InputOTPSlot index={3} />
                      <InputOTPSlot index={4} />
                      <InputOTPSlot index={5} />
                    </InputOTPGroup>
                  </InputOTP>
                </div>

                <Button
                  variant="hero"
                  className="w-full"
                  size="lg"
                  disabled={loading || otpCode.length !== 6}
                  onClick={handleVerifyOTP}
                >
                  {loading ? "Verifying..." : "Verify & Sign In"}
                  {!loading && <ArrowRight className="w-4 h-4" />}
                </Button>

                <div className="text-center">
                  {resendTimer > 0 ? (
                    <p className="text-xs text-muted-foreground">
                      Resend in {resendTimer}s
                    </p>
                  ) : (
                    <button
                      onClick={handleSendOTP}
                      disabled={loading}
                      className="text-xs text-primary hover:underline"
                    >
                      Resend code
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        )}

        {/* Footer */}
        <p className="text-center text-sm text-muted-foreground mt-6">
          {isLogin ? "Don't have an account? " : "Already have an account? "}
          <button
            onClick={() => { setIsLogin(!isLogin); setLoginMethod("email"); resetPhoneLogin(); }}
            className="text-primary hover:underline font-medium"
          >
            {isLogin ? "Sign up" : "Sign in"}
          </button>
        </p>

        <p className="text-center text-xs text-muted-foreground mt-4">
          Admin? Use the separate admin portal.
        </p>
      </motion.div>
    </div>
  );
};

export default Auth;
