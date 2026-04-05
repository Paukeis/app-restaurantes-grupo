export function getCurrentPeriod(date = new Date()) {
  return {
    year: date.getFullYear(),
    month: date.getMonth() + 1,
  };
}

export function getMonthLabel(month: number) {
  return new Intl.DateTimeFormat("es-CO", { month: "long" }).format(
    new Date(2026, month - 1, 1),
  );
}
