import { MessageSquare, Loader2, Clock } from "lucide-react";
import { cn } from "@/lib/utils";
import { BookingConversation } from "@/hooks/useBookingMessages";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { format, isToday, isYesterday } from "date-fns";

interface ConversationListProps {
  conversations: BookingConversation[];
  loading: boolean;
  selectedBookingId?: string;
  onSelect: (bookingId: string) => void;
  role: "client" | "guard";
}

export function ConversationList({
  conversations,
  loading,
  selectedBookingId,
  onSelect,
  role,
}: ConversationListProps) {
  const formatTime = (dateString?: string) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    if (isToday(date)) return format(date, "h:mm a");
    if (isYesterday(date)) return "Yesterday";
    return format(date, "MMM d");
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-48">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  if (conversations.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-48 text-center p-4">
        <MessageSquare className="w-10 h-10 text-muted-foreground opacity-50 mb-3" />
        <p className="text-sm text-muted-foreground">
          {role === "client"
            ? "No booked guards to message yet"
            : "No client conversations yet"}
        </p>
      </div>
    );
  }

  return (
    <div className="divide-y divide-border">
      {conversations.map((convo) => (
        <button
          key={convo.booking_id}
          onClick={() => onSelect(convo.booking_id)}
          className={cn(
            "w-full flex items-start gap-3 p-3 hover:bg-muted/50 transition-colors text-left",
            selectedBookingId === convo.booking_id && "bg-muted"
          )}
        >
          <Avatar className="w-10 h-10 flex-shrink-0">
            <AvatarFallback className="bg-primary/10 text-primary text-sm">
              {convo.guard_name.charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <span className="font-medium text-sm text-foreground truncate">
                {convo.guard_name}
              </span>
              {convo.last_message_at && (
                <span className="text-xs text-muted-foreground flex-shrink-0">
                  {formatTime(convo.last_message_at)}
                </span>
              )}
            </div>
            <div className="flex items-center gap-1 mt-0.5">
              <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                {convo.service_type}
              </Badge>
              <span className="text-xs text-muted-foreground">
                {format(new Date(convo.scheduled_date), "MMM d")}
              </span>
            </div>
            {convo.last_message && (
              <p className="text-xs text-muted-foreground truncate mt-1">
                {convo.last_message}
              </p>
            )}
          </div>
          {convo.unread_count > 0 && (
            <span className="flex-shrink-0 w-5 h-5 rounded-full bg-primary text-primary-foreground text-xs flex items-center justify-center">
              {convo.unread_count}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}
