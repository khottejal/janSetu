export interface ReverseGeocodedPlace {
  area: string;
  taluka: string;
  district: string;
  state: string;
  displayAddress: string;
}

const cache = new Map<string, ReverseGeocodedPlace>();

export async function reverseGeocodeLocation(
  latitude: number,
  longitude: number
): Promise<ReverseGeocodedPlace | null> {
  const key = `${latitude.toFixed(4)},${longitude.toFixed(4)}`;
  const cached = cache.get(key);
  if (cached) return cached;

  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
      latitude
    )}&lon=${encodeURIComponent(longitude)}&addressdetails=1`;
    const res = await fetch(url, {
      headers: { Accept: "application/json" },
    });
    if (!res.ok) return null;
    const json = (await res.json()) as {
      display_name?: string;
      address?: Record<string, string>;
    };
    const addr = json.address || {};
    const area =
      addr.road ||
      addr.neighbourhood ||
      addr.suburb ||
      addr.village ||
      addr.town ||
      addr.city_district ||
      "Local Area";
    const taluka =
      addr.county ||
      addr.state_district ||
      addr.subdistrict ||
      addr.town ||
      addr.city ||
      "";
    const district =
      addr.state_district ||
      addr.city ||
      addr.county ||
      addr.district ||
      "";
    const state = addr.state || "";

    const parts = [area, taluka && taluka !== district ? taluka : "", district, state].filter(
      Boolean
    );
    const place: ReverseGeocodedPlace = {
      area,
      taluka,
      district,
      state,
      displayAddress: parts.length > 0 ? parts.join(", ") : json.display_name || key,
    };
    cache.set(key, place);
    return place;
  } catch {
    return null;
  }
}
