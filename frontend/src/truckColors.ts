import type { CSSProperties } from 'react';

const truckPalette = [
  '#5b8cff',
  '#9b5cff',
  '#20c997',
  '#f0b429',
  '#ff7a59',
  '#46c2ff',
  '#d46bff',
  '#7bd88f',
  '#ff5c9a',
  '#7cdbd5',
  '#b7e35f',
  '#ff9f43',
];

type TruckColorSource = {
  id?: number | null;
  truck_id?: number | null;
  vin_number?: string | null;
  license_plate?: string | null;
};

function hashValue(value: string) {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) >>> 0;
  }
  return hash;
}

export function getTruckColor(source: TruckColorSource | number | null | undefined) {
  const stableValue = typeof source === 'number'
    ? String(source)
    : String(source?.vin_number ?? source?.license_plate ?? source?.truck_id ?? source?.id ?? 'truck');
  return truckPalette[hashValue(stableValue) % truckPalette.length];
}

export function truckColorStyle(source: TruckColorSource | number | null | undefined): CSSProperties {
  return { '--truck-color': getTruckColor(source) } as CSSProperties;
}
