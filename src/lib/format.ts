export function formatRupees(paise: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
  }).format(paise / 100);
}

export function formatIstDate(value: Date | string): string {
  const parts = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).formatToParts(new Date(value));
  const part = (type: Intl.DateTimeFormatPartTypes): string => {
    const value = parts.find((entry) => entry.type === type)?.value;
    if (!value) throw new Error(`Missing ${type} in formatted IST timestamp.`);
    return value;
  };
  return `${part("weekday")}, ${part("day")} ${part("month")} ${part("year")}, ${part("hour")}:${part("minute")} ${part("dayPeriod").toUpperCase()} IST`;
}

export function billId(orderId: number, createdAt: Date | string): string {
  const year = new Intl.DateTimeFormat("en", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
  }).format(new Date(createdAt));
  return `#PSG-${year}-${String(orderId).padStart(4, "0")}`;
}

export function buildUpiUri(totalPaise: number, upiId: string): string {
  const amount = (totalPaise / 100).toFixed(2);
  const payee = encodeURIComponent(upiId).replace(/%40/gi, "@");
  return `upi://pay?pa=${payee}&pn=${encodeURIComponent("PSG iTech Stationary Store")}&am=${amount}&cu=INR`;
}
