export type Place = { country: string | null; city: string | null };

/** Vercel adds these headers to every request, elsewhere they are missing. The city is URL-encoded */
export function readPlace(headers: Pick<Headers, "get">): Place {
  const country = headers.get("x-vercel-ip-country");
  let city = headers.get("x-vercel-ip-city");
  try { city = city && decodeURIComponent(city); } catch { city = null; }
  return { country: country && /^[A-Z]{2}$/.test(country) ? country : null, city: city?.slice(0, 80) || null };
}

const COUNTRIES = new Intl.DisplayNames("en", { type: "region" });

/** Visits (not pages) per place, most first. Visits from before places were recorded are left out */
export function countPlaces(rows: (Place & { session_id: string })[]) {
  const visits = new Map<string, Set<string>>();
  for (const { country, city, session_id } of rows) {
    if (!country) continue;
    const place = [city, COUNTRIES.of(country)].filter(Boolean).join(", ");
    visits.set(place, (visits.get(place) ?? new Set()).add(session_id));
  }
  return [...visits].map(([place, ids]) => ({ place, count: ids.size })).sort((a, b) => b.count - a.count);
}
