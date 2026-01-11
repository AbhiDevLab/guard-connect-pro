import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

// Subscription tier configuration
export const SUBSCRIPTION_TIERS = {
  basic: {
    name: 'Basic',
    price_id: 'price_1SoPkw31UdOmlBnfEqW8hDAy',
    product_id: 'prod_TlxgjKCKIhRJQR',
    price: 99,
    discount: 5,
    features: [
      'Priority booking',
      '5% discount on all bookings',
      'Email support',
      'Basic analytics'
    ]
  },
  professional: {
    name: 'Professional',
    price_id: 'price_1SoPl431UdOmlBnfwPK9LHT0',
    product_id: 'prod_TlxgkZljXofkdp',
    price: 199,
    discount: 10,
    features: [
      'Priority booking',
      '10% discount on all bookings',
      'Dedicated support',
      'Advanced analytics',
      'Custom reports'
    ]
  },
  enterprise: {
    name: 'Enterprise',
    price_id: 'price_1SoPlG31UdOmlBnfVp4ss9J2',
    product_id: 'prod_Tlxg9m0TKJDqxA',
    price: 499,
    discount: 15,
    features: [
      'Priority booking',
      '15% discount on all bookings',
      'Dedicated account manager',
      'Custom solutions',
      'API access',
      '24/7 priority support'
    ]
  }
} as const;

export type SubscriptionTier = keyof typeof SUBSCRIPTION_TIERS | null;

interface SubscriptionState {
  subscribed: boolean;
  tier: SubscriptionTier;
  subscriptionEnd: string | null;
  loading: boolean;
  error: string | null;
}

export function useSubscription() {
  const { user, session } = useAuth();
  const [state, setState] = useState<SubscriptionState>({
    subscribed: false,
    tier: null,
    subscriptionEnd: null,
    loading: true,
    error: null
  });

  const checkSubscription = useCallback(async () => {
    if (!user || !session) {
      setState(prev => ({ ...prev, loading: false, subscribed: false, tier: null }));
      return;
    }

    try {
      setState(prev => ({ ...prev, loading: true, error: null }));
      
      const { data, error } = await supabase.functions.invoke('check-subscription', {
        headers: {
          Authorization: `Bearer ${session.access_token}`
        }
      });

      if (error) throw error;

      // Determine tier from product_id
      let tier: SubscriptionTier = null;
      if (data.subscribed && data.product_id) {
        const foundTier = Object.entries(SUBSCRIPTION_TIERS).find(
          ([_, config]) => config.product_id === data.product_id
        );
        tier = foundTier ? (foundTier[0] as SubscriptionTier) : null;
      }

      setState({
        subscribed: data.subscribed,
        tier,
        subscriptionEnd: data.subscription_end,
        loading: false,
        error: null
      });
    } catch (error) {
      console.error('Error checking subscription:', error);
      setState(prev => ({
        ...prev,
        loading: false,
        error: error instanceof Error ? error.message : 'Failed to check subscription'
      }));
    }
  }, [user, session]);

  // Check subscription on mount and when user changes
  useEffect(() => {
    checkSubscription();
  }, [checkSubscription]);

  // Auto-refresh subscription status every minute
  useEffect(() => {
    if (!user) return;
    
    const interval = setInterval(checkSubscription, 60000);
    return () => clearInterval(interval);
  }, [user, checkSubscription]);

  const startCheckout = async (priceId: string) => {
    if (!session) {
      throw new Error('You must be logged in to subscribe');
    }

    const { data, error } = await supabase.functions.invoke('create-checkout', {
      body: { priceId },
      headers: {
        Authorization: `Bearer ${session.access_token}`
      }
    });

    if (error) throw error;
    if (data.url) {
      window.open(data.url, '_blank');
    }
  };

  const openCustomerPortal = async () => {
    if (!session) {
      throw new Error('You must be logged in to manage subscription');
    }

    const { data, error } = await supabase.functions.invoke('customer-portal', {
      headers: {
        Authorization: `Bearer ${session.access_token}`
      }
    });

    if (error) throw error;
    if (data.url) {
      window.open(data.url, '_blank');
    }
  };

  const getDiscount = (): number => {
    if (!state.tier) return 0;
    return SUBSCRIPTION_TIERS[state.tier].discount;
  };

  return {
    ...state,
    checkSubscription,
    startCheckout,
    openCustomerPortal,
    getDiscount,
    tierConfig: state.tier ? SUBSCRIPTION_TIERS[state.tier] : null
  };
}
