import type { WorkLocation } from '../types/workLocation';

export function roundCoordinateForRequest(coordinate: number): number {
  return Number(coordinate.toFixed(7));
}

export function isValidWorkLocation(location: WorkLocation): boolean {
  return (
    location.address.trim().length > 0 &&
    typeof location.latitude === 'number' &&
    Number.isFinite(location.latitude) &&
    location.latitude >= -90 &&
    location.latitude <= 90 &&
    typeof location.longitude === 'number' &&
    Number.isFinite(location.longitude) &&
    location.longitude >= -180 &&
    location.longitude <= 180
  );
}
