/**
 * Place search with Photon (photon.komoot.io), an OpenStreetMap geocoder that
 * needs no key. Only what the user types in a place field is sent.
 */

export type Place = { label: string; lat: number; lng: number };

type PhotonFeature = {
  geometry: { coordinates: [number, number] };
  properties: {
    name?: string;
    street?: string;
    housenumber?: string;
    city?: string;
    state?: string;
    country?: string;
  };
};

const PHOTON_LANGUAGES = ['en', 'de', 'fr'];

function labelOf(p: PhotonFeature['properties']): string {
  const street = [p.street, p.housenumber].filter(Boolean).join(' ');
  const parts = [p.name ?? street, p.city, p.country].filter(Boolean) as string[];
  return [...new Set(parts)].join(', ');
}

export async function searchPlaces(
  query: string,
  language: string,
  signal?: AbortSignal,
): Promise<Place[]> {
  const q = query.trim();
  if (q.length < 3) return [];
  const lang = PHOTON_LANGUAGES.includes(language) ? language : 'en';
  const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=5&lang=${lang}`;
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`Place search failed (${res.status})`);
  const data = (await res.json()) as { features: PhotonFeature[] };
  return data.features
    .map((f) => ({
      label: labelOf(f.properties),
      lat: f.geometry.coordinates[1],
      lng: f.geometry.coordinates[0],
    }))
    .filter((p, i, all) => p.label && all.findIndex((q) => q.label === p.label) === i);
}
