import * as ngeohash from "ngeohash";

export function encodeGeohash5(lat: number, lng: number): string {
  return ngeohash.encode(lat, lng, 5);
}
