export function getLocalTodayIso(now = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getLocalYearMonth(now = new Date()): string {
  return getLocalTodayIso(now).slice(0, 7);
}

export function getPreviousYearMonth(yearMonth: string): string {
  const [yearPart, monthPart] = yearMonth.split("-");
  const year = Number(yearPart);
  const month = Number(monthPart);
  if (!Number.isFinite(year) || !Number.isFinite(month)) {
    return yearMonth;
  }
  const date = new Date(year, month - 2, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

export function getRecentMonthKeys(
  count: number,
  now = new Date(),
): { key: string; label: string }[] {
  const formatter = new Intl.DateTimeFormat("id-ID", { month: "short" });
  const months: { key: string; label: string }[] = [];
  for (let offset = count - 1; offset >= 0; offset -= 1) {
    const date = new Date(now.getFullYear(), now.getMonth() - offset, 1);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    months.push({ key, label: formatter.format(date) });
  }
  return months;
}

export function formatMonthYearLabel(now = new Date()): string {
  return new Intl.DateTimeFormat("id-ID", {
    month: "long",
    year: "numeric",
  }).format(now);
}

export function formatYearMonthLabel(yearMonth: string): string {
  const [yearPart, monthPart] = yearMonth.split("-");
  const year = Number(yearPart);
  const month = Number(monthPart);
  if (!Number.isFinite(year) || !Number.isFinite(month)) {
    return yearMonth;
  }
  return formatMonthYearLabel(new Date(year, month - 1, 1));
}

export function getRecentYearMonthOptions(
  count: number,
  now = new Date(),
): { key: string; label: string }[] {
  const options: { key: string; label: string }[] = [];
  for (let offset = 0; offset < count; offset += 1) {
    const date = new Date(now.getFullYear(), now.getMonth() - offset, 1);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    options.push({ key, label: formatMonthYearLabel(date) });
  }
  return options;
}
