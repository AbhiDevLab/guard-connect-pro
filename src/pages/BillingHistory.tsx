import { motion } from "framer-motion";
import { 
  Receipt, 
  Download, 
  ExternalLink, 
  Loader2, 
  CreditCard, 
  Calendar,
  CheckCircle,
  XCircle,
  Clock,
  RefreshCw
} from "lucide-react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useBillingHistory } from "@/hooks/useBillingHistory";
import { format, formatDistanceToNow } from "date-fns";
import { cn } from "@/lib/utils";

const statusConfig: Record<string, { icon: React.ElementType; color: string; label: string }> = {
  succeeded: { icon: CheckCircle, color: "text-green-500", label: "Paid" },
  paid: { icon: CheckCircle, color: "text-green-500", label: "Paid" },
  active: { icon: CheckCircle, color: "text-green-500", label: "Active" },
  canceled: { icon: XCircle, color: "text-destructive", label: "Canceled" },
  incomplete: { icon: Clock, color: "text-amber-500", label: "Incomplete" },
  pending: { icon: Clock, color: "text-amber-500", label: "Pending" },
  draft: { icon: Clock, color: "text-muted-foreground", label: "Draft" },
  open: { icon: Clock, color: "text-blue-500", label: "Open" },
  void: { icon: XCircle, color: "text-muted-foreground", label: "Void" },
  uncollectible: { icon: XCircle, color: "text-destructive", label: "Uncollectible" },
};

const BillingHistory = () => {
  const { payments, invoices, subscriptions, loading, error, refresh } = useBillingHistory();

  const getStatusDisplay = (status: string) => {
    const config = statusConfig[status] || { icon: Clock, color: "text-muted-foreground", label: status };
    const Icon = config.icon;
    return (
      <div className={cn("flex items-center gap-1.5", config.color)}>
        <Icon className="w-4 h-4" />
        <span className="text-sm font-medium">{config.label}</span>
      </div>
    );
  };

  if (loading) {
    return (
      <DashboardLayout role="client">
        <div className="flex items-center justify-center h-64">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout role="client">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-6"
      >
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Billing History</h1>
            <p className="text-muted-foreground mt-1">View your payments, invoices, and subscription history</p>
          </div>
          <Button variant="outline" onClick={refresh} disabled={loading}>
            <RefreshCw className={cn("w-4 h-4 mr-2", loading && "animate-spin")} />
            Refresh
          </Button>
        </div>

        {error && (
          <Card className="border-destructive bg-destructive/5">
            <CardContent className="pt-6">
              <p className="text-destructive">{error}</p>
            </CardContent>
          </Card>
        )}

        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                  <CreditCard className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Total Payments</p>
                  <p className="text-2xl font-bold">{payments.length}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-accent/10 flex items-center justify-center">
                  <Receipt className="w-5 h-5 text-accent" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Total Invoices</p>
                  <p className="text-2xl font-bold">{invoices.length}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-green-500/10 flex items-center justify-center">
                  <Calendar className="w-5 h-5 text-green-500" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Subscriptions</p>
                  <p className="text-2xl font-bold">{subscriptions.length}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="invoices" className="space-y-4">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="invoices">Invoices</TabsTrigger>
            <TabsTrigger value="payments">Payments</TabsTrigger>
            <TabsTrigger value="subscriptions">Subscriptions</TabsTrigger>
          </TabsList>

          {/* Invoices Tab */}
          <TabsContent value="invoices" className="space-y-4">
            {invoices.length === 0 ? (
              <Card>
                <CardContent className="pt-6 text-center">
                  <Receipt className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-lg font-medium">No invoices yet</p>
                  <p className="text-sm text-muted-foreground">Your invoices will appear here</p>
                </CardContent>
              </Card>
            ) : (
              invoices.map((invoice) => (
                <motion.div
                  key={invoice.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                >
                  <Card>
                    <CardContent className="pt-6">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-start gap-4">
                          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                            <Receipt className="w-5 h-5 text-primary" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <p className="font-semibold">{invoice.description}</p>
                              {invoice.number && (
                                <Badge variant="outline" className="text-xs">
                                  {invoice.number}
                                </Badge>
                              )}
                            </div>
                            <p className="text-sm text-muted-foreground mt-1">
                              {format(new Date(invoice.created), 'MMM d, yyyy')} • {formatDistanceToNow(new Date(invoice.created), { addSuffix: true })}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-4 sm:gap-6">
                          {getStatusDisplay(invoice.status || 'pending')}
                          <p className="text-xl font-bold">
                            ${invoice.amount.toFixed(2)} <span className="text-sm font-normal text-muted-foreground">{invoice.currency}</span>
                          </p>
                          <div className="flex gap-2">
                            {invoice.invoice_pdf && (
                              <Button variant="ghost" size="icon" asChild>
                                <a href={invoice.invoice_pdf} target="_blank" rel="noopener noreferrer">
                                  <Download className="w-4 h-4" />
                                </a>
                              </Button>
                            )}
                            {invoice.hosted_invoice_url && (
                              <Button variant="ghost" size="icon" asChild>
                                <a href={invoice.hosted_invoice_url} target="_blank" rel="noopener noreferrer">
                                  <ExternalLink className="w-4 h-4" />
                                </a>
                              </Button>
                            )}
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))
            )}
          </TabsContent>

          {/* Payments Tab */}
          <TabsContent value="payments" className="space-y-4">
            {payments.length === 0 ? (
              <Card>
                <CardContent className="pt-6 text-center">
                  <CreditCard className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-lg font-medium">No payments yet</p>
                  <p className="text-sm text-muted-foreground">Your one-time payments will appear here</p>
                </CardContent>
              </Card>
            ) : (
              payments.map((payment) => (
                <motion.div
                  key={payment.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                >
                  <Card>
                    <CardContent className="pt-6">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-start gap-4">
                          <div className="w-10 h-10 rounded-full bg-green-500/10 flex items-center justify-center shrink-0">
                            <CreditCard className="w-5 h-5 text-green-500" />
                          </div>
                          <div>
                            <p className="font-semibold">{payment.description}</p>
                            <p className="text-sm text-muted-foreground mt-1">
                              {format(new Date(payment.created), 'MMM d, yyyy')} • {formatDistanceToNow(new Date(payment.created), { addSuffix: true })}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-4 sm:gap-6">
                          {getStatusDisplay(payment.status)}
                          <p className="text-xl font-bold">
                            ${payment.amount.toFixed(2)} <span className="text-sm font-normal text-muted-foreground">{payment.currency}</span>
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))
            )}
          </TabsContent>

          {/* Subscriptions Tab */}
          <TabsContent value="subscriptions" className="space-y-4">
            {subscriptions.length === 0 ? (
              <Card>
                <CardContent className="pt-6 text-center">
                  <Calendar className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-lg font-medium">No subscriptions yet</p>
                  <p className="text-sm text-muted-foreground">Subscribe to a plan to see your subscription history</p>
                </CardContent>
              </Card>
            ) : (
              subscriptions.map((sub) => (
                <motion.div
                  key={sub.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                >
                  <Card className={cn(
                    "border-l-4",
                    sub.status === 'active' && "border-l-green-500",
                    sub.status === 'canceled' && "border-l-destructive",
                    !['active', 'canceled'].includes(sub.status) && "border-l-muted"
                  )}>
                    <CardContent className="pt-6">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-start gap-4">
                          <div className={cn(
                            "w-10 h-10 rounded-full flex items-center justify-center shrink-0",
                            sub.status === 'active' ? "bg-green-500/10" : "bg-muted"
                          )}>
                            <Calendar className={cn(
                              "w-5 h-5",
                              sub.status === 'active' ? "text-green-500" : "text-muted-foreground"
                            )} />
                          </div>
                          <div>
                            <p className="font-semibold">{sub.plan_name}</p>
                            <p className="text-sm text-muted-foreground mt-1">
                              Started {format(new Date(sub.created), 'MMM d, yyyy')}
                            </p>
                            {sub.status === 'active' && (
                              <p className="text-sm text-muted-foreground">
                                Renews {format(new Date(sub.current_period_end), 'MMM d, yyyy')}
                              </p>
                            )}
                            {sub.canceled_at && (
                              <p className="text-sm text-destructive">
                                Canceled {format(new Date(sub.canceled_at), 'MMM d, yyyy')}
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-4 sm:gap-6">
                          {getStatusDisplay(sub.status)}
                          <div className="text-right">
                            <p className="text-xl font-bold">
                              ${sub.amount.toFixed(2)}
                            </p>
                            <p className="text-sm text-muted-foreground">
                              per {sub.interval}
                            </p>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))
            )}
          </TabsContent>
        </Tabs>
      </motion.div>
    </DashboardLayout>
  );
};

export default BillingHistory;
