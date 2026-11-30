"use client";

import { useEffect, useRef, useState } from "react";
import { loadGooglePlaces, type AddressLocation, type PlaceSelectEvent } from "@/lib/google-places";
import type { WebLanguage } from "@/lib/language";

type Props = {
  language: WebLanguage;
  value: string;
  location?: AddressLocation;
  onChange: (address: string, location?: AddressLocation) => void;
};

export function AddressPicker({ language, value, location, onChange }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const changeRef = useRef(onChange);
  const valueRef = useRef(value);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const ar = language === "ar";
  useEffect(() => { changeRef.current = onChange; valueRef.current = value; }, [onChange, value]);

  useEffect(() => {
    let disposed = false;
    let cleanup = () => {};
    let revision = 0;
    loadGooglePlaces().then(({ PlaceAutocompleteElement }) => {
      if (disposed || !hostRef.current) return;
      const widget = new PlaceAutocompleteElement({ includedRegionCodes: ["eg"], requestedLanguage: language, requestedRegion: "eg" });
      widget.id = "order-dialog-address";
      widget.setAttribute("aria-label", ar ? "العنوان" : "Address");
      widget.placeholder = ar ? "ابحث عن شارع أو مكان" : "Search for a street or place";
      widget.value = valueRef.current;
      const input = () => { revision++; changeRef.current(widget.value); };
      const error = () => { if (!disposed) { revision++; widget.remove(); setFailed(true); setReady(false); } };
      const select = async (event: Event) => {
        const request = ++revision;
        try {
          const place = (event as PlaceSelectEvent).placePrediction.toPlace();
          await place.fetchFields({ fields: ["id", "formattedAddress", "location"] });
          if (disposed || request !== revision) return;
          if (!place.formattedAddress || !place.location) { error(); return; }
          widget.value = place.formattedAddress;
          changeRef.current(place.formattedAddress, { placeId: place.id, latitude: place.location.lat(), longitude: place.location.lng() });
        } catch { error(); }
      };
      widget.addEventListener("input", input);
      widget.addEventListener("gmp-select", select);
      widget.addEventListener("gmp-error", error);
      hostRef.current.replaceChildren(widget);
      setReady(true);
      cleanup = () => {
        widget.removeEventListener("input", input);
        widget.removeEventListener("gmp-select", select);
        widget.removeEventListener("gmp-error", error);
        widget.remove();
      };
    }).catch(() => { if (!disposed) setFailed(true); });
    return () => { disposed = true; cleanup(); };
  }, [language, ar]);

  const mapsUrl = new URL("https://www.google.com/maps/search/");
  mapsUrl.searchParams.set("api", "1");
  mapsUrl.searchParams.set("query", location ? `${location.latitude},${location.longitude}` : value);
  if (location) mapsUrl.searchParams.set("query_place_id", location.placeId);

  return (
    <div className="address-picker">
      <div ref={hostRef} hidden={!ready || failed} />
      {!ready || failed ? (
        <input id="order-dialog-address" className="order-dialog__field" type="text" dir="auto" required pattern={String.raw`.*\S.*`} value={value} onChange={(event) => onChange(event.target.value)} placeholder={ar ? "الشارع، المنطقة" : "Street, area"} autoComplete="street-address" />
      ) : null}
      <p className="address-picker__hint" role="status">
        {failed ? (ar ? "البحث على الخريطة غير متاح حالياً. يمكنك كتابة العنوان يدوياً." : "Map search is unavailable. You can enter your address manually.") : (ar ? "اختار عنوانك من اقتراحات Google Maps." : "Choose your address from Google Maps suggestions.")}
      </p>
      {value.trim() ? <a className="address-picker__map" href={mapsUrl.toString()} target="_blank" rel="noopener noreferrer">{ar ? "عرض على Google Maps ↗" : "View on Google Maps ↗"}</a> : null}
    </div>
  );
}
