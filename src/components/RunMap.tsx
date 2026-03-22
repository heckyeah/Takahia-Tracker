"use client";

import { useEffect, useMemo, useRef } from "react";
import Map, { Layer, Source } from "react-map-gl/maplibre";
import type { MapRef } from "react-map-gl/maplibre";
import "maplibre-gl/dist/maplibre-gl.css";

const MAP_STYLE = {
  version: 8 as const,
  name: "CartoDark",
  sources: {
    carto: {
      type: "raster" as const,
      tiles: [
        "https://a.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png",
        "https://b.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png",
        "https://c.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png",
      ],
      tileSize: 256,
      attribution: "© OpenStreetMap © CARTO",
    },
  },
  layers: [
    {
      id: "carto",
      type: "raster" as const,
      source: "carto",
      minzoom: 0,
      maxzoom: 22,
    },
  ],
};

type RunMapProps = {
  coordinates: number[][];
  followLatest?: boolean;
  className?: string;
};

export function RunMap({
  coordinates,
  followLatest = false,
  className = "",
}: RunMapProps) {
  const mapRef = useRef<MapRef>(null);

  const lineData = useMemo(
    () =>
      ({
        type: "Feature" as const,
        properties: {},
        geometry: {
          type: "LineString" as const,
          coordinates:
            coordinates.length >= 2
              ? coordinates
              : coordinates.length === 1
                ? [coordinates[0], coordinates[0]]
                : [],
        },
      }) as const,
    [coordinates],
  );

  const last = coordinates[coordinates.length - 1];
  const first = coordinates[0];

  useEffect(() => {
    if (!mapRef.current || coordinates.length === 0) return;
    const map = mapRef.current;
    if (followLatest && last) {
      map.easeTo({
        center: [last[0]!, last[1]!],
        zoom: Math.max(map.getZoom(), 15),
        duration: 500,
      });
      return;
    }
    if (coordinates.length < 2) return;
    const lngs = coordinates.map((c) => c[0]!);
    const lats = coordinates.map((c) => c[1]!);
    const minLng = Math.min(...lngs);
    const maxLng = Math.max(...lngs);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    map.fitBounds(
      [
        [minLng, minLat],
        [maxLng, maxLat],
      ],
      { padding: 48, duration: 400, maxZoom: 17 },
    );
  }, [coordinates, followLatest, last]);

  const initialViewState = useMemo(() => {
    if (last) {
      return {
        longitude: last[0]!,
        latitude: last[1]!,
        zoom: coordinates.length >= 2 ? 14 : 15,
      };
    }
    if (first) {
      return {
        longitude: first[0]!,
        latitude: first[1]!,
        zoom: 14,
      };
    }
    return { longitude: 174.7633, latitude: -36.8485, zoom: 12 };
  }, [last, first, coordinates.length]);

  return (
    <div className={`relative min-h-[200px] overflow-hidden rounded-2xl ${className}`}>
      <Map
        ref={mapRef}
        initialViewState={initialViewState}
        style={{ width: "100%", height: "100%", minHeight: "inherit" }}
        mapStyle={MAP_STYLE as unknown as string}
      >
        {coordinates.length >= 1 && (
          <Source id="route" type="geojson" data={lineData}>
            <Layer
              id="route-line"
              type="line"
              paint={{
                "line-color": "#ff5c33",
                "line-width": 5,
                "line-opacity": 0.95,
              }}
            />
          </Source>
        )}
      </Map>
    </div>
  );
}
