const TIME_ZONE = "Europe/Stockholm";

const yearMonthFormat = new Intl.DateTimeFormat("sv-SE", {
  year: "numeric",
  month: "2-digit",
  timeZone: TIME_ZONE,
});

const monthNameFormat = new Intl.DateTimeFormat("sv-SE", {
  month: "long",
  timeZone: TIME_ZONE,
});

export type MonthGroup<T> = {
  /** ÅÅÅÅ-MM, unik per månad. */
  key: string;
  /** Månadens namn med stor bokstav, t.ex. "December". */
  label: string;
  items: T[];
};

export type YearGroup<T> = {
  year: string;
  count: number;
  months: MonthGroup<T>[];
};

/**
 * Grupperar på år och månad i svensk tid. Ordningen i listan behålls, så en
 * lista sorterad nyast först ger år och månader nyast först.
 */
export function groupByYearAndMonth<T>(
  items: T[],
  dateOf: (item: T) => Date,
): YearGroup<T>[] {
  const years: YearGroup<T>[] = [];

  for (const item of items) {
    const date = dateOf(item);
    const parts = yearMonthFormat.formatToParts(date);
    const year = parts.find((part) => part.type === "year")?.value ?? "";
    const month = parts.find((part) => part.type === "month")?.value ?? "";
    const key = `${year}-${month}`;

    let yearGroup = years.find((group) => group.year === year);
    if (!yearGroup) {
      yearGroup = { year, count: 0, months: [] };
      years.push(yearGroup);
    }
    yearGroup.count += 1;

    let monthGroup = yearGroup.months.find((group) => group.key === key);
    if (!monthGroup) {
      const name = monthNameFormat.format(date);
      monthGroup = {
        key,
        label: name.charAt(0).toUpperCase() + name.slice(1),
        items: [],
      };
      yearGroup.months.push(monthGroup);
    }
    monthGroup.items.push(item);
  }

  return years;
}
