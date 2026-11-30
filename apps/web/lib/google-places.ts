export type AddressLocation = {
  placeId: string;
  latitude: number;
  longitude: number;
};

type GooglePlace = {
  id: string;
  formattedAddress?: string;
  location?: { lat(): number; lng(): number };
  fetchFields(options: { fields: string[] }): Promise<unknown>;
};

export type PlaceSelectEvent = Event & {
  placePrediction: { toPlace(): GooglePlace };
};

type PlacesLibrary = {
  PlaceAutocompleteElement: new (options: {
    includedRegionCodes: string[];
    requestedLanguage: string;
    requestedRegion: string;
  }) => HTMLElement & { value: string; placeholder: string };
};

type MapsWindow = Window & {
  google?: { maps: { importLibrary(name: "places"): Promise<PlacesLibrary> } };
  maharajaMapsReady?: () => void;
};

let loading: Promise<PlacesLibrary> | undefined;

export function loadGooglePlaces(): Promise<PlacesLibrary> {
  const host = window as MapsWindow;
  if (host.google?.maps.importLibrary) return host.google.maps.importLibrary("places");
  if (loading) return loading;
  loading = new Promise<PlacesLibrary>((resolve, reject) => {
    const key = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
    if (!key) { reject(new Error("Maps is not configured")); return; }
    const script = document.createElement("script");
    const timeout = window.setTimeout(() => fail(), 15000);
    function fail() {
      window.clearTimeout(timeout);
      script.remove();
      reject(new Error("Maps could not load"));
    }
    host.maharajaMapsReady = () => {
      window.clearTimeout(timeout);
      if (!host.google) { fail(); return; }
      host.google.maps.importLibrary("places").then(resolve, reject);
    };
    const params = new URLSearchParams({ key, loading: "async", callback: "maharajaMapsReady", v: "weekly" });
    script.src = `https://maps.googleapis.com/maps/api/js?${params}`;
    script.async = true;
    script.onerror = fail;
    document.head.append(script);
  }).catch((error) => { loading = undefined; throw error; });
  return loading;
}
