import { DuplicateCandidateSummary } from "../../contracts/types";
import { IssueMasterEntity } from "../../entity/IssueMasterEntity";

export function haversineMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function findNearestActiveDuplicate(
  candidates: IssueMasterEntity[],
  lat: number,
  lng: number,
  radiusMeters = 30
): DuplicateCandidateSummary | null {
  let closest: DuplicateCandidateSummary | null = null;

  for (const item of candidates) {
    if (item.status === "CLOSED" || item.status === "DISCARDED") continue;
    const dist = haversineMeters(lat, lng, item.latitude, item.longitude);
    if (dist <= radiusMeters && (!closest || dist < closest.distanceMeters)) {
      closest = {
        semanticIssueId: item.semanticIssueId,
        subcategory: item.subcategory,
        status: item.status,
        supportCount: item.supportCount,
        distanceMeters: Math.round(dist * 10) / 10,
        reportedAddress: item.reportedAddress,
      };
    }
  }

  return closest;
}
