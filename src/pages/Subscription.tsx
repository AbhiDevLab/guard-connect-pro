import { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Crown, Loader2, Sparkles, Star, Zap } from 'lucide-react';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useSubscription, SUBSCRIPTION_TIERS, SubscriptionTier } from '@/hooks/useSubscription';
import { toast } from 'sonner';
import { format } from 'date-fns';

const tierIcons: Record<string, typeof Crown> = {
  basic: Star,
  professional: Zap,
  enterprise: Crown
};

export default function Subscription() {
  const { 
    subscribed, 
    tier, 
    subscriptionEnd, 
    loading, 
    startCheckout, 
    openCustomerPortal,
    checkSubscription 
  } = useSubscription();
  const [processingTier, setProcessingTier] = useState<string | null>(null);

  const handleSubscribe = async (tierKey: SubscriptionTier) => {
    if (!tierKey) return;
    
    try {
      setProcessingTier(tierKey);
      await startCheckout(SUBSCRIPTION_TIERS[tierKey].price_id);
    } catch (error) {
      console.error('Checkout error:', error);
      toast.error('Failed to start checkout. Please try again.');
    } finally {
      setProcessingTier(null);
    }
  };

  const handleManageSubscription = async () => {
    try {
      setProcessingTier('manage');
      await openCustomerPortal();
    } catch (error) {
      console.error('Portal error:', error);
      toast.error('Failed to open subscription portal. Please try again.');
    } finally {
      setProcessingTier(null);
    }
  };

  if (loading) {
    return (
      <DashboardLayout role="client">
        <div className="flex items-center justify-center min-h-[60vh]">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout role="client">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-8"
      >
        <div className="text-center space-y-4">
          <h1 className="text-3xl font-bold">Subscription Plans</h1>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Choose a plan that fits your security needs. All plans include priority booking and exclusive discounts.
          </p>
          
          {subscribed && tier && (
            <div className="flex items-center justify-center gap-2">
              <Badge variant="secondary" className="text-sm py-1 px-3">
                <Sparkles className="h-4 w-4 mr-1" />
                Current Plan: {SUBSCRIPTION_TIERS[tier].name}
              </Badge>
              {subscriptionEnd && (
                <Badge variant="outline" className="text-sm py-1 px-3">
                  Renews: {format(new Date(subscriptionEnd), 'MMM d, yyyy')}
                </Badge>
              )}
            </div>
          )}
        </div>

        <div className="flex justify-center mb-4">
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => checkSubscription()}
          >
            Refresh Status
          </Button>
        </div>

        <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto">
          {(Object.entries(SUBSCRIPTION_TIERS) as [SubscriptionTier, typeof SUBSCRIPTION_TIERS.basic][]).map(([key, plan], index) => {
            if (!key) return null;
            const Icon = tierIcons[key];
            const isCurrentPlan = tier === key;
            const isPopular = key === 'professional';
            
            return (
              <motion.div
                key={key}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
              >
                <Card className={`relative h-full flex flex-col ${
                  isCurrentPlan 
                    ? 'border-primary ring-2 ring-primary/20' 
                    : isPopular 
                      ? 'border-accent' 
                      : ''
                }`}>
                  {isCurrentPlan && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                      <Badge className="bg-primary">Your Plan</Badge>
                    </div>
                  )}
                  {isPopular && !isCurrentPlan && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                      <Badge variant="secondary">Most Popular</Badge>
                    </div>
                  )}
                  
                  <CardHeader className="text-center pb-4">
                    <div className={`mx-auto mb-4 p-3 rounded-full ${
                      isCurrentPlan 
                        ? 'bg-primary/10 text-primary' 
                        : 'bg-muted'
                    }`}>
                      <Icon className="h-6 w-6" />
                    </div>
                    <CardTitle className="text-xl">{plan.name}</CardTitle>
                    <CardDescription>
                      <span className="text-3xl font-bold text-foreground">${plan.price}</span>
                      <span className="text-muted-foreground">/month</span>
                    </CardDescription>
                  </CardHeader>
                  
                  <CardContent className="flex-1">
                    <div className="mb-4 p-3 bg-accent/10 rounded-lg text-center">
                      <span className="font-semibold text-accent-foreground">
                        {plan.discount}% off all bookings
                      </span>
                    </div>
                    <ul className="space-y-3">
                      {plan.features.map((feature, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <Check className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                          <span className="text-sm">{feature}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                  
                  <CardFooter>
                    {isCurrentPlan ? (
                      <Button 
                        variant="outline" 
                        className="w-full"
                        onClick={handleManageSubscription}
                        disabled={processingTier === 'manage'}
                      >
                        {processingTier === 'manage' ? (
                          <Loader2 className="h-4 w-4 animate-spin mr-2" />
                        ) : null}
                        Manage Subscription
                      </Button>
                    ) : (
                      <Button 
                        className="w-full"
                        variant={isPopular ? 'default' : 'outline'}
                        onClick={() => handleSubscribe(key)}
                        disabled={processingTier === key}
                      >
                        {processingTier === key ? (
                          <Loader2 className="h-4 w-4 animate-spin mr-2" />
                        ) : null}
                        {subscribed ? 'Switch Plan' : 'Subscribe'}
                      </Button>
                    )}
                  </CardFooter>
                </Card>
              </motion.div>
            );
          })}
        </div>

        <div className="text-center text-sm text-muted-foreground max-w-2xl mx-auto">
          <p>
            All plans are billed monthly. You can cancel or change your plan at any time.
            Discounts are automatically applied to all future bookings.
          </p>
        </div>
      </motion.div>
    </DashboardLayout>
  );
}
