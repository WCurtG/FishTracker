/**
 * Free reverse geocoding (no API key).
 *
 * Map pins use raw GPS lat/lng on OpenStreetMap.
 * Place names should match that map data as closely as possible.
 *
 * Order:
 *  1. Photon (Komoot) — OpenStreetMap data, browser-friendly
 *  2. Nominatim — OpenStreetMap official reverse geocoder
 *  3. BigDataCloud — last resort; prefer locality over "city"
 *     (BDC often labels suburbs with a distant major city, e.g. Wellington → Miami)
 */

export type ReverseGeocodeResult = {
  /** Short city / area line for the UI. */
  area: string;
  /** Fuller place description. */
  displayName: string;
  /** Which free provider produced the name. */
  provider: 'photon' | 'nominatim' | 'bigdatacloud';
  city?: string;
  town?: string;
  village?: string;
  county?: string;
  state?: string;
  country?: string;
};

function joinArea(parts: Array<string | undefined | null>): string {
  return parts
    .map((p) => (p ?? '').trim())
    .filter(Boolean)
    .filter((p, i, arr) => arr.indexOf(p) === i)
    .join(', ');
}

// --- Photon (OpenStreetMap data) ---

type PhotonResponse = {
  features?: Array<{
    properties?: {
      name?: string;
      city?: string;
      town?: string;
      village?: string;
      municipality?: string;
      district?: string;
      county?: string;
      state?: string;
      country?: string;
    };
  }>;
};

async function reverseGeocodePhoton(
  lat: number,
  lng: number
): Promise<ReverseGeocodeResult> {
  const url =
    `https://photon.komoot.io/reverse?` +
    `lat=${encodeURIComponent(String(lat))}` +
    `&lon=${encodeURIComponent(String(lng))}`;

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Photon reverse geocode failed (${response.status})`);
  }

  const data = (await response.json()) as PhotonResponse;
  const props = data.features?.[0]?.properties;
  if (!props) {
    throw new Error('Photon returned no place');
  }

  // Prefer real place names over street-level "name" when possible
  const locality =
    props.city ||
    props.town ||
    props.village ||
    props.municipality ||
    props.district ||
    '';
  const area = joinArea([locality, props.state]) || props.county || props.country || '';
  if (!area) {
    throw new Error('Photon returned no area label');
  }

  return {
    area,
    displayName: joinArea([locality, props.county, props.state, props.country]) || area,
    provider: 'photon',
    city: props.city,
    town: props.town,
    village: props.village,
    county: props.county,
    state: props.state,
    country: props.country,
  };
}

// --- Nominatim (OpenStreetMap) ---

type NominatimResponse = {
  display_name?: string;
  address?: {
    city?: string;
    town?: string;
    village?: string;
    hamlet?: string;
    municipality?: string;
    county?: string;
    state?: string;
    country?: string;
    suburb?: string;
    neighbourhood?: string;
    city_district?: string;
  };
};

function buildNominatimLocality(address: NominatimResponse['address']): string {
  if (!address) return '';
  // Most-specific first (do NOT prefer a distant "city" over town/village)
  return (
    address.village ||
    address.hamlet ||
    address.town ||
    address.suburb ||
    address.neighbourhood ||
    address.city_district ||
    address.city ||
    address.municipality ||
    address.county ||
    ''
  );
}

async function reverseGeocodeNominatim(
  lat: number,
  lng: number
): Promise<ReverseGeocodeResult> {
  const url =
    `https://nominatim.openstreetmap.org/reverse?` +
    `format=jsonv2&lat=${encodeURIComponent(String(lat))}` +
    `&lon=${encodeURIComponent(String(lng))}` +
    `&zoom=14&addressdetails=1`;

  const response = await fetch(url, {
    headers: { Accept: 'application/json' },
  });

  if (!response.ok) {
    throw new Error(`Nominatim reverse geocode failed (${response.status})`);
  }

  const data = (await response.json()) as NominatimResponse;
  const locality = buildNominatimLocality(data.address);
  const area =
    joinArea([locality, data.address?.state]) ||
    data.display_name ||
    '';
  if (!area) {
    throw new Error('Nominatim returned no place name');
  }

  return {
    area,
    displayName: data.display_name || area,
    provider: 'nominatim',
    city: data.address?.city,
    town: data.address?.town,
    village: data.address?.village,
    county: data.address?.county,
    state: data.address?.state,
    country: data.address?.country,
  };
}

// --- BigDataCloud (last resort) ---

type BigDataCloudResponse = {
  city?: string;
  locality?: string;
  principalSubdivision?: string;
  countryName?: string;
  localityInfo?: {
    administrative?: Array<{
      name?: string;
      description?: string;
      order?: number;
    }>;
  };
};

/**
 * BigDataCloud often sets `city` to a major metro (e.g. Miami) while the
 * actual place is in `locality` (e.g. Wellington). Prefer locality.
 * Also scan administrative levels for the most local village/town name.
 */
function pickBigDataCloudLocality(data: BigDataCloudResponse): string {
  const admin = data.localityInfo?.administrative ?? [];
  // Higher order = more local in BDC's scheme; pick village/town-like entries
  const localAdmin = [...admin]
    .filter((a) => a.name)
    .sort((a, b) => (b.order ?? 0) - (a.order ?? 0));

  for (const entry of localAdmin) {
    const desc = (entry.description ?? '').toLowerCase();
    if (
      desc.includes('village') ||
      desc.includes('town') ||
      desc.includes('borough') ||
      desc.includes('hamlet') ||
      desc.includes('census-designated')
    ) {
      return entry.name!;
    }
  }

  // locality is usually the true neighborhood/place; city can be wrong metro
  if (data.locality?.trim()) return data.locality.trim();
  if (data.city?.trim()) return data.city.trim();

  for (const entry of localAdmin) {
    if (entry.name) return entry.name;
  }
  return '';
}

async function reverseGeocodeBigDataCloud(
  lat: number,
  lng: number
): Promise<ReverseGeocodeResult> {
  const url =
    `https://api.bigdatacloud.net/data/reverse-geocode-client` +
    `?latitude=${encodeURIComponent(String(lat))}` +
    `&longitude=${encodeURIComponent(String(lng))}` +
    `&localityLanguage=en`;

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`BigDataCloud reverse geocode failed (${response.status})`);
  }

  const data = (await response.json()) as BigDataCloudResponse;
  const locality = pickBigDataCloudLocality(data);
  const state = data.principalSubdivision || '';
  const country = data.countryName || '';
  const area = joinArea([locality, state]) || country;
  if (!area) {
    throw new Error('BigDataCloud returned no place name');
  }

  return {
    area,
    displayName: joinArea([locality, state, country]) || area,
    provider: 'bigdatacloud',
    city: locality,
    state,
    country,
  };
}

export async function reverseGeocode(
  lat: number,
  lng: number
): Promise<ReverseGeocodeResult> {
  const errors: string[] = [];

  for (const [name, fn] of [
    ['photon', reverseGeocodePhoton],
    ['nominatim', reverseGeocodeNominatim],
    ['bigdatacloud', reverseGeocodeBigDataCloud],
  ] as const) {
    try {
      return await fn(lat, lng);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      errors.push(`${name}: ${message}`);
    }
  }

  throw new Error(
    `All reverse geocoders failed. ${errors.join(' | ')}`
  );
}
