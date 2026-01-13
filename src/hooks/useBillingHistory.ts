import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

interface Payment {
  id: string;
  amount: number;
  currency: string;
  status: string;
  description: string;
  created: string;
  receipt_url: string | null;
}

interface Invoice {
  id: string;
  number: string | null;
  amount: number;
  currency: string;
  status: string;
  description: string;
  created: string;
  paid_at: string | null;
  invoice_pdf: string | null;
  hosted_invoice_url: string | null;
}

interface Subscription {
  id: string;
  status: string;
  plan_name: string;
  amount: number;
  currency: string;
  interval: string;
  current_period_start: string;
  current_period_end: string;
  canceled_at: string | null;
  created: string;
}

interface BillingHistoryState {
  payments: Payment[];
  invoices: Invoice[];
  subscriptions: Subscription[];
  loading: boolean;
  error: string | null;
}

export function useBillingHistory() {
  const { user, session } = useAuth();
  const [state, setState] = useState<BillingHistoryState>({
    payments: [],
    invoices: [],
    subscriptions: [],
    loading: true,
    error: null,
  });

  const fetchBillingHistory = useCallback(async () => {
    if (!user || !session) {
      setState(prev => ({ ...prev, loading: false }));
      return;
    }

    try {
      setState(prev => ({ ...prev, loading: true, error: null }));

      const { data, error } = await supabase.functions.invoke('billing-history', {
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      if (error) throw error;

      setState({
        payments: data.payments || [],
        invoices: data.invoices || [],
        subscriptions: data.subscriptions || [],
        loading: false,
        error: null,
      });
    } catch (error) {
      console.error('Error fetching billing history:', error);
      setState(prev => ({
        ...prev,
        loading: false,
        error: error instanceof Error ? error.message : 'Failed to fetch billing history',
      }));
    }
  }, [user, session]);

  useEffect(() => {
    fetchBillingHistory();
  }, [fetchBillingHistory]);

  return {
    ...state,
    refresh: fetchBillingHistory,
  };
}
