import type { ValueTransformer } from 'typeorm';

// Mengonversi kolom DECIMAL PostgreSQL (yang dikembalikan driver pg sebagai string) menjadi number
export class DecimalTransformer implements ValueTransformer {
  to(value?: number | null): number | null | undefined {
    return value;
  }

  from(value?: string | number | null): number | null | undefined {
    if (value === null || value === undefined) {
      return value;
    }
    const parsed = Number(value);
    return Number.isNaN(parsed) ? 0 : parsed;
  }
}
