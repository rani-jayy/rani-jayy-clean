import { useState } from "react";
import { 
  useListDrivers, 
  useCreateDriver, 
  getListDriversQueryKey 
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, User, Phone, MapPin, Copy, Check, Shield, Clock, Trash2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";

const createDriverSchema = z.object({
  name: z.string().min(2, "Name is required"),
  phone: z.string().min(6, "Phone is required"),
});

interface NewDriverResult {
  id: number;
  name: string;
  phone: string | null;
  pin: string;
}

function PinDisplay({ driver }: { driver: NewDriverResult }) {
  const [copied, setCopied] = useState(false);

  const copy = () => {
    navigator.clipboard.writeText(driver.pin);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="rounded-xl bg-primary/10 border border-primary/30 p-5 space-y-3">
      <div className="flex items-center gap-2 text-primary font-semibold">
        <Shield className="h-4 w-4" />
        Driver PIN — Save this now!
      </div>
      <p className="text-sm text-muted-foreground">
        Share this PIN with <span className="font-medium text-foreground">{driver.name}</span>. They will need it to log in to the Driver App along with their phone number.
      </p>
      <div className="flex items-center gap-3 bg-background rounded-lg p-3 border border-border">
        <span className="font-mono text-3xl font-black text-foreground tracking-[0.3em] flex-1">{driver.pin}</span>
        <button onClick={copy} className="p-2 rounded-md hover:bg-secondary transition-colors text-muted-foreground hover:text-foreground">
          {copied ? <Check className="h-4 w-4 text-green-400" /> : <Copy className="h-4 w-4" />}
        </button>
      </div>
      <p className="text-xs text-destructive font-medium">⚠️ This PIN will not be shown again.</p>
    </div>
  );
}

function DriverLastSeen({ lastSeenAt }: { lastSeenAt: string | null }) {
  if (!lastSeenAt) return <span className="text-xs text-muted-foreground">Never connected</span>;

  const diff = Date.now() - new Date(lastSeenAt).getTime();
  const mins = Math.floor(diff / 60000);
  const isOffline = mins > 5;

  let label = "";
  if (mins < 1) label = "Just now";
  else if (mins < 60) label = `${mins}m ago`;
  else label = `${Math.floor(mins / 60)}h ago`;

  return (
    <span className={`text-xs flex items-center gap-1 ${isOffline ? "text-muted-foreground" : "text-green-400"}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${isOffline ? "bg-muted-foreground" : "bg-green-400"}`} />
      {label}
    </span>
  );
}

export function Drivers() {
  const { data: drivers, isLoading } = useListDrivers();
  const createDriver = useCreateDriver();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [createOpen, setCreateOpen] = useState(false);
  const [newDriver, setNewDriver] = useState<NewDriverResult | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const handleDelete = async (id: number) => {
    setDeletingId(id);
    try {
      const res = await fetch(`/api/drivers/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("فشل الحذف");
      queryClient.invalidateQueries({ queryKey: getListDriversQueryKey() });
      toast({ title: "تم حذف السائق بنجاح" });
    } catch {
      toast({ title: "فشل حذف السائق", variant: "destructive" });
    } finally {
      setDeletingId(null);
      setConfirmDeleteId(null);
    }
  };

  const form = useForm<z.infer<typeof createDriverSchema>>({
    resolver: zodResolver(createDriverSchema),
    defaultValues: { name: "", phone: "" },
  });

  const onSubmit = (values: z.infer<typeof createDriverSchema>) => {
    createDriver.mutate(
      { data: values },
      {
        onSuccess: (data) => {
          queryClient.invalidateQueries({ queryKey: getListDriversQueryKey() });
          form.reset();
          setNewDriver(data as unknown as NewDriverResult);
        },
        onError: () => {
          toast({ title: "Failed to create driver", variant: "destructive" });
        }
      }
    );
  };

  const handleClose = () => {
    setCreateOpen(false);
    setNewDriver(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Drivers</h1>
          <p className="text-muted-foreground">Manage your delivery fleet. Each driver gets a secure PIN.</p>
        </div>
        <Dialog open={createOpen} onOpenChange={(open) => { if (!open) handleClose(); else setCreateOpen(true); }}>
          <DialogTrigger asChild>
            <Button className="bg-primary text-primary-foreground hover:bg-primary/90">
              <Plus className="h-4 w-4 mr-2" />
              Add Driver
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>Add New Driver</DialogTitle>
              <DialogDescription>A 6-digit PIN will be auto-generated for the driver to log in.</DialogDescription>
            </DialogHeader>

            {newDriver ? (
              <div className="space-y-4">
                <PinDisplay driver={newDriver} />
                <Button onClick={handleClose} className="w-full">Done</Button>
              </div>
            ) : (
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Full Name</FormLabel>
                        <FormControl>
                          <Input placeholder="Driver name" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="phone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Phone Number</FormLabel>
                        <FormControl>
                          <Input placeholder="Phone number" {...field} type="tel" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="flex justify-end pt-2">
                    <Button type="submit" disabled={createDriver.isPending}>
                      {createDriver.isPending ? "Adding..." : "Add Driver & Generate PIN"}
                    </Button>
                  </div>
                </form>
              </Form>
            )}
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {isLoading ? (
          Array(6).fill(0).map((_, i) => (
            <Card key={i} className="bg-card border-border">
              <CardContent className="p-6 flex items-center gap-4">
                <Skeleton className="h-12 w-12 rounded-full" />
                <div className="space-y-2 flex-1">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-3 w-16" />
                </div>
              </CardContent>
            </Card>
          ))
        ) : drivers?.length === 0 ? (
          <div className="col-span-full text-center py-12 text-muted-foreground">
            No drivers found. Add your first driver to get started.
          </div>
        ) : (
          drivers?.map((driver) => {
            const lastSeenMs = driver.lastSeenAt ? Date.now() - new Date(driver.lastSeenAt).getTime() : null;
            const isOnline = lastSeenMs !== null && lastSeenMs < 2 * 60 * 1000;

            return (
              <Card key={driver.id} className="bg-card border-border overflow-hidden group">
                <div className={`h-1 w-full ${isOnline ? "bg-green-500" : "bg-secondary"}`} />
                <CardContent className="p-5">
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex items-center gap-3">
                      <div className="relative">
                        <div className="h-10 w-10 rounded-full bg-secondary flex items-center justify-center">
                          <User className="h-5 w-5 text-muted-foreground" />
                        </div>
                        {isOnline && (
                          <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full bg-green-500 border-2 border-card" />
                        )}
                      </div>
                      <div>
                        <h3 className="font-bold text-foreground">{driver.name}</h3>
                        <div className="flex items-center text-xs text-muted-foreground mt-0.5">
                          <Phone className="h-3 w-3 mr-1" />
                          {driver.phone || "No phone"}
                        </div>
                      </div>
                    </div>
                    {driver.isActive ? (
                      <Badge className="bg-green-500/10 text-green-500 hover:bg-green-500/20 border-green-500/20">Active</Badge>
                    ) : (
                      <Badge variant="outline" className="text-muted-foreground border-border">Inactive</Badge>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-border text-xs">
                    <div className="flex items-center gap-1 text-muted-foreground">
                      <Clock className="h-3 w-3" />
                      <DriverLastSeen lastSeenAt={driver.lastSeenAt?.toString() ?? null} />
                    </div>
                    {isOnline && (
                      <div className="flex items-center gap-1 text-green-400">
                        <MapPin className="h-3 w-3" />
                        <span>Live tracking</span>
                      </div>
                    )}
                  </div>

                  {/* Delete row */}
                  {confirmDeleteId === driver.id ? (
                    <div className="flex items-center gap-2 pt-3 border-t border-border mt-1">
                      <span className="text-xs text-destructive flex-1">حذف هذا السائق؟</span>
                      <button
                        onClick={() => setConfirmDeleteId(null)}
                        className="text-xs text-muted-foreground hover:text-foreground px-2 py-1 rounded"
                      >
                        إلغاء
                      </button>
                      <button
                        onClick={() => handleDelete(driver.id)}
                        disabled={deletingId === driver.id}
                        className="text-xs text-white bg-destructive hover:bg-destructive/90 px-3 py-1 rounded-md disabled:opacity-50"
                      >
                        {deletingId === driver.id ? "..." : "نعم، احذف"}
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => setConfirmDeleteId(driver.id)}
                      className="mt-2 w-full flex items-center justify-center gap-1.5 text-xs text-muted-foreground hover:text-destructive hover:bg-destructive/10 py-1.5 rounded-lg transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      حذف السائق
                    </button>
                  )}
                </CardContent>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
