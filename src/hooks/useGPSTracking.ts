import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

interface LocationData {
  lat: number;
  lng: number;
  accuracy: number;
  timestamp: Date;
}

interface UseGPSTrackingOptions {
  enableTracking?: boolean;
  updateInterval?: number; // in milliseconds
  bookingId?: string;
}

export function useGPSTracking({ 
  enableTracking = false, 
  updateInterval = 30000, // 30 seconds default
  bookingId 
}: UseGPSTrackingOptions = {}) {
  const { user } = useAuth();
  const [location, setLocation] = useState<LocationData | null>(null);
  const [isTracking, setIsTracking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [guardId, setGuardId] = useState<string | null>(null);
  const watchIdRef = useRef<number | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Get guard ID for current user
  useEffect(() => {
    async function fetchGuardId() {
      if (!user) return;

      const { data, error } = await supabase
        .from('guards')
        .select('id')
        .eq('user_id', user.id)
        .single();

      if (data) {
        setGuardId(data.id);
      }
    }

    fetchGuardId();
  }, [user]);

  // Save location to database
  const saveLocation = useCallback(async (coords: GeolocationCoordinates) => {
    if (!guardId) {
      console.log('No guard ID available');
      return;
    }

    const locationData = {
      guard_id: guardId,
      lat: coords.latitude,
      lng: coords.longitude,
      booking_id: bookingId || null,
    };

    console.log('Saving location:', locationData);

    const { error } = await supabase
      .from('guard_locations')
      .insert(locationData);

    if (error) {
      console.error('Error saving location:', error);
    } else {
      console.log('Location saved successfully');
    }

    // Also update guard's current location
    await supabase
      .from('guards')
      .update({
        current_lat: coords.latitude,
        current_lng: coords.longitude,
      })
      .eq('id', guardId);

  }, [guardId, bookingId]);

  // Handle position update
  const handlePositionUpdate = useCallback((position: GeolocationPosition) => {
    const { latitude, longitude, accuracy } = position.coords;
    
    setLocation({
      lat: latitude,
      lng: longitude,
      accuracy,
      timestamp: new Date(position.timestamp),
    });

    setError(null);
  }, []);

  // Handle position error
  const handlePositionError = useCallback((err: GeolocationPositionError) => {
    console.error('Geolocation error:', err);
    
    let errorMessage = 'Unable to get location';
    switch (err.code) {
      case err.PERMISSION_DENIED:
        errorMessage = 'Location permission denied';
        break;
      case err.POSITION_UNAVAILABLE:
        errorMessage = 'Location information unavailable';
        break;
      case err.TIMEOUT:
        errorMessage = 'Location request timed out';
        break;
    }
    
    setError(errorMessage);
  }, []);

  // Start tracking
  const startTracking = useCallback(() => {
    if (!('geolocation' in navigator)) {
      setError('Geolocation not supported');
      toast.error('Geolocation is not supported by this browser');
      return;
    }

    if (!guardId) {
      setError('Guard profile not found');
      toast.error('Guard profile not found');
      return;
    }

    setIsTracking(true);
    setError(null);
    toast.success('GPS tracking started');

    // Get initial position
    navigator.geolocation.getCurrentPosition(
      (position) => {
        handlePositionUpdate(position);
        saveLocation(position.coords);
      },
      handlePositionError,
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );

    // Watch position changes
    watchIdRef.current = navigator.geolocation.watchPosition(
      handlePositionUpdate,
      handlePositionError,
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 5000 }
    );

    // Periodic save to database
    intervalRef.current = setInterval(() => {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          handlePositionUpdate(position);
          saveLocation(position.coords);
        },
        handlePositionError,
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      );
    }, updateInterval);

  }, [guardId, handlePositionUpdate, handlePositionError, saveLocation, updateInterval]);

  // Stop tracking
  const stopTracking = useCallback(() => {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }

    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }

    setIsTracking(false);
    toast.info('GPS tracking stopped');
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, []);

  // Auto-start if enableTracking is true
  useEffect(() => {
    if (enableTracking && guardId && !isTracking) {
      startTracking();
    }
  }, [enableTracking, guardId, isTracking, startTracking]);

  return {
    location,
    isTracking,
    error,
    startTracking,
    stopTracking,
    guardId,
  };
}
