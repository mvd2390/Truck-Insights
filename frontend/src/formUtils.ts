export function cleanText(value: string): string | null {
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function optionalNumber(value: string): number | null {
  if (value.trim() === '') return null;
  return Number(value);
}

export function requiredNumber(value: string): number {
  if (value.trim() === '') return 0;
  return Number(value);
}

export function optionalDate(value: string): string | null {
  return value.trim() === '' ? null : value;
}

export function numberToInput(value: number | null | undefined): string {
  return value === null || value === undefined ? '' : String(value);
}

export function textToInput(value: string | null | undefined): string {
  return value ?? '';
}
