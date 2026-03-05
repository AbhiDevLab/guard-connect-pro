import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { MessageSquare, Loader2, ArrowLeft } from "lucide-react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { useBookingConversations } from "@/hooks/useBookingMessages";
import { ConversationList } from "@/components/messaging/ConversationList";
import { ChatWindow } from "@/components/messaging/ChatWindow";
import { Button } from "@/components/ui/button";

const ClientMessages = () => {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { conversations, loading } = useBookingConversations("client");
  const [selectedBookingId, setSelectedBookingId] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && !user) navigate("/auth");
  }, [user, authLoading, navigate]);

  const selectedConvo = conversations.find(
    (c) => c.booking_id === selectedBookingId
  );

  if (authLoading) {
    return (
      <DashboardLayout role="client">
        <div className="flex items-center justify-center h-96">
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
        className="h-[calc(100vh-8rem)] flex flex-col"
      >
        <div className="flex items-center gap-4 mb-6">
          {selectedBookingId && (
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setSelectedBookingId(null)}
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
          )}
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
              Guard Messages
            </h1>
            <p className="text-muted-foreground mt-1">
              Chat with your booked guards
            </p>
          </div>
        </div>

        <div className="flex-1 glass-card overflow-hidden flex">
          {/* Conversation List - hide on mobile when chat is open */}
          <div
            className={`w-full lg:w-80 border-r border-border overflow-y-auto ${
              selectedBookingId ? "hidden lg:block" : "block"
            }`}
          >
            <div className="p-3 border-b border-border">
              <h2 className="font-semibold text-sm text-foreground flex items-center gap-2">
                <MessageSquare className="w-4 h-4" />
                Conversations
              </h2>
            </div>
            <ConversationList
              conversations={conversations}
              loading={loading}
              selectedBookingId={selectedBookingId || undefined}
              onSelect={setSelectedBookingId}
              role="client"
            />
          </div>

          {/* Chat Window */}
          <div
            className={`flex-1 ${
              selectedBookingId ? "block" : "hidden lg:block"
            }`}
          >
            {selectedBookingId && selectedConvo ? (
              <ChatWindow
                bookingId={selectedBookingId}
                otherPartyName={selectedConvo.guard_name}
              />
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-center p-4">
                <MessageSquare className="w-16 h-16 text-muted-foreground opacity-30 mb-4" />
                <p className="text-muted-foreground">
                  Select a conversation to start messaging
                </p>
              </div>
            )}
          </div>
        </div>
      </motion.div>
    </DashboardLayout>
  );
};

export default ClientMessages;
