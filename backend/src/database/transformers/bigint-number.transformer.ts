import { ValueTransformer } from 'typeorm';

export const bigintNumberTransformer: ValueTransformer = {
  // number -> DB
  to: (value?: number | null): string | null | undefined =>
    value === null || value === undefined ? value : String(value),

  // DB (pg trả bigint dạng string) -> number
  from: (value?: string | null): number | null | undefined => {
    if (value === null || value === undefined) return value;
    const num = Number(value);
    if (!Number.isSafeInteger(num)) {
      throw new RangeError(`bigint value ${value} vượt quá giới hạn an toàn của number`);
    }
    return num;
  },
};
