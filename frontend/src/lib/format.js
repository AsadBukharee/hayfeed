export const PROVINCES = [
  "Punjab",
  "Sindh",
  "Khyber Pakhtunkhwa",
  "Balochistan",
  "Islamabad Capital Territory",
  "Azad Kashmir",
  "Gilgit-Baltistan",
];

export const money = (value) =>
  `Rs ${Number(value || 0).toLocaleString("en-PK", { maximumFractionDigits: 0 })}`;

export const unitLabel = (unit, qty = 1) => {
  if (unit === "kg") return "kg";
  if (unit === "ton") return qty === 1 ? "ton" : "tons";
  return qty === 1 ? "bale" : "bales";
};

export const dateLabel = (value) => {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" });
};

export const dateTimeLabel = (value) => {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Karachi",
  });
};

export const digits = (value) => (value || "").replace(/[^0-9]/g, "");

export const whatsappLink = (phone, text) =>
  `https://wa.me/${digits(phone)}?text=${encodeURIComponent(text || "")}`;

export const statusTone = {
  active: "bg-primary/10 text-primary border-primary/25",
  pending: "bg-amber-500/10 text-amber-800 border-amber-500/30",
  pending_payment: "bg-amber-500/10 text-amber-800 border-amber-500/30",
  paused: "bg-muted text-muted-foreground border-border",
  rejected: "bg-red-500/10 text-red-700 border-red-500/30",
  sold_out: "bg-muted text-muted-foreground border-border",
  confirmed: "bg-blue-500/10 text-blue-800 border-blue-500/30",
  preparing: "bg-blue-500/10 text-blue-800 border-blue-500/30",
  shipped: "bg-indigo-500/10 text-indigo-800 border-indigo-500/30",
  delivered: "bg-primary/10 text-primary border-primary/25",
  cancelled: "bg-muted text-muted-foreground border-border",
  return_requested: "bg-amber-500/10 text-amber-800 border-amber-500/30",
  returned: "bg-red-500/10 text-red-700 border-red-500/30",
  verified: "bg-primary/10 text-primary border-primary/25",
  unverified: "bg-muted text-muted-foreground border-border",
  expired: "bg-red-500/10 text-red-700 border-red-500/30",
  trial: "bg-blue-500/10 text-blue-800 border-blue-500/30",
  new: "bg-amber-500/10 text-amber-800 border-amber-500/30",
  responded: "bg-blue-500/10 text-blue-800 border-blue-500/30",
  closed: "bg-primary/10 text-primary border-primary/25",
};

export const prettyStatus = (value) =>
  (value || "")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());