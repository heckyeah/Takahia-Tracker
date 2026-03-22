/** User-visible message for GeolocationPositionError.code */
export function geolocationErrorMessage(code: number): string {
  switch (code) {
    case 1:
      return "Location access was denied. Allow location for this site in your browser or system settings, then try again.";
    case 2:
      return "Your position could not be determined. Turn on location services, try outdoors, or wait for a stronger GPS signal.";
    case 3:
      return "Getting a GPS fix timed out. Open sky helps — try moving slightly and wait a few seconds.";
    default:
      return "Could not read your location. Check permissions and try again.";
  }
}

export function isGeolocationSupported(): boolean {
  return typeof navigator !== "undefined" && !!navigator.geolocation;
}

/** Geolocation requires HTTPS or localhost (secure context). */
export function isLocationContextOk(): boolean {
  return typeof window === "undefined" || window.isSecureContext === true;
}
