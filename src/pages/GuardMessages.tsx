import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { MessageSquare, Loader2, ArrowLeft, Headphones, Phone } from "lucide-react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { useBookingConversations } from "@/hooks/useBookingMessages";
import { ConversationList } from "@/components/messaging/ConversationList";
import { ChatWindow } from "@/components/messaging/ChatWindow";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useChat } from "@/hooks/useChat";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Send } from "lucide-react";
import { cn } from "@/lib/utils";
import { format, isToday, isYesterday } from "date-fns";

const GuardMessages = () => {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { conversations, loading: convosLoading } = useBookingConversations("guard");
  const { messages: supportMessages, loading: supportLoading, sending: supportSending, sendMessage: sendSupportMessage } = useChat();
  const [selectedBookingId, setSelectedBookingId] = useState<string | null>(null);
  const [supportInput, setSupportInput] = useState("");
  const [activeTab, setActiveTab] = useState("clients");

  useEffect(() => {
    if (!authLoading && !user) navigate("/auth");
  }, [user, authLoading, navigate]);

  const selectedConvo = conversations.find(c => c.booking_id === selectedBookingId);

  const handleSupportSend = async () => {
    if (!supportInput.trim()) return;
    await sendSupportMessage(supportInput);
    setSupportInput("");
  };

  const formatMessageDate = (dateString: string) => {
    const date = new Date(dateString);
    if (isToday(date)) return format(date, "h:mm a");
    if (isYesterday(date)) return `Yesterday ${format(date, "h:mm a")}`;
    return format(date, "MMM d, h:mm a");
  };

  if (authLoading) {
    return (
      <DashboardLayout role="guard">
        <div className="flex items-center justify-center h-96">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout role="guard">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="h-[calc(100vh-8rem)] flex flex-col"
      >
        <div className="flex items-center gap-4 mb-6">
          {selectedBookingId && (
            <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setSelectedBookingId(null)}>
              <ArrowLeft className="w-5 h-5" />
            </Button>
          )}
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Messages</h1>
            <p className="text-muted-foreground mt-1">Client chats & support</p>
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={(v) => { setActiveTab(v); setSelectedBookingId(null); }} className="flex-1 flex flex-col overflow-hidden">
          <TabsList className="mb-4">
            <TabsTrigger value="clients">Client Chats</TabsTrigger>
            <TabsTrigger value="support">Support</TabsTrigger>
          </TabsList>

          <TabsContent value="clients" className="flex-1 glass-card overflow-hidden flex m-0">
            {/* Conversation List */}
            <div className={`w-full lg:w-80 border-r border-border overflow-y-auto ${selectedBookingId ? "hidden lg:block" : "block"}`}>
              <div className="p-3 border-b border-border">
                <h2 className="font-semibold text-sm text-foreground flex items-center gap-2">
                  <MessageSquare className="w-4 h-4" />
                  Client Conversations
                </h2>
              </div>
              <ConversationList
                conversations={conversations}
                loading={convosLoading}
                selectedBookingId={selectedBookingId || undefined}
                onSelect={setSelectedBookingId}
                role="guard"
              />
            </div>

            {/* Chat Window */}
            <div className={`flex-1 ${selectedBookingId ? "block" : "hidden lg:block"}`}>
              {selectedBookingId && selectedConvo ? (
                <ChatWindow bookingId={selectedBookingId} otherPartyName={selectedConvo.guard_name} />
              ) : (
                <div className="flex flex-col items-center justify-center h-full text-center p-4">
                  <MessageSquare className="w-16 h-16 text-muted-foreground opacity-30 mb-4" />
                  <p className="text-muted-foreground">Select a client conversation</p>
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="support" className="flex-1 glass-card overflow-hidden flex flex-col m-0">
            {/* Support Chat Header */}
            <div className="p-4 border-b border-border flex items-center gap-3">
              <Avatar>
                <AvatarFallback className="bg-primary/10 text-primary">
                  <Headphones className="w-5 h-5" />
                </AvatarFallback>
              </Avatar>
              <div>
                <p className="font-medium text-foreground">Support Team</p>
                <p className="text-xs text-success">Online</p>
              </div>
              <Button variant="outline" size="sm" className="ml-auto">
                <Phone className="w-4 h-4 mr-2" />
                Call
              </Button>
            </div>

            {/* Support Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {supportLoading ? (
                <div className="flex items-center justify-center h-full">
                  <Loader2 className="w-6 h-6 animate-spin text-primary" />
                </div>
              ) : supportMessages.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center">
                  <Headphones className="w-12 h-12 text-muted-foreground opacity-50 mb-4" />
                  <p className="text-muted-foreground">No support messages yet</p>
                </div>
              ) : (
                supportMessages.map((msg) => (
                  <motion.div
                    key={msg.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={cn("flex gap-3", msg.is_from_support ? "flex-row" : "flex-row-reverse")}
                  >
                    <Avatar className="w-8 h-8 flex-shrink-0">
                      <AvatarFallback className={cn("text-xs", msg.is_from_support ? "bg-primary/10 text-primary" : "bg-accent/10 text-accent")}>
                        {msg.is_from_support ? "S" : "Y"}
                      </AvatarFallback>
                    </Avatar>
                    <div className={cn("max-w-[80%] rounded-2xl px-4 py-2", msg.is_from_support ? "bg-muted rounded-tl-none" : "bg-primary text-primary-foreground rounded-tr-none")}>
                      <p className="text-sm">{msg.content}</p>
                      <p className={cn("text-xs mt-1", msg.is_from_support ? "text-muted-foreground" : "text-primary-foreground/70")}>
                        {formatMessageDate(msg.created_at)}
                      </p>
                    </div>
                  </motion.div>
                ))
              )}
            </div>

            {/* Support Input */}
            <div className="p-4 border-t border-border">
              <div className="flex gap-3">
                <Input
                  placeholder="Message support..."
                  value={supportInput}
                  onChange={(e) => setSupportInput(e.target.value)}
                  onKeyPress={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSupportSend(); } }}
                  disabled={supportSending}
                  className="flex-1"
                />
                <Button onClick={handleSupportSend} disabled={supportSending || !supportInput.trim()}>
                  {supportSending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                </Button>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </motion.div>
    </DashboardLayout>
  );
};

export default GuardMessages;
