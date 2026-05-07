import { Badge } from "@/components/ui/badge";

export function OrderStatusBadge({ status }: { status: string }) {
  let colorClass = "bg-gray-500 hover:bg-gray-600";
  if (status === "assigned") colorClass = "bg-blue-500 hover:bg-blue-600";
  if (status === "in_transit") colorClass = "bg-orange-500 hover:bg-orange-600 text-white";
  if (status === "delivered") colorClass = "bg-green-600 hover:bg-green-700";
  if (status === "cancelled") colorClass = "bg-red-500 hover:bg-red-600";

  const labels: Record<string, string> = {
    pending: "Pending",
    assigned: "Assigned",
    in_transit: "In Transit",
    delivered: "Delivered",
    cancelled: "Cancelled",
  };

  return (
    <Badge className={`${colorClass} text-white font-medium border-0`}>
      {labels[status] || status}
    </Badge>
  );
}