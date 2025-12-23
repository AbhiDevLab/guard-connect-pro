import { motion } from "framer-motion";
import { Bell, Check, CheckCheck, Loader2, Settings } from "lucide-react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Button } from "@/components/ui/button";
import { useAlerts, Alert } from "@/hooks/useAlerts";
import { AlertCard } from "@/components/dashboard/AlertCard";
import { formatDistanceToNow } from "date-fns";
import { NotificationSettings } from "@/components/notifications/NotificationSettings";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const AlertsPage = () => {
  const { alerts, loading, unreadCount, markAsRead, markAllAsRead } = useAlerts();

  const formatAlert = (alert: Alert) => ({
    id: alert.id,
    type: alert.type,
    title: alert.title,
    message: alert.message,
    time: formatDistanceToNow(new Date(alert.created_at), { addSuffix: true }),
    read: alert.is_read
  });

  return (
    <DashboardLayout role="client">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-6"
      >
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-foreground">Notifications</h1>
          <p className="text-muted-foreground mt-1">
            Manage your alerts and notification preferences
          </p>
        </div>

        <Tabs defaultValue="alerts" className="space-y-6">
          <TabsList>
            <TabsTrigger value="alerts">
              Alerts {unreadCount > 0 && `(${unreadCount})`}
            </TabsTrigger>
            <TabsTrigger value="settings">Settings</TabsTrigger>
          </TabsList>

          <TabsContent value="alerts">
            <div className="flex items-center justify-end mb-4">
              {unreadCount > 0 && (
                <Button variant="outline" onClick={markAllAsRead}>
                  <CheckCheck className="w-4 h-4 mr-2" />
                  Mark all as read
                </Button>
              )}
            </div>

            {/* Alerts List */}
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
              </div>
            ) : alerts.length > 0 ? (
              <div className="space-y-3">
                {alerts.map(alert => (
                  <div 
                    key={alert.id} 
                    onClick={() => !alert.is_read && markAsRead(alert.id)}
                    className="cursor-pointer"
                  >
                    <AlertCard alert={formatAlert(alert)} />
                  </div>
                ))}
              </div>
            ) : (
              <div className="glass-card p-12 text-center">
                <Bell className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-lg font-medium text-foreground mb-2">No notifications yet</p>
                <p className="text-muted-foreground">We'll notify you when something important happens</p>
              </div>
            )}
          </TabsContent>

          <TabsContent value="settings">
            <NotificationSettings />
          </TabsContent>
        </Tabs>
      </motion.div>
    </DashboardLayout>
  );
};

export default AlertsPage;