// src/services/distance.service.ts

// Google Maps API Key
const GOOGLE_MAPS_API_KEY = 'AIzaSyB-Za-ATK9gFl9OdFQJYJdjiuakSdWa8xk';

// Store configuration interface
interface StoreConfigType {
  storeLatitude: number | null;
  storeLongitude: number | null;
  deliveryRadiusKm: number;
}

// Store configuration
export const StoreConfig: StoreConfigType = {
  storeLatitude: null,
  storeLongitude: null,
  deliveryRadiusKm: 20,
};

// Distance calculation result interface
export interface DistanceResult {
  success: boolean;
  distance_km: number;
  distance_meters: number;
  distance_text: string;
  duration_seconds?: number;
  duration_minutes?: number;
  duration_text?: string;
  delivery_charge: number;
  delivery_charge_text: string;
  total_delivery_minutes?: number;
  preparation_minutes?: number;
  is_within_radius: boolean;
  travel_time_text?: string;
  is_fallback?: boolean;
  error?: string;
}

// Google Routes API response interfaces
interface GoogleRoutesResponse {
  routes?: Array<{
    distanceMeters?: number;
    duration?: string;
    legs?: Array<{
      startLocation?: any;
      endLocation?: any;
    }>;
  }>;
  error?: {
    code: number;
    message: string;
    status: string;
  };
}

// Parse duration string like "123s" to seconds
const parseDurationToSeconds = (duration: string): number => {
  if (!duration) return 0;
  const match = duration.match(/(\d+)s/);
  return match ? parseInt(match[1], 10) : 0;
};

// Calculate delivery charge based on distance rate slabs
const calculateDeliveryCharge = (distanceKm: number): number => {
  // This will be overridden by the rate slabs from backend
  // Default values as fallback
  if (distanceKm <= 2) return 30;
  if (distanceKm <= 5) return 50;
  if (distanceKm <= 10) return 80;
  if (distanceKm <= 15) return 100;
  if (distanceKm <= 20) return 120;
  return 150;
};

// Main distance calculation function - DIRECT CALL TO GOOGLE ROUTES API
export const calculateRoadDistance = async ({
  userLat,
  userLng,
  storeLat,
  storeLng
}: {
  userLat: number;
  userLng: number;
  storeLat: number;
  storeLng: number;
}): Promise<DistanceResult> => {
  try {
    console.log('📍 Calculating road distance via Google Routes API:', { 
      origin: { storeLat, storeLng },
      destination: { userLat, userLng }
    });

    // Validate coordinates
    if (!userLat || !userLng || !storeLat || !storeLng) {
      throw new Error('Invalid coordinates');
    }

    // Update store config
    StoreConfig.storeLatitude = storeLat;
    StoreConfig.storeLongitude = storeLng;

    // Call Google Routes API
    const response = await fetch(
      `https://routes.googleapis.com/directions/v2:computeRoutes?key=${GOOGLE_MAPS_API_KEY}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-FieldMask': 'routes.duration,routes.distanceMeters',
        },
        body: JSON.stringify({
          origin: {
            location: {
              latLng: {
                latitude: storeLat,
                longitude: storeLng,
              }
            }
          },
          destination: {
            location: {
              latLng: {
                latitude: userLat,
                longitude: userLng,
              }
            }
          },
          travelMode: "DRIVE",
          routingPreference: "TRAFFIC_AWARE",
          languageCode: "en-US",
          units: "METRIC",
        }),
      }
    );

    const data = await response.json() as GoogleRoutesResponse;
    console.log('Google Routes API Full Response:', JSON.stringify(data, null, 2));

    if (!response.ok) {
      console.error('Google Routes API Error Response:', data);
      return {
        success: false,
        distance_km: 0,
        distance_meters: 0,
        distance_text: 'Distance unavailable',
        delivery_charge: 0,
        delivery_charge_text: '₹0',
        is_within_radius: false,
        error: data.error?.message || 'API request failed',
        is_fallback: true
      };
    }
    
    if (data.routes && data.routes.length > 0) {
      const route = data.routes[0];
      
      // Extract distance in meters and convert to km
      const distanceMeters = route.distanceMeters || 0;
      const distanceKm = distanceMeters / 1000;
      
      // Extract duration in seconds
      const duration = route.duration || '0s';
      const durationSeconds = parseDurationToSeconds(duration);
      const durationMinutes = Math.ceil(durationSeconds / 60);
      
      // Calculate delivery charge (will be overridden by rate slabs later)
      const deliveryCharge = calculateDeliveryCharge(distanceKm);
      
      // Total delivery time (travel + preparation)
      const preparationTime = 20;
      const totalDeliveryTime = durationMinutes + preparationTime;
      
      // Check if within delivery radius
      const withinDeliveryRadius = distanceKm <= StoreConfig.deliveryRadiusKm;
      
      console.log('✅ Google Routes API Success:', {
        distanceKm,
        durationMinutes,
        withinDeliveryRadius
      });
      
      return {
        success: true,
        distance_km: parseFloat(distanceKm.toFixed(1)),
        distance_meters: distanceMeters,
        distance_text: `${distanceKm.toFixed(1)} km`,
        duration_seconds: durationSeconds,
        duration_minutes: durationMinutes,
        duration_text: `${durationMinutes} min`,
        delivery_charge: deliveryCharge,
        delivery_charge_text: `₹${Math.round(deliveryCharge)}`,
        total_delivery_minutes: totalDeliveryTime,
        preparation_minutes: preparationTime,
        is_within_radius: withinDeliveryRadius,
        travel_time_text: `${durationMinutes} min`,
        is_fallback: false,
      };
    } else {
      console.log('No routes found in Google API response');
      return {
        success: false,
        distance_km: 0,
        distance_meters: 0,
        distance_text: 'No route found',
        delivery_charge: 0,
        delivery_charge_text: '₹0',
        is_within_radius: false,
        error: 'No routes available',
        is_fallback: true
      };
    }
  } catch (e) {
    console.error('❌ Error calling Google Routes API:', e);
    return {
      success: false,
      distance_km: 0,
      distance_meters: 0,
      distance_text: 'Error calculating distance',
      delivery_charge: 0,
      delivery_charge_text: '₹0',
      is_within_radius: false,
      error: e instanceof Error ? e.message : 'Unknown error',
      is_fallback: true
    };
  }
};