import { money, unitLabel } from "@/lib/format";

export default function ProductSpecs({ listing }) {
  const rows = [
    ["Category", listing.category_name],
    ["Bale weight", listing.bale_weight_kg ? `${listing.bale_weight_kg} kg` : "Sold loose / by weight"],
    ["Price", `${money(listing.unit_price)} per ${unitLabel(listing.unit)}`],
    [
      "Wholesale price",
      listing.wholesale_price
        ? `${money(listing.wholesale_price)} per ${unitLabel(listing.unit)} from ${listing.wholesale_min_qty}`
        : "Not offered",
    ],
    ["Minimum order", `${listing.min_order_quantity} ${unitLabel(listing.unit, listing.min_order_quantity)}`],
    ["Available quantity", `${Number(listing.quantity_available || 0).toLocaleString("en-PK")} ${unitLabel(listing.unit, listing.quantity_available)}`],
    ["Packaging", listing.packaging_type || "—"],
    ["Packaging details", listing.packaging_details || "—"],
    ["Moisture / quality", listing.moisture_level || "—"],
    ["Location", [listing.city, listing.district, listing.province].filter(Boolean).join(", ")],
    ["Delivery", listing.delivery_available ? "Seller arranges delivery" : "Pickup only"],
    ["Transport notes", listing.transport_notes || "—"],
    ["Export", listing.export_available ? "Export-ready — bulk enquiries welcome" : "Domestic sale only"],
  ];

  return (
    <div className="overflow-hidden rounded-2xl border border-border/70">
      <table className="w-full text-sm">
        <tbody>
          {rows.map(([label, value], i) => (
            <tr key={label} className={i % 2 ? "bg-secondary/30" : "bg-card"}>
              <th className="w-1/3 px-4 py-3 text-left align-top font-normal text-muted-foreground">
                {label}
              </th>
              <td className="px-4 py-3 align-top text-foreground/90">{value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}