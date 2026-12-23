
export function calculateDistance(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const earthRadius = 6371;

  const toRadians = (degree: number) =>
    (degree * Math.PI) / 180;

  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLng / 2) ** 2;

  const c = 2 * Math.asin(
    Math.sqrt(Math.min(1, Math.max(0, a)))
  );

  return earthRadius * c;
}

export function calculateETA(
  prepMinutes: number,
  distanceKm: number
): number {
  const averageSpeed = 20;

  const travelMinutes =
    (distanceKm / averageSpeed) * 60;

  return Math.ceil(
    prepMinutes + travelMinutes
  );
}
