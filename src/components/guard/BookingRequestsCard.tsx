import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Calendar, Clock, MapPin, User, Check, X, Loader2, ChevronRight, DollarSign } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useGuardBookingRequests, BookingRequest } from '@/hooks/useGuardBookingRequests';
import { cn } from '@/lib/utils';

interface BookingRequestsCardProps {
  guardId: string | null;
}

function RequestCard({ 
  request, 
  onAccept, 
  onDecline, 
  responding 
}: { 
  request: BookingRequest;
  onAccept: (id: string) => void;
  onDecline: (id: string) => void;
  responding: string | null;
}) {
  const isResponding = responding === request.id;

  const serviceTypeLabels: Record<string, string> = {
    event: 'Event Security',
    residential: 'Residential',
    commercial: 'Commercial',
    personal: 'Personal Protection'
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className="p-4 rounded-xl bg-gradient-to-br from-warning/10 to-warning/5 border border-warning/20"
    >
      <div className="flex items-start justify-between gap-4 mb-3">
        <div>
          <Badge variant="outline" className="mb-2 border-warning/50 text-warning">
            {serviceTypeLabels[request.service_type] || request.service_type}
          </Badge>
          <h4 className="font-semibold text-foreground">
            {request.client?.full_name || 'Client'}
          </h4>
        </div>
        <div className="text-right">
          <p className="text-lg font-bold text-primary flex items-center gap-1">
            <DollarSign className="w-4 h-4" />
            {request.total_amount?.toFixed(2) || '0.00'}
          </p>
          <p className="text-xs text-muted-foreground">{request.duration_hours}h</p>
        </div>
      </div>

      <div className="space-y-2 text-sm mb-4">
        <div className="flex items-center gap-2 text-muted-foreground">
          <Calendar className="w-4 h-4" />
          <span>{new Date(request.scheduled_date).toLocaleDateString('en-US', { 
            weekday: 'short', 
            month: 'short', 
            day: 'numeric' 
          })}</span>
        </div>
        <div className="flex items-center gap-2 text-muted-foreground">
          <Clock className="w-4 h-4" />
          <span>{request.start_time} ({request.duration_hours} hours)</span>
        </div>
        <div className="flex items-start gap-2 text-muted-foreground">
          <MapPin className="w-4 h-4 shrink-0 mt-0.5" />
          <span className="line-clamp-2">{request.location_address}</span>
        </div>
      </div>

      {request.notes && (
        <p className="text-xs text-muted-foreground mb-4 p-2 rounded-lg bg-secondary/50 line-clamp-2">
          "{request.notes}"
        </p>
      )}

      <div className="flex gap-2">
        <Button
          variant="outline"
          size="sm"
          className="flex-1 border-destructive/50 text-destructive hover:bg-destructive/10"
          onClick={() => onDecline(request.id)}
          disabled={isResponding}
        >
          {isResponding ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <>
              <X className="w-4 h-4 mr-1" />
              Decline
            </>
          )}
        </Button>
        <Button
          variant="default"
          size="sm"
          className="flex-1 bg-success hover:bg-success/90"
          onClick={() => onAccept(request.id)}
          disabled={isResponding}
        >
          {isResponding ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <>
              <Check className="w-4 h-4 mr-1" />
              Accept
            </>
          )}
        </Button>
      </div>
    </motion.div>
  );
}

export function BookingRequestsCard({ guardId }: BookingRequestsCardProps) {
  const { requests, loading, responding, acceptRequest, declineRequest } = useGuardBookingRequests(guardId);

  if (loading) {
    return (
      <Card className="glass-card">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Calendar className="w-5 h-5 text-primary" />
            Booking Requests
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="glass-card">
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <Calendar className="w-5 h-5 text-primary" />
          Booking Requests
          {requests.length > 0 && (
            <Badge variant="destructive" className="ml-auto">
              {requests.length} pending
            </Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {requests.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <Calendar className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p>No pending booking requests</p>
            <p className="text-sm mt-1">New requests will appear here</p>
          </div>
        ) : (
          <div className="space-y-4">
            <AnimatePresence mode="popLayout">
              {requests.map((request) => (
                <RequestCard
                  key={request.id}
                  request={request}
                  onAccept={acceptRequest}
                  onDecline={declineRequest}
                  responding={responding}
                />
              ))}
            </AnimatePresence>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
