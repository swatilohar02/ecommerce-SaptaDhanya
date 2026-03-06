import { useEffect, useRef, useState } from "react";
import {
  GoogleMap,
  Marker,
  useJsApiLoader,
  Autocomplete,
} from "@react-google-maps/api";

/* ================== TYPES ================== */
type LatLngType = {
  lat: number;
  lng: number;
};

type AddressComponents = {
  building?: string;
  route?: string;
  neighborhood?: string;
  sublocality?: string;
  locality?: string;
  district?: string;
  state?: string;
  postal_code?: string;
  country?: string;
};

type AddressDetailsType = {
  formatted_address?: string;
  components?: AddressComponents;
};

interface MapPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLocationSelect: (locationData: {
    Latitude: number;
    Longitude: number;
    complete_address: string;
    postal_code: string;
    city: string;
    state: string;
    area: string;
    is_edit: boolean;
  }) => void;
  initialLatitude?: number | null;
  initialLongitude?: number | null;
  initialAddress?: string;
}

const containerStyle = {
  width: "100%",
  height: "100%",
};

const MapPickerModal = ({
  isOpen,
  onClose,
  onLocationSelect,
  initialLatitude,
  initialLongitude,
  initialAddress,
}: MapPickerModalProps) => {
  const [position, setPosition] = useState<LatLngType | null>(null);
  const [currentAddress, setCurrentAddress] = useState<string>(
    "Getting your location..."
  );
  const [addressDetails, setAddressDetails] = useState<AddressDetailsType>({});
  const [searchText, setSearchText] = useState<string>("");
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isGettingCurrentLocation, setIsGettingCurrentLocation] = useState<boolean>(false);
  const [isSearching, setIsSearching] = useState<boolean>(false);

  const mapRef = useRef<google.maps.Map | null>(null);
  const autocompleteRef = useRef<google.maps.places.Autocomplete | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_KEY;

  const { isLoaded } = useJsApiLoader({
    googleMapsApiKey: apiKey,
    libraries: ["places"],
  });

  /* ================== INIT ================== */
  useEffect(() => {
    if (isOpen) {
      if (initialLatitude && initialLongitude) {
        setPosition({ lat: initialLatitude, lng: initialLongitude });
        setCurrentAddress(initialAddress || "Saved Location");
        setSearchText(initialAddress || "");
        setIsLoading(false);
        reverseGeocode(initialLatitude, initialLongitude);
      } else {
        getCurrentLocationOnStart();
      }
    }
  }, [isOpen, initialLatitude, initialLongitude, initialAddress]);

  /* ================== GET CURRENT LOCATION ================== */
  const getCurrentLocationOnStart = () => {
    setIsLoading(true);

    if (!navigator.geolocation) {
      setDefaultLocation();
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;

        setPosition({ lat, lng });
        setIsLoading(false);
        reverseGeocode(lat, lng);
      },
      () => {
        setDefaultLocation();
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const setDefaultLocation = () => {
    const lat = 18.5204;
    const lng = 73.8567;

    setPosition({ lat, lng });
    setCurrentAddress("Pune, Maharashtra");
    setIsLoading(false);
    reverseGeocode(lat, lng);
  };

  /* ================== REVERSE GEOCODE ================== */
  const reverseGeocode = (lat: number, lng: number) => {
    try {
      const geocoder = new google.maps.Geocoder();

      geocoder.geocode({ location: { lat, lng } }, (results, status) => {
        if (status === "OK" && results && results.length > 0) {
          const result = results[0];

          const formattedAddress = result.formatted_address;
          const addressComponents = result.address_components;

          const parsedComponents: AddressComponents = {};

          for (const component of addressComponents) {
            const types = component.types;
            const longName = component.long_name;

            if (types.includes("premise") || types.includes("subpremise"))
              parsedComponents.building = longName;

            if (types.includes("route")) parsedComponents.route = longName;

            if (types.includes("neighborhood"))
              parsedComponents.neighborhood = longName;

            if (
              types.includes("sublocality") ||
              types.includes("sublocality_level_1")
            )
              parsedComponents.sublocality = longName;

            if (types.includes("locality")) parsedComponents.locality = longName;

            if (types.includes("administrative_area_level_2"))
              parsedComponents.district = longName;

            if (types.includes("administrative_area_level_1"))
              parsedComponents.state = longName;

            if (types.includes("postal_code"))
              parsedComponents.postal_code = longName;

            if (types.includes("country")) parsedComponents.country = longName;
          }

          setCurrentAddress(formattedAddress);
          setAddressDetails({
            formatted_address: formattedAddress,
            components: parsedComponents,
          });
        } else {
          setCurrentAddress("Unable to fetch address");
        }
      });
    } catch (err) {
      console.log("Reverse geocode error:", err);
      setCurrentAddress("Unable to fetch address");
    }
  };

  /* ================== AUTOCOMPLETE SELECT ================== */
  const onPlaceChanged = () => {
    if (!autocompleteRef.current) return;

    const place = autocompleteRef.current.getPlace();
    if (!place.geometry || !place.geometry.location) return;

    const lat = place.geometry.location.lat();
    const lng = place.geometry.location.lng();

    setPosition({ lat, lng });
    mapRef.current?.panTo({ lat, lng });
    mapRef.current?.setZoom(16);
    reverseGeocode(lat, lng);
  };

  /* ================== SEARCH LOCATION ================== */
  const handleSearch = async () => {
    if (!searchText.trim() || !mapRef.current) return;

    setIsSearching(true);

    try {
      const geocoder = new google.maps.Geocoder();
      geocoder.geocode({ address: searchText }, (results, status) => {
        if (status === "OK" && results && results.length > 0) {
          const location = results[0].geometry.location;
          const lat = location.lat();
          const lng = location.lng();

          setPosition({ lat, lng });
          mapRef.current?.panTo({ lat, lng });
          mapRef.current?.setZoom(16);
          reverseGeocode(lat, lng);
        } else {
          alert("Location not found. Please try a different search.");
        }
        setIsSearching(false);
      });
    } catch (error) {
      console.error("Search error:", error);
      alert("Error searching for location");
      setIsSearching(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleSearch();
    }
  };

  /* ================== MAP CLICK ================== */
  const handleMapClick = (e: google.maps.MapMouseEvent) => {
    if (!e.latLng) return;

    const lat = e.latLng.lat();
    const lng = e.latLng.lng();

    setPosition({ lat, lng });
    reverseGeocode(lat, lng);
  };

  /* ================== MAP DRAG / IDLE ================== */
  const handleMapIdle = () => {
    if (!mapRef.current) return;

    const center = mapRef.current.getCenter();
    if (!center) return;

    const lat = center.lat();
    const lng = center.lng();

    setPosition({ lat, lng });
    reverseGeocode(lat, lng);
  };

  /* ================== MY LOCATION ================== */
  const goToCurrentLocation = () => {
    setIsGettingCurrentLocation(true);

    if (!navigator.geolocation) {
      alert("Geolocation not supported");
      setIsGettingCurrentLocation(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;

        setPosition({ lat, lng });
        mapRef.current?.panTo({ lat, lng });
        mapRef.current?.setZoom(16);
        reverseGeocode(lat, lng);
        setIsGettingCurrentLocation(false);
      },
      () => {
        alert("Unable to get current location");
        setIsGettingCurrentLocation(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  /* ================== CONFIRM ================== */
  const confirmLocation = () => {
    if (!position) {
      alert("Please select a location");
      return;
    }

    const components = addressDetails.components || {};
    const formattedAddress = addressDetails.formatted_address || currentAddress;

    const areaParts: string[] = [];
    if (components.neighborhood) areaParts.push(components.neighborhood);
    if (components.sublocality) areaParts.push(components.sublocality);

    const area = areaParts.join(", ");

    onLocationSelect({
      Latitude: position.lat,
      Longitude: position.lng,
      complete_address: formattedAddress,
      postal_code: components.postal_code || "",
      city: components.locality || components.district || "",
      state: components.state || "",
      area: area,
      is_edit: !!(initialLatitude && initialLongitude),
    });
  };

  /* ================== ZOOM ================== */
  const zoomIn = () => {
    if (mapRef.current) mapRef.current.setZoom(mapRef.current.getZoom()! + 1);
  };

  const zoomOut = () => {
    if (mapRef.current) mapRef.current.setZoom(mapRef.current.getZoom()! - 1);
  };

  if (!isOpen) return null;

  if (!isLoaded) {
    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[9999]">
        <div className="bg-white p-8 rounded-xl shadow-2xl">
          <div className="animate-spin rounded-full h-12 w-12 border-t-4 border-green-600 mx-auto"></div>
          <p className="mt-4 text-gray-600 font-medium">Loading Google Maps...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[9999] p-4">
      <div className="bg-white w-full max-w-5xl h-[90vh] rounded-xl overflow-hidden flex flex-col shadow-2xl">
        {/* Header - Matching StoreForm gradient */}
        <div className="bg-gradient-to-r from-green-600 to-green-800 text-white px-6 py-4 flex justify-between items-center">
          <h1 className="text-xl font-semibold tracking-wide">
            {initialLatitude ? "Edit Location" : "Select Location"}
          </h1>
          <div className="flex items-center gap-3">
            {initialLatitude && (
              <button
                onClick={goToCurrentLocation}
                className="bg-green-500 hover:bg-green-400 text-white px-4 py-1.5 rounded-lg text-sm flex items-center gap-2 transition-colors shadow-md"
              >
                <span className="text-lg">📍</span>
                <span>My Location</span>
              </button>
            )}
            <button
              onClick={onClose}
              className="bg-white text-green-700 px-4 py-1.5 rounded-lg hover:bg-gray-100 transition-colors font-medium shadow-md"
            >
              Cancel
            </button>
          </div>
        </div>

        {isLoading || !position ? (
          <div className="flex-1 flex flex-col justify-center items-center bg-gray-50">
            <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-green-600 border-l-4 border-green-300"></div>
            <p className="mt-6 text-gray-600 font-medium">
              {initialLatitude ? "Loading saved location..." : "Getting your location..."}
            </p>
          </div>
        ) : (
          <div className="flex-1 relative">
            {/* Address Card - More compact and better positioned */}
            <div className="absolute top-4 left-4 right-4 z-[999]">
              <div className="bg-white/95 backdrop-blur-sm shadow-lg rounded-lg p-3 border border-gray-200">
                <div className="flex items-start gap-2">
                  <span className="text-green-600 mt-0.5 text-lg">📍</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-gray-800 font-medium line-clamp-2">
                      {currentAddress}
                    </p>
                    <div className="flex gap-4 mt-1 text-xs text-gray-500">
                      <span className="font-mono">Lat: {position.lat.toFixed(6)}</span>
                      <span className="font-mono">Lng: {position.lng.toFixed(6)}</span>
                    </div>
                  </div>
                  {initialLatitude && (
                    <span className="text-xs font-bold text-blue-700 bg-blue-50 px-2 py-1 rounded border border-blue-200 whitespace-nowrap">
                      EDITING
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Search Bar - Repositioned to not overlap */}
            <div className="absolute top-20 left-4 right-4 z-[999]">
              <div className="bg-white shadow-lg rounded-lg overflow-hidden border border-gray-200 flex">
                <div className="flex-1 flex items-center px-3">
                  <span className="text-gray-400 mr-2 text-lg">🔍</span>
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={searchText}
                    onChange={(e) => setSearchText(e.target.value)}
                    onKeyPress={handleKeyPress}
                    placeholder={initialLatitude ? "Search or adjust location..." : "Search address..."}
                    className="flex-1 py-2.5 outline-none text-sm"
                  />
                  {searchText && (
                    <button
                      onClick={() => setSearchText("")}
                      className="text-gray-400 hover:text-gray-600 mr-1 text-lg"
                    >
                      ✕
                    </button>
                  )}
                </div>
                <div className="w-px bg-gray-200"></div>
                <button
                  onClick={handleSearch}
                  disabled={isSearching || !searchText.trim()}
                  className={`px-5 py-2.5 font-medium text-sm transition-colors ${isSearching || !searchText.trim()
                      ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                      : "bg-gradient-to-r from-green-600 to-green-700 text-white hover:from-green-700 hover:to-green-800"
                    }`}
                >
                  {isSearching ? (
                    <div className="flex items-center gap-2">
                      <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-white"></div>
                      <span>Searching...</span>
                    </div>
                  ) : (
                    "Search"
                  )}
                </button>
              </div>
            </div>

            {/* Center Pin - Clear and Proper */}
            <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-[998] pointer-events-none">
              <div className="relative flex flex-col items-center">
                {/* Pin Icon */}
                <div className="relative">
                  <svg
                    width="48"
                    height="48"
                    viewBox="0 0 24 24"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="drop-shadow-xl"
                  >
                    <path
                      d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z"
                      fill="#DC2626"
                      stroke="white"
                      strokeWidth="1.5"
                    />
                    <circle cx="12" cy="9" r="3" fill="white" />
                    <circle cx="12" cy="9" r="2" fill="#DC2626" />
                  </svg>
                  {/* Pulse Effect */}
                  <div className="absolute -inset-1 bg-red-500 rounded-full animate-ping opacity-20"></div>
                </div>
                {/* Label */}
                <div className="absolute -bottom-8 bg-gray-900 text-white text-xs font-medium px-2 py-1 rounded shadow-lg whitespace-nowrap">
                  Selected Location
                </div>
              </div>
            </div>

            {/* Floating Action Buttons - Better positioned */}
            <div className="absolute right-4 bottom-28 z-[999] flex flex-col gap-2">
              <button
                onClick={goToCurrentLocation}
                className="w-11 h-11 bg-white shadow-lg rounded-full flex items-center justify-center text-green-600 hover:bg-gray-50 transition-colors border border-gray-200 hover:border-green-300 group"
                title="My Location"
              >
                {isGettingCurrentLocation ? (
                  <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-green-600"></div>
                ) : (
                  <span className="text-xl group-hover:scale-110 transition-transform">📍</span>
                )}
              </button>

              <button
                onClick={zoomIn}
                className="w-11 h-11 bg-white shadow-lg rounded-full flex items-center justify-center text-green-600 hover:bg-gray-50 transition-colors border border-gray-200 hover:border-green-300 text-xl font-bold group"
                title="Zoom In"
              >
                <span className="group-hover:scale-125 transition-transform">+</span>
              </button>

              <button
                onClick={zoomOut}
                className="w-11 h-11 bg-white shadow-lg rounded-full flex items-center justify-center text-green-600 hover:bg-gray-50 transition-colors border border-gray-200 hover:border-green-300 text-xl font-bold group"
                title="Zoom Out"
              >
                <span className="group-hover:scale-125 transition-transform">−</span>
              </button>
            </div>

            {/* Google Map */}
            <GoogleMap
              mapContainerStyle={containerStyle}
              center={position}
              zoom={16}
              onLoad={(map) => {
                mapRef.current = map;
              }}
              onIdle={handleMapIdle}
              onClick={handleMapClick}
              options={{
                disableDefaultUI: true,
                zoomControl: false,
                fullscreenControl: false,
                streetViewControl: false,
                mapTypeControl: false,
                styles: [
                  {
                    featureType: "poi",
                    elementType: "labels",
                    stylers: [{ visibility: "off" }],
                  },
                ],
              }}
            >
              {/* We don't need a separate marker since we have the custom pin */}
            </GoogleMap>

            {/* Confirm Button - Matching StoreForm style */}
            <div className="absolute bottom-5 left-4 right-4 z-[999]">
              <button
                onClick={confirmLocation}
                className="w-full bg-gradient-to-r from-green-600 to-green-700 text-white py-3.5 rounded-xl shadow-lg font-semibold hover:from-green-700 hover:to-green-800 transition-all duration-200 transform hover:-translate-y-0.5 flex items-center justify-center gap-2"
              >
                <span className="text-lg">✓</span>
                <span>{initialLatitude ? "Update Location" : "Confirm Location"}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default MapPickerModal;