const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const ISO_DATE_WITH_OFFSET_PATTERN =
  /^(\d{4}-\d{2}-\d{2})(?:T.*?(Z|[+-]\d{2}:?\d{2}))?$/i;

const DAY_IN_MS = 24 * 60 * 60 * 1000;

export interface ResolvedBookingDateRange {
  from?: Date;
  to?: Date;
}

function getDayBounds(raw: string): { start: Date; nextDay: Date } {
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) {
    return { start: parsed, nextDay: parsed };
  }

  const match = ISO_DATE_WITH_OFFSET_PATTERN.exec(raw);

  if (match && (DATE_ONLY_PATTERN.test(raw) || match[2])) {
    const datePart = match[1];
    const rawOffset = match[2] ?? 'Z';
    const normalizedOffset =
      rawOffset.toUpperCase() === 'Z' || rawOffset.includes(':')
        ? rawOffset.toUpperCase()
        : `${rawOffset.slice(0, 3)}:${rawOffset.slice(3)}`;

    const start = new Date(`${datePart}T00:00:00.000${normalizedOffset}`);
    const nextDay = new Date(start.getTime() + DAY_IN_MS);
    return { start, nextDay };
  }

  const start = new Date(
    parsed.getFullYear(),
    parsed.getMonth(),
    parsed.getDate(),
  );
  const nextDay = new Date(
    parsed.getFullYear(),
    parsed.getMonth(),
    parsed.getDate() + 1,
  );
  return { start, nextDay };
}

/**
 * Normalizes `from` / `to` ISO 8601 strings to calendar-day bounds:
 * - `from`: inclusive start of day (`>= 00:00:00.000`)
 * - `to`: exclusive start of the next day (`< nextDay 00:00:00.000`)
 */
export function resolveBookingDateRange(
  from?: string,
  to?: string,
): ResolvedBookingDateRange {
  return {
    from: from ? getDayBounds(from).start : undefined,
    to: to ? getDayBounds(to).nextDay : undefined,
  };
}
