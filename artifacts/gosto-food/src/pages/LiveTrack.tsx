import { useEffect, useRef, useState } from "react";
import { useLocation } from "wouter";
import { ArrowLeft, MapPin, Navigation, Phone, Clock, Package, AlertCircle, Loader2 } from "lucide-react";
import "leaflet/dist/leaflet.css";
import L from "leaflet";

delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

const STATUS_LABELS: Record<string, string> = {
  pending: "في الانتظار",
  confirmed: "تم التأكيد",
  preparing: "قيد التحضير",
  ready: "جاهز للتوصيل",
  in_transit: "في الطريق إليك",
  delivered: "تم التوصيل",
  cancelled: "ملغي",
};

const STATUS_COLORS: Record<string, string> = {
  pending: "bg-yellow-500",
  confirmed: "bg-blue-500",
  preparing: "bg-orange-500",
  ready: "bg-purple-500",
  in_transit: "bg-green-500",
  delivered: "bg-gray-500",
  cancelled: "bg-red-500",
};

const driverIcon = L.divIcon({
  className: "",
  html: `<div style="background:#ef4444;width:40px;height:40px;border-radius:50%;border:3px solid white;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 8px rgba(0,0,0,0.4);font-size:20px;">🛵</div>`,
  iconSize: [40, 40],
  iconAnchor: [20, 20],
});

const customerIcon = L.divIcon({
  className: "",
  html: `<div style="background:#3b82f6;width:40px;height:40px;border-radius:50%;border:3px solid white;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 8px rgba(0,0,0,0.4);font-size:20px;">📍</div>`,
  iconSize: [40, 40],
  iconAnchor: [20, 20],
});

interface TrackData {
  orderId: string;
  status: string;
  customerName: string;
  deliveryAddress: string;
  driverName: string | null;
  driverPhone: string | null;
  restaurantName: string | null;
  lat: number | null;
  lng: number | null;
  eta: string | null;
}

export default function LiveTrack() {
  const [, navigate] = useLocation();
  const mapRef = useRef<HTMLDivElement>(null);
  const leafletMapRef = useRef<L.Map | null>(null);
  const driverMarkerRef = useRef<L.Marker | null>(null);
  const customerMarkerRef = useRef<L.Marker | null>(null);
  const polylineRef = useRef<L.Polyline | null>(null);

  const [orderId, setOrderId] = useState<string>("");
  const [trackData, setTrackData] = useState<TrackData | null>(null);
  const [customerPos, setCustomerPos] = useState<{ lat: number; lng: number } | null>(null);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const id = params.get("orderId") || "";
    setOrderId(id);
  }, []);

  useEffect(() => {
    if (!orderId) return;
    fetchOrder();
    const interval = setInterval(fetchOrder, 5000);
    return () => clearInterval(interval);
  }, [orderId]);

  async function fetchOrder() {
    try {
      const res = await fetch(`/api/track/${orderId}`);
      if (!res.ok) {
        setError("الطلب غير موجود. تحقق من رمز التتبع.");
        setLoading(false);
        return;
      }
      const data: TrackData = await res.json();
      setTrackData(data);
      setLastUpdated(new Date());
      setError(null);
    } catch {
      setError("تعذّر الاتصال بالخادم.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!navigator.geolocation) {
      setGeoError("المتصفح لا يدعم تحديد الموقع.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCustomerPos({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setGeoError(null);
      },
      () => {
        setGeoError("لم يتم السماح بتحديد موقعك. لن يظهر موقعك على الخريطة.");
      },
      { enableHighAccuracy: true }
    );

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        setCustomerPos({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      },
      () => {},
      { enableHighAccuracy: true }
    );
    return () => navigator.geolocation.clearWatch(watchId);
  }, []);

  useEffect(() => {
    if (!mapRef.current) return;
    if (leafletMapRef.current) return;

    const defaultCenter: L.LatLngExpression = [34.85, 5.73];
    const map = L.map(mapRef.current, { zoomControl: true, attributionControl: false }).setView(defaultCenter, 13);

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
    }).addTo(map);

    leafletMapRef.current = map;
  }, []);

  useEffect(() => {
    const map = leafletMapRef.current;
    if (!map) return;

    const driverLat = trackData?.lat;
    const driverLng = trackData?.lng;

    if (driverLat && driverLng) {
      if (driverMarkerRef.current) {
        driverMarkerRef.current.setLatLng([driverLat, driverLng]);
      } else {
        driverMarkerRef.current = L.marker([driverLat, driverLng], { icon: driverIcon })
          .addTo(map)
          .bindPopup(`<b>السائق</b><br/>${trackData?.driverName ?? "السائق"}`);
      }
    } else {
      if (driverMarkerRef.current) {
        driverMarkerRef.current.remove();
        driverMarkerRef.current = null;
      }
    }

    if (customerPos) {
      if (customerMarkerRef.current) {
        customerMarkerRef.current.setLatLng([customerPos.lat, customerPos.lng]);
      } else {
        customerMarkerRef.current = L.marker([customerPos.lat, customerPos.lng], { icon: customerIcon })
          .addTo(map)
          .bindPopup("<b>موقعك</b>");
      }
    }

    if (driverLat && driverLng && customerPos) {
      const points: L.LatLngExpression[] = [
        [driverLat, driverLng],
        [customerPos.lat, customerPos.lng],
      ];
      if (polylineRef.current) {
        polylineRef.current.setLatLngs(points);
      } else {
        polylineRef.current = L.polyline(points, {
          color: "#ef4444",
          weight: 4,
          opacity: 0.8,
          dashArray: "10, 8",
        }).addTo(map);
      }
      const bounds = L.latLngBounds(points);
      map.fitBounds(bounds, { padding: [60, 60] });
    } else if (driverLat && driverLng) {
      map.setView([driverLat, driverLng], 15);
    } else if (customerPos) {
      map.setView([customerPos.lat, customerPos.lng], 15);
    }
  }, [trackData, customerPos]);

  const statusLabel = trackData ? (STATUS_LABELS[trackData.status] ?? trackData.status) : "";
  const statusColor = trackData ? (STATUS_COLORS[trackData.status] ?? "bg-gray-400") : "";

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="sticky top-0 z-[1000] bg-background/90 backdrop-blur-md border-b border-border">
        <div className="max-w-4xl mx-auto px-4 h-14 flex items-center gap-3">
          <button onClick={() => navigate("/track-order")} className="p-2 rounded-xl hover:bg-secondary transition-colors">
            <ArrowLeft size={18} />
          </button>
          <div className="flex items-center gap-2">
            <span className="text-lg">🍔</span>
            <span className="font-black tracking-tight">
              GOSTO <span className="text-primary">FOOD</span>
            </span>
          </div>
          <div className="ml-auto text-xs text-muted-foreground">
            {lastUpdated && `آخر تحديث: ${lastUpdated.toLocaleTimeString("ar-DZ")}`}
          </div>
        </div>
      </header>

      {loading ? (
        <div className="flex-1 flex flex-col items-center justify-center gap-3 text-muted-foreground">
          <Loader2 size={36} className="animate-spin text-primary" />
          <p>جاري تحميل بيانات طلبك...</p>
        </div>
      ) : error ? (
        <div className="flex-1 flex flex-col items-center justify-center gap-4 px-6 text-center">
          <div className="w-16 h-16 bg-destructive/10 rounded-2xl flex items-center justify-center">
            <AlertCircle size={32} className="text-destructive" />
          </div>
          <p className="font-bold text-lg">{error}</p>
          <button onClick={() => navigate("/track-order")} className="text-primary text-sm hover:underline">
            ← العودة للبحث
          </button>
        </div>
      ) : (
        <div className="flex-1 flex flex-col max-w-4xl mx-auto w-full px-4 py-4 gap-4">
          {geoError && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-xl px-4 py-3 text-sm text-yellow-800 flex gap-2 items-center">
              <AlertCircle size={16} className="shrink-0" />
              {geoError}
            </div>
          )}

          <div className="bg-card border border-border rounded-2xl p-4 flex flex-wrap items-center gap-3">
            <Package size={20} className="text-primary shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-xs text-muted-foreground">رمز الطلب</p>
              <p className="font-black font-mono tracking-wider text-lg">{trackData?.orderId}</p>
            </div>
            <span className={`${statusColor} text-white text-sm font-bold px-3 py-1 rounded-full`}>
              {statusLabel}
            </span>
          </div>

          <div
            ref={mapRef}
            className="w-full rounded-2xl border border-border overflow-hidden shadow-md"
            style={{ height: "340px", zIndex: 0 }}
          />

          {(!trackData?.lat || !trackData?.lng) && (
            <div className="bg-secondary/60 rounded-xl px-4 py-3 text-sm text-muted-foreground flex gap-2 items-center">
              <Navigation size={16} className="shrink-0" />
              موقع السائق غير متاح حالياً — سيظهر عند انطلاق السائق.
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="bg-card border border-border rounded-2xl p-4 space-y-1">
              <p className="text-xs text-muted-foreground flex items-center gap-1"><MapPin size={12} /> عنوان التوصيل</p>
              <p className="font-semibold text-sm">{trackData?.deliveryAddress || "—"}</p>
            </div>

            {trackData?.eta && (
              <div className="bg-card border border-border rounded-2xl p-4 space-y-1">
                <p className="text-xs text-muted-foreground flex items-center gap-1"><Clock size={12} /> الوقت المتوقع</p>
                <p className="font-semibold text-sm">{trackData.eta}</p>
              </div>
            )}

            {trackData?.driverName && (
              <div className="bg-card border border-border rounded-2xl p-4 space-y-1">
                <p className="text-xs text-muted-foreground">السائق</p>
                <p className="font-semibold text-sm">🛵 {trackData.driverName}</p>
                {trackData.driverPhone && (
                  <a href={`tel:${trackData.driverPhone}`} className="flex items-center gap-1 text-primary text-xs hover:underline mt-1">
                    <Phone size={12} /> {trackData.driverPhone}
                  </a>
                )}
              </div>
            )}

            {trackData?.restaurantName && (
              <div className="bg-card border border-border rounded-2xl p-4 space-y-1">
                <p className="text-xs text-muted-foreground">المطعم</p>
                <p className="font-semibold text-sm">🍔 {trackData.restaurantName}</p>
              </div>
            )}
          </div>

          <div className="flex items-center gap-4 text-xs text-muted-foreground pb-4">
            <span className="flex items-center gap-1"><span>🛵</span> موقع السائق</span>
            <span className="flex items-center gap-1"><span>📍</span> موقعك</span>
            <span className="flex items-center gap-1">
              <span style={{ display: "inline-block", width: 20, height: 2, background: "#ef4444", borderTop: "2px dashed #ef4444" }} />
              خط التوصيل
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
