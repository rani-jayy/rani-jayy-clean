import { useState } from "react";
import { 
  useListOrders, 
  useCreateOrder, 
  useListRestaurants, 
  useListDrivers, 
  useUpdateOrderStatus, 
  useAssignDriver,
  getListOrdersQueryKey,
  UpdateOrderStatusBodyStatus
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { OrderStatusBadge } from "@/components/order-status-badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, Plus, MapPin, Phone, User, Store, Navigation } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { useToast } from "@/hooks/use-toast";
import { Textarea } from "@/components/ui/textarea";
import { Trash2 } from "lucide-react";

const createOrderSchema = z.object({
  restaurantId: z.coerce.number().min(1, "Restaurant is required"),
  customerName: z.string().min(2, "Customer name is required"),
  customerPhone: z.string().min(5, "Phone is required"),
  deliveryAddress: z.string().min(5, "Address is required"),
  notes: z.string().optional(),
});

export function Orders() {
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [createOpen, setCreateOpen] = useState(false);

  const { data: orders, isLoading } = useListOrders();
  const { data: restaurants } = useListRestaurants();
  const { data: drivers } = useListDrivers();

  const createOrder = useCreateOrder();
  const updateStatus = useUpdateOrderStatus();
  const assignDriver = useAssignDriver();
  const deleteOrder = async (orderId: string) => {
    const ok = window.confirm("Delete this order?");
    if (!ok) return;
    const response = await fetch(`/api/orders/${orderId}`, { method: "DELETE" });
    if (!response.ok) {
      toast({ title: "Failed to delete order", variant: "destructive" });
      return;
    }
    queryClient.invalidateQueries({ queryKey: getListOrdersQueryKey() });
    toast({ title: "Order deleted" });
  };

  const form = useForm<z.infer<typeof createOrderSchema>>({
    resolver: zodResolver(createOrderSchema),
    defaultValues: {
      customerName: "",
      customerPhone: "",
      deliveryAddress: "",
      notes: "",
    },
  });

  const onSubmit = (values: z.infer<typeof createOrderSchema>) => {
    createOrder.mutate(
      { data: values },
      {
        onSuccess: (createdOrder) => {
          queryClient.invalidateQueries({ queryKey: getListOrdersQueryKey() });
          setCreateOpen(false);
          form.reset();
          const orderId = createdOrder.orderId;
          const trackingUrl = `${window.location.origin}/track?orderId=${encodeURIComponent(orderId)}`;
          navigator.clipboard?.writeText(trackingUrl).catch(() => {});
          toast({
            title: "Order created successfully",
            description: `Tracking link copied: ${trackingUrl}`,
          });
        },
        onError: () => {
          toast({ title: "Failed to create order", variant: "destructive" });
        }
      }
    );
  };

  const handleStatusChange = (orderId: string, newStatus: string) => {
    updateStatus.mutate(
      { orderId, data: { status: newStatus as UpdateOrderStatusBodyStatus } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListOrdersQueryKey() });
          toast({ title: "Status updated" });
        }
      }
    );
  };

  const handleDriverAssign = (orderId: string, driverId: string) => {
    assignDriver.mutate(
      { orderId, data: { driverId: parseInt(driverId, 10) } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListOrdersQueryKey() });
          toast({ title: "Driver assigned" });
        }
      }
    );
  };

  const openTracking = (orderId: string) => {
    window.open(`/track?orderId=${encodeURIComponent(orderId)}`, "_blank", "noopener,noreferrer");
  };

  const filteredOrders = orders?.filter(o => {
    if (statusFilter !== "all" && o.status !== statusFilter) return false;
    if (search && !o.orderId.toLowerCase().includes(search.toLowerCase()) && 
        !o.customerName.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });
  const visibleOrders = filteredOrders ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Orders</h1>
          <p className="text-muted-foreground">Create a live order, get its number, and track it instantly in web and mobile.</p>
        </div>
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogTrigger asChild>
            <Button className="bg-primary text-primary-foreground hover:bg-primary/90">
              <Plus className="h-4 w-4 mr-2" />
              New Order
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>Create Live Order</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="restaurantId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Restaurant</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value?.toString()}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select restaurant" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {restaurants?.map((r) => (
                            <SelectItem key={r.id} value={r.id.toString()}>
                              {r.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="customerName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Customer Name</FormLabel>
                      <FormControl>
                        <Input placeholder="Customer name" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="customerPhone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Customer Phone</FormLabel>
                      <FormControl>
                        <Input placeholder="Phone number" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="deliveryAddress"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Delivery Address</FormLabel>
                      <FormControl>
                        <Input placeholder="Delivery address" {...field} dir="auto" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="notes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Notes (Optional)</FormLabel>
                      <FormControl>
                        <Textarea placeholder="Delivery notes" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="flex justify-end pt-4">
                  <Button type="submit" disabled={createOrder.isPending}>
                    {createOrder.isPending ? "Creating..." : "Create Order"}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="bg-card border-border shadow-sm">
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search orders"
                className="pl-9 bg-background"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[180px] bg-background">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="assigned">Assigned</SelectItem>
                <SelectItem value="in_transit">In Transit</SelectItem>
                <SelectItem value="delivered">Delivered</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-4">
        {isLoading ? (
          Array(5).fill(0).map((_, i) => (
            <Card key={i} className="bg-card border-border p-4">
              <div className="flex flex-col gap-4">
                <Skeleton className="h-6 w-1/4" />
                <Skeleton className="h-4 w-3/4" />
              </div>
            </Card>
          ))
        ) : visibleOrders.length === 0 ? (
          <Card className="bg-card border-dashed">
            <CardContent className="flex flex-col items-center justify-center p-12 text-center">
              <div className="rounded-full bg-secondary p-3 mb-4">
                <Search className="h-6 w-6 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-medium text-foreground">No orders found</h3>
              <p className="text-sm text-muted-foreground mt-1 max-w-sm">No live orders yet.</p>
            </CardContent>
          </Card>
        ) : (
          visibleOrders.map((order) => (
            <Card key={order.id} className="bg-card border-border hover:border-primary/50 transition-colors">
              <CardContent className="p-4 sm:p-6">
                <div className="flex flex-col lg:flex-row gap-6">
                  {/* Order Info */}
                  <div className="flex-1 space-y-4">
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-bold text-lg text-foreground tracking-tight">{order.orderId}</h3>
                          <OrderStatusBadge status={order.status} />
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {new Date(order.createdAt).toLocaleString()}
                        </p>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-3 gap-x-6">
                      <div className="flex items-start gap-2">
                        <Store className="h-4 w-4 mt-0.5 text-muted-foreground" />
                        <div>
                          <p className="text-xs font-medium text-muted-foreground">Restaurant</p>
                          <p className="text-sm font-medium text-foreground">{order.restaurant?.name || "Unknown"}</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-2">
                        <User className="h-4 w-4 mt-0.5 text-muted-foreground" />
                        <div>
                          <p className="text-xs font-medium text-muted-foreground">Customer</p>
                          <p className="text-sm font-medium text-foreground">{order.customerName}</p>
                          <p className="text-xs text-muted-foreground">{order.customerPhone}</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-2 sm:col-span-2">
                        <MapPin className="h-4 w-4 mt-0.5 text-muted-foreground" />
                        <div className="w-full">
                          <p className="text-xs font-medium text-muted-foreground">Delivery Address</p>
                          <p className="text-sm font-medium text-foreground" dir="auto">{order.deliveryAddress}</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="w-full lg:w-64 flex flex-col justify-center space-y-3 lg:pl-6 lg:border-l border-border">
                    <div className="space-y-1.5">
                      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Status</p>
                      <Select 
                        value={order.status} 
                        onValueChange={(val) => handleStatusChange(order.orderId, val)}
                      >
                        <SelectTrigger className="w-full bg-background h-9">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="pending">Pending</SelectItem>
                          <SelectItem value="assigned">Assigned</SelectItem>
                          <SelectItem value="in_transit">In Transit</SelectItem>
                          <SelectItem value="delivered">Delivered</SelectItem>
                          <SelectItem value="cancelled">Cancelled</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div className="space-y-1.5">
                      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Driver</p>
                      <Select 
                        value={order.driverId?.toString() || "unassigned"} 
                        onValueChange={(val) => {
                          if (val !== "unassigned") handleDriverAssign(order.orderId, val);
                        }}
                      >
                        <SelectTrigger className="w-full bg-background h-9">
                          <SelectValue placeholder="Driver" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="unassigned" disabled>Assign a driver...</SelectItem>
                          {drivers?.map(d => (
                            <SelectItem key={d.id} value={d.id.toString()}>
                              {d.name} {d.isActive ? "🟢" : "⚫"}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => openTracking(order.orderId)}
                      className="w-full"
                    >
                      <Navigation className="h-4 w-4 mr-2" />
                      Track Order
                    </Button>
                    <Button
                      type="button"
                      variant="destructive"
                      onClick={() => deleteOrder(order.orderId)}
                      className="w-full"
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      Delete
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}