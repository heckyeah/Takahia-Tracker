export type RunRoute = {
  type: "LineString";
  coordinates: number[][];
};

export type RunRow = {
  id: string;
  user_id: string;
  started_at: string;
  ended_at: string;
  duration_seconds: number;
  distance_meters: number;
  average_pace_seconds_per_km: number | null;
  elevation_gain_meters: number;
  average_cadence: number | null;
  route: RunRoute;
  created_at: string;
  updated_at: string;
};

export type TrackPoint = {
  lng: number;
  lat: number;
  altitude: number | null;
  t: number;
};
