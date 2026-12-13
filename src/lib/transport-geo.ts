export interface GeoPoint {
  lat: number;
  lng: number;
  label: string;
}

export const DIU_DSC_CAMPUS: GeoPoint = {
  lat: 23.8768,
  lng: 90.3204,
  label: "DIU Smart City (DSC), Ashulia",
};

const AREA_COORDS: { keywords: string[]; point: GeoPoint }[] = [
  { keywords: ["ecb", "cantonment", "kalshi"], point: { lat: 23.82258, lng: 90.39343, label: "ECB Chattar" } },
  { keywords: ["dhanmondi", "sobhanbag", "kalabagan"], point: { lat: 23.75755, lng: 90.37542, label: "Dhanmondi / Sobhanbag" } },
  { keywords: ["uttara", "house building", "azampur", "rajlokkhi"], point: { lat: 23.8682, lng: 90.4004, label: "Uttara Rajlokkhi" } },
  { keywords: ["mirpur 10", "mirpur-10"], point: { lat: 23.8071, lng: 90.3686, label: "Mirpur 10" } },
  { keywords: ["mirpur 14", "mirpur-14"], point: { lat: 23.8034, lng: 90.3886, label: "Mirpur 14" } },
  { keywords: ["sony", "mirpur 1", "mirpur-1", "mirpur"], point: { lat: 23.80049, lng: 90.35539, label: "Mirpur 1 / Sony" } },
  { keywords: ["technical", "gabtoli", "kallyanpur"], point: { lat: 23.7812, lng: 90.3514, label: "Technical / Gabtoli" } },
  { keywords: ["baipail", "baipayl"], point: { lat: 23.9475, lng: 90.2683, label: "Baipail" } },
  { keywords: ["nabinagar"], point: { lat: 23.9134, lng: 90.2591, label: "Nabinagar" } },
  { keywords: ["dhamrai"], point: { lat: 23.9108, lng: 90.2148, label: "Dhamrai Bus Stand" } },
  { keywords: ["c&b"], point: { lat: 23.86977, lng: 90.27080, label: "C&B / BPATC" } },
  { keywords: ["savar", "ashulia"], point: { lat: 23.8583, lng: 90.2667, label: "Savar" } },
  { keywords: ["tongi", "abdullahpur", "gazipura"], point: { lat: 23.8794, lng: 90.4005, label: "Tongi / Abdullahpur" } },
  { keywords: ["gazipur", "konabari", "chourasta"], point: { lat: 24.0023, lng: 90.3125, label: "Gazipur / Konabari" } },
  { keywords: ["narayanganj", "jatrabari", "signboard"], point: { lat: 23.6617, lng: 90.4718, label: "Narayanganj / Jatrabari" } },
  { keywords: ["mugha", "mugda"], point: { lat: 23.7322, lng: 90.4316, label: "Mugda Medical College" } },
  { keywords: ["motijheel", "moghbazar", "malibagh", "rampura"], point: { lat: 23.7493, lng: 90.4083, label: "Moghbazar / Motijheel" } },
  { keywords: ["mohammadpur", "shia mosque", "bosila"], point: { lat: 23.7662, lng: 90.3589, label: "Mohammadpur" } },
  { keywords: ["bashundhara", "kuril", "badda", "notun bazar"], point: { lat: 23.8135, lng: 90.4242, label: "Kuril / Bashundhara" } },
  { keywords: ["hemayetpur"], point: { lat: 23.7972, lng: 90.2736, label: "Hemayetpur" } },
];

export function resolveDestinationCoords(
  routeName: string,
  direction: "from_home" | "from_campus"
): GeoPoint {
  if (direction === "from_home") {
    return DIU_DSC_CAMPUS;
  }

  const lower = (routeName || "").toLowerCase();
  for (const entry of AREA_COORDS) {
    if (entry.keywords.some((kw) => lower.includes(kw))) {
      return entry.point;
    }
  }

  return { lat: 23.7808, lng: 90.376, label: routeName || "Dhaka Drop-off" };
}

export function haversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function estimateEtaMinutes(distanceKm: number, speedKmh?: number | null): number {
  if (distanceKm <= 0.15) return 1;
  // Use live speed if realistic for a bus (10-70 km/h), otherwise Dhaka-Ashulia average (~24 km/h)
  const effectiveSpeed =
    typeof speedKmh === "number" && speedKmh >= 10 && speedKmh <= 70
      ? speedKmh
      : 24;
  // Road factor ~1.25x over straight line
  const roadDistance = distanceKm * 1.25;
  return Math.max(1, Math.round((roadDistance / effectiveSpeed) * 60));
}

const BUS_CORRIDORS: { keywords: string[]; points: [number, number][] }[] = [
  {
    keywords: ["ecb", "kalshi"],
    points: [
      [23.82258, 90.39343], // ECB Chattar
      [23.8350, 90.3770],   // Kalshi Mor
      [23.8071, 90.3686],   // Mirpur 10 Circle
      [23.7956, 90.3541],   // Mazar Road / Beribadh
      [23.8688, 90.3534],   // Diabari / Beribadh
    ],
  },
  {
    keywords: ["dhanmondi", "sobhanbag"],
    points: [
      [23.75755, 90.37542], // Sobhanbag
      [23.7745, 90.3659],   // Shyamoli
      [23.7812, 90.3514],   // Technical
      [23.7956, 90.3541],   // Mazar Road / Beribadh
      [23.8688, 90.3534],   // Diabari / Beribadh
    ],
  },
  {
    keywords: ["uttara", "rajlokkhi"],
    points: [
      [23.8682, 90.4004],   // Uttara Rajlokkhi
      [23.8745, 90.4001],   // House Building
      [23.8693, 90.3676],   // Uttara North / Diabari
      [23.8790, 90.3380],   // Birulia / Ashulia Highway
    ],
  },
  {
    keywords: ["tongi", "abdullahpur"],
    points: [
      [23.8915, 90.4023],   // Tongi College Gate
      [23.8794, 90.4005],   // Abdullahpur
      [23.8910, 90.3720],   // Kamarpara / Ashulia Rd
      [23.8790, 90.3380],   // Birulia / Ashulia Rd
    ],
  },
  {
    keywords: ["mirpur", "sony", "technical"],
    points: [
      [23.80049, 90.35539], // Sony / Mirpur 1
      [23.7812, 90.3514],   // Technical
      [23.7956, 90.3541],   // Mazar Road / Beribadh
      [23.8688, 90.3534],   // Diabari / Beribadh
    ],
  },
  {
    keywords: ["savar", "c&b", "baipail", "baipayl", "nabinagar", "dhamrai"],
    points: [
      [23.86977, 90.27080], // C&B / BPATC
      [23.8732, 90.2950],   // Anwar Jang Sarak
    ],
  },
];

/**
 * Returns major bus-accessible highway waypoints ahead of the bus so OSRM
 * routes along main arterial roads rather than narrow residential lanes.
 */
export function getBusCorridorWaypoints(
  routeName: string,
  direction: "from_home" | "from_campus",
  fromLat: number,
  fromLng: number,
  toLat: number,
  toLng: number
): [number, number][] {
  const lower = (routeName || "").toLowerCase();
  const corridor = BUS_CORRIDORS.find((c) => c.keywords.some((kw) => lower.includes(kw)));
  if (!corridor) return [];

  const ordered =
    direction === "from_campus" ? [...corridor.points].reverse() : corridor.points;
  const remainingDist = haversineKm(fromLat, fromLng, toLat, toLng);

  return ordered.filter(([wLat, wLng]) => {
    const distFromBus = haversineKm(fromLat, fromLng, wLat, wLng);
    const distToDest = haversineKm(wLat, wLng, toLat, toLng);
    return distFromBus > 0.45 && distToDest > 0.45 && distToDest < remainingDist - 0.3;
  });
}
