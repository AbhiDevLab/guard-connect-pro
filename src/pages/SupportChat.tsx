import { useState, useRef, useEffect } from "react";
import { motion } from "framer-motion";
import { Send, MessageSquare, Loader2, Phone, Mail } from "lucide-react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useChat } from "@/hooks/useChat";
import { cn } from "@/lib/utils";
import { format } from "date-fns";

const SupportChat = () => {
  const { messages, loading, sending, sendMessage } = useChat();
  const [input, setInput] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const SUGGESTIONS = [
    "How do I toggle off the 911 auto-call?",
    "How does the Panic/SOS button work?",
    "How do I add emergency contacts?",
    "How do I set up the smart siren?",
    "How do I book a guard?",
    "How are payments handled?",
    "How does live GPS tracking work?",
    "How do I reset my password?",
  ];

  const handleSend = async (text?: string) => {
    const value = (text ?? input).trim();
    if (!value) return;
    await sendMessage(value);
    setInput("");
  };

  const handleSuggestion = (q: string) => {
    handleSend(q);
  };

  const handleOther = () => {
    setInput("");
    // Focus the input field
    const el = document.querySelector<HTMLInputElement>('input[placeholder="Type your message..."]');
    el?.focus();
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };


  return (
    <DashboardLayout role="client">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="h-[calc(100vh-8rem)] flex flex-col"
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold text-foreground">24/7 Support</h1>
            <p className="text-muted-foreground mt-1">We're here to help anytime</p>
          </div>
          <div className="flex gap-2">
            <Button variant="glass" size="sm" asChild>
              <a href="tel:+16476793595">
                <Phone className="w-4 h-4 mr-2" />
                Call
              </a>
            </Button>
            <Button variant="glass" size="sm" asChild>
              <a href="mailto:randeep@getaguards.org">
                <Mail className="w-4 h-4 mr-2" />
                Email
              </a>
            </Button>
          </div>
        </div>

        {/* Chat Container */}
        <div className="flex-1 glass-card flex flex-col overflow-hidden">
          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            {loading ? (
              <div className="flex items-center justify-center h-full">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
              </div>
            ) : messages.length > 0 ? (
              <>
                {messages.map((message) => (
                  <motion.div
                    key={message.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={cn(
                      "flex",
                      message.is_from_support ? "justify-start" : "justify-end"
                    )}
                  >
                    <div className={cn(
                      "max-w-[80%] rounded-2xl px-4 py-3",
                      message.is_from_support 
                        ? "bg-secondary text-foreground rounded-tl-none" 
                        : "bg-primary text-primary-foreground rounded-tr-none"
                    )}>
                      <p className="text-sm">{message.content}</p>
                      <p className={cn(
                        "text-xs mt-1",
                        message.is_from_support ? "text-muted-foreground" : "text-primary-foreground/70"
                      )}>
                        {format(new Date(message.created_at), 'h:mm a')}
                      </p>
                    </div>
                  </motion.div>
                ))}
                <div ref={messagesEndRef} />
              </>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-center px-2">
                <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                  <MessageSquare className="w-8 h-8 text-primary" />
                </div>
                <h3 className="text-lg font-semibold text-foreground mb-2">How can we help?</h3>
                <p className="text-muted-foreground max-w-sm mb-5 text-sm">
                  Pick a common question below, or type your own — we're here 24/7.
                </p>
                <div className="flex flex-wrap gap-2 justify-center max-w-md">
                  {SUGGESTIONS.map((q) => (
                    <button
                      key={q}
                      onClick={() => handleSuggestion(q)}
                      disabled={sending}
                      className="text-xs px-3 py-2 rounded-full border border-border bg-secondary/50 hover:bg-secondary hover:border-primary/50 text-foreground transition-colors disabled:opacity-50"
                    >
                      {q}
                    </button>
                  ))}
                  <button
                    onClick={handleOther}
                    disabled={sending}
                    className="text-xs px-3 py-2 rounded-full border border-primary/50 bg-primary/10 hover:bg-primary/20 text-primary transition-colors disabled:opacity-50"
                  >
                    ✍️ Ask something else
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Quick suggestions strip (shown when messages exist) */}
          {messages.length > 0 && (
            <div className="px-4 pt-3 border-t border-border">
              <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none">
                {SUGGESTIONS.map((q) => (
                  <button
                    key={q}
                    onClick={() => handleSuggestion(q)}
                    disabled={sending}
                    className="text-xs px-3 py-1.5 rounded-full border border-border bg-secondary/50 hover:bg-secondary text-foreground whitespace-nowrap transition-colors disabled:opacity-50"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}


          {/* Input Area */}
          <div className="p-4 border-t border-border">
            <div className="flex gap-3">
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Type your message..."
                disabled={sending}
                className="flex-1"
              />
              <Button 
                variant="hero" 
                onClick={() => handleSend()}
                disabled={sending || !input.trim()}
              >
                {sending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground mt-2 text-center">
              For emergencies, please call +1 (647) 679-3595 immediately
            </p>
          </div>
        </div>
      </motion.div>
    </DashboardLayout>
  );
};

export default SupportChat;