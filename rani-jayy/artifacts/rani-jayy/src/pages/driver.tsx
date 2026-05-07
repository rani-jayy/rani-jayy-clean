import { useState, useEffect, useRef } from "react";
import { useLocation } from "wouter";
import { useUpdateDriverLocation, useTrackOrder, useUpdateOrderStatus, getTrackOrderQueryKey } from "@workspace/api-client-react";
import { useAuth } from "@/contexts/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Navigation, Radio, MapPin, AlertCircle, CheckCircle2, Wifi, WifiOff, LogOut, Package } from "lucide-react";

export function DriverApp() {
  const { driver, logoutDriver } = useAuth();
  const [, navigate] = useLocation();

  const [orderId, setOrderId] = useState("");
  const [activeOrderId, setActiveOrderId] = useState<string | null>(null);
  const [isTracking, setIsTracking] = useState(false);
  const [currentPos, setCurrentPos] = useState<{ lat: number; lng: number } | null>(null);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [updateCount, setUpdateCount] = useState(0);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const watchIdRef = useRef<number | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const updateLocation = useUpdateDriverLocation();
  const updateStatus = useUpdateOrderStatus();

  const { data: orderData, refetch: refetchOrder } = useTrackOrder(
    activeOrderId ?? "",
    { query: { enabled: !!activeOrderId, queryKey: getTrackOrderQueryKey(activeOrderId ?? ""), refetchInterval: 8000 } }
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  const sendLocation = (lat: number, lng: number) => {
    if (!activeOrderId) return;
    updateLocation.mutate(
      { data: { orderId: activeOrderId, driverId: driver?.id ?? undefined, lat, lng } },
      { onSuccess: () => setUpdateCount(c => c + 1) }
    );
  };

  const startTracking = () => {
    const id = orderId.trim().toUpperCase();
    if (!id) return;
    setActiveOrderId(id);
    setGpsError(null);
    setIsTracking(true);
    setUpdateCount(0);

    if (!navigator.geolocation) {
      setGpsError("GPS غير متاح على هذا الجهاز");
      setIsTracking(false);
      return;
    }

    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        setCurrentPos({ lat: latitude, lng: longitude });
        setGpsError(null);
      },
      (err) => {
        setGpsError(`خطأ GPS: ${err.message}`);
      },
      { enableHighAccuracy: true, maximumAge: 3000 }
    );

    intervalRef.current = setInterval(() => {
      navigator.geolocation.getCurrentPosition(
        (pos) => sendLocation(pos.coords.latitude, pos.coords.longitude),
        () => {}
      );
    }, 5000);

    updateStatus.mutate(
      { orderId: id, data: { status: "in_transit" } },
      { onSuccess: () => refetchOrder() }
    );
  };

  const markDelivered = () => {
    if (!activeOrderId) return;
    updateStatus.mutate(
      { orderId: activeOrderId, data: { status: "delivered" } },
      {
        onSuccess: () => {
          stopTracking();
          navigate("/driver");
        },
      }
    );
  };

  const stopTracking = () => {
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    if (intervalRef.current !== null) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    setIsTracking(false);
    setCurrentPos(null);
    setActiveOrderId(null);
    setUpdateCount(0);
    setOrderId("");
  };

  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null) navigator.geolocation.clearWatch(watchIdRef.current);
      if (intervalRef.current !== null) clearInterval(intervalRef.current);
    };
  }, []);

  const handleLogout = () => {
    stopTracking();
    logoutDriver();
    navigate("/driver/login");
  };

  return (
    <div className="min-h-screen bg-background flex flex-col dark">
      {/* Top Bar */}
      <div className="bg-card border-b border-border px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 bg-orange-500 rounded-xl flex items-center justify-center">
            <Navigation className="h-5 w-5 text-white" />
          </div>
          <div>
            <p className="font-bold text-foreground text-sm leading-tight">
              {driver ? driver.name : "Driver App"}
            </p>
            <p className="text-xs text-muted-foreground">RANI JAYY!</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {isOnline ? (
            <Wifi className="h-4 w-4 text-green-400" />
          ) : (
            <WifiOff className="h-4 w-4 text-destructive" />
          )}
          <button
            onClick={handleLogout}
            className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="flex-1 px-4 py-6 space-y-4 max-w-sm mx-auto w-full">
        {!isTracking ? (
          <>
            <div className="text-center py-4">
              <p className="text-muted-foreground text-sm">أدخل رقم الطلب لبدء التوصيل</p>
            </div>
            <Card className="bg-card border-border">
              <CardContent className="pt-6 space-y-5">
                <div>
                  <label className="text-sm font-medium text-foreground block mb-2">رقم الطلب</label>
                  <Input
                    value={orderId}
                    onChange={e => setOrderId(e.target.value.toUpperCase())}
                    onKeyDown={e => e.key === "Enter" && startTracking()}
                    placeholder="رقم الطلب"
                    className="text-center font-mono text-xl h-14 tracking-widest"
                    dir="ltr"
                    autoCapitalize="characters"
                    autoComplete="off"
                  />
                </div>
                <Button
                  onClick={startTracking}
                  disabled={!orderId.trim()}
                  className="w-full h-16 text-xl font-bold bg-orange-500 hover:bg-orange-600 text-white rounded-2xl shadow-lg shadow-orange-500/25"
                >
                  🚗 ابدأ التوصيل
                </Button>
              </CardContent>
            </Card>
          </>
        ) : (
          <div className="space-y-4">
            {/* Live Status Card */}
            <Card className="bg-orange-500/10 border-orange-500/40">
              <CardContent className="pt-5">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-red-500 animate-pulse" />
                    <span className="text-red-400 font-bold text-sm">بث مباشر</span>
                    <Radio className="h-3.5 w-3.5 text-red-400" />
                  </div>
                  <span className="text-xs text-muted-foreground font-mono">{updateCount} إرسال</span>
                </div>
                <div className="font-mono font-black text-foreground text-2xl tracking-wider mb-2">
                  {activeOrderId}
                </div>
              </CardContent>
            </Card>

            {/* Order Details */}
            {orderData && (
              <Card className="bg-card border-border">
                <CardContent className="pt-5 space-y-3">
                  <div className="flex items-start gap-3">
                    <Package className="h-5 w-5 text-muted-foreground mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-xs text-muted-foreground">العميل</p>
                      <p className="font-semibold text-foreground">{orderData.customerName}</p>
                      {orderData.driverPhone && (
                        <a href={`tel:${orderData.driverPhone}`} className="text-primary text-sm hover:underline">
                          {orderData.driverPhone}
                        </a>
                      )}
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <MapPin className="h-5 w-5 text-orange-400 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-xs text-muted-foreground">عنوان التوصيل</p>
                      <p className="font-medium text-foreground" dir="auto">{orderData.deliveryAddress}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* GPS Status */}
            {currentPos ? (
              <Card className="bg-green-500/10 border-green-500/30">
                <CardContent className="pt-4 pb-4">
                  <div className="flex items-center gap-2 mb-2">
                    <CheckCircle2 className="h-4 w-4 text-green-400" />
                    <span className="text-green-400 font-semibold text-sm">GPS نشط — موقعك يُرسل كل 5 ثوان</span>
                  </div>
                  <div className="font-mono text-xs text-muted-foreground">
                    {currentPos.lat.toFixed(5)}, {currentPos.lng.toFixed(5)}
                  </div>
                </CardContent>
              </Card>
            ) : gpsError ? (
              <Card className="bg-destructive/10 border-destructive/30">
                <CardContent className="pt-4 pb-4 flex items-start gap-2 text-destructive text-sm">
                  <AlertCircle className="h-4 w-4 flex-shrink-0 mt-0.5" />
                  <span>{gpsError}</span>
                </CardContent>
              </Card>
            ) : (
              <Card className="bg-card border-border">
                <CardContent className="pt-4 pb-4 flex items-center gap-3 text-muted-foreground text-sm">
                  <div className="h-5 w-5 rounded-full border-2 border-orange-500 border-t-transparent animate-spin flex-shrink-0" />
                  جاري تحديد موقعك...
                </CardContent>
              </Card>
            )}

            {/* Mark Delivered */}
            <Button
              onClick={markDelivered}
              disabled={updateStatus.isPending}
              className="w-full h-16 text-xl font-bold bg-green-600 hover:bg-green-700 text-white rounded-2xl shadow-lg shadow-green-500/25"
            >
              <CheckCircle2 className="h-6 w-6 mr-2" />
              {updateStatus.isPending ? "جاري..." : "تم التوصيل ✓"}
            </Button>

            {/* Stop Tracking */}
            <Button
              onClick={stopTracking}
              variant="outline"
              className="w-full h-12 text-base border-border text-muted-foreground hover:text-foreground hover:bg-secondary rounded-xl"
            >
              إيقاف التتبع
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
