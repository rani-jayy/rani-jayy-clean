import "leaflet/dist/leaflet.css";
import { useState, useEffect, useRef, useCallback } from "react";
import { useTrackOrder, getTrackOrderQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  MapPin, Clock, User, Navigation, Search, CheckCircle2,
  Package, Truck, Store, AlertCircle, Phone, MessageCircle,
  ChefHat, FileText, CalendarClock, Radio,
} from "lucide-react";

const STATUS_STEPS = [
  { key: "pending",    icon: Package,      label: "استلام الطلب",  color: "text-gray-400" },
  { key: "assigned",   icon: Store,        label: "تعيين سائق",   color: "text-blue-400" },
  { key: "in_transit", icon: Truck,        label: "في الطريق",    color: "text-orange-400" },
  { key: "delivered",  icon: CheckCircle2, label: "تم التوصيل",  color: "text-green-400" },
];

function getStepIndex(status: string) {
  const idx = STATUS_STEPS.findIndex(s => s.key === status);
  return idx === -1 ? 0 : idx;
}

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString("ar-DZ", { hour: "2-digit", minute: "2-digit" });
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("ar-DZ", { day: "numeric", month: "long", year: "numeric" });
}

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "الآن";
  if (mins < 60) return `منذ ${mins} دقيقة`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `منذ ${hrs} ساعة`;
  return formatDate(iso);
}

function eventLabel(event: string) {
  const map: Record<string, string> = {
    created:        "تم إنشاء الطلب",
    assigned:       "تم تعيين سائق",
    in_transit:     "الطلب في الطريق",
    delivered:      "تم التوصيل",
    cancelled:      "تم إلغاء الطلب",
    status_changed: "تغيير الحالة",
  };
  return map[event] ?? event;
}

async function geocodeAddress(address: string): Promise<{ lat: number; lng: number } | null> {
  try {
    const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(address)}&format=json&limit=1&accept-language=ar`;
    const res = await fetch(url, { headers: { "User-Agent": "RANI-JAYY-App/1.0" } });
    const data = await res.json();
    if (data && data.length > 0) {
      return { lat: parseFloat(data[0].lat), lng: parseFloat(data[0].lon) };
    }
  } catch (_) {}
  return null;
}

function OrderProgress({ status }: { status: string }) {
  const currentStep = getStepIndex(status);
  const isCancelled = status === "cancelled";

  if (isCancelled) {
    return (
      <div className="flex items-center gap-2.5 text-destructive bg-destructive/10 border border-destructive/20 rounded-xl px-4 py-3">
        <AlertCircle className="h-4 w-4 flex-shrink-0" />
        <span className="text-sm font-semibold">الطلب ملغى</span>
      </div>
    );
  }

  const progressPct = currentStep === 0
    ? 0
    : (currentStep / (STATUS_STEPS.length - 1)) * 100;

  return (
    <div className="space-y-3">
      <div className="relative flex items-start justify-between">
        <div className="absolute top-[18px] left-[18px] right-[18px] h-[2px] bg-border" />
        <div
          className="absolute top-[18px] left-[18px] h-[2px] bg-primary transition-all duration-700 ease-in-out"
          style={{ width: `calc(${progressPct}% * (100% - 36px) / 100)` }}
        />
        {STATUS_STEPS.map((step, i) => {
          const Icon = step.icon;
          const isDone = i < currentStep;
          const isActive = i === currentStep;
          return (
            <div key={step.key} className="flex flex-col items-center gap-2 relative z-10 flex-1">
              <div className={`h-9 w-9 rounded-full border-2 flex items-center justify-center transition-all duration-500 ${
                isDone ? "bg-primary border-primary" :
                isActive ? "bg-primary/20 border-primary" :
                "bg-background border-border"
              }`}>
                {isActive && !isDone && (
                  <span className="absolute h-9 w-9 rounded-full bg-primary/20 animate-ping" />
                )}
                <Icon className={`h-4 w-4 relative z-10 ${
                  isDone ? "text-primary-foreground" :
                  isActive ? "text-primary" :
                  "text-muted-foreground"
                }`} />
              </div>
              <p className={`text-[10px] font-medium text-center leading-tight ${
                isDone || isActive ? "text-foreground" : "text-muted-foreground"
              }`}>
                {step.label}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface MapProps {
  driverLat: number | null;
  driverLng: number | null;
  destLat: number | null;
  destLng: number | null;
  status: string;
  isLive: boolean;
  lastLocationUpdate: Date | null;
}

// Biskra, Algeria — default map center
const BISKRA_LAT = 34.8531;
const BISKRA_LNG = 5.7287;

function makeDivIcon(L: any, type: "driver" | "dest") {
  if (type === "dest") {
    return L.divIcon({
      html: `<div style="position:relative;width:32px;height:40px;">
        <div style="position:absolute;bottom:0;left:50%;transform:translateX(-50%);width:32px;height:40px;">
          <svg viewBox="0 0 32 40" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M16 0C7.163 0 0 7.163 0 16c0 10 16 24 16 24S32 26 32 16C32 7.163 24.837 0 16 0z" fill="#ef4444"/>
            <circle cx="16" cy="16" r="7" fill="white"/><circle cx="16" cy="16" r="4" fill="#ef4444"/>
          </svg>
        </div>
      </div>`,
      className: "",
      iconSize: [32, 40],
      iconAnchor: [16, 40],
    });
  }
  return L.divIcon({
    html: `<div style="position:relative;width:44px;height:44px;">
      <div style="position:absolute;inset:0;background:rgba(249,115,22,0.3);border-radius:50%;animation:ping 1.5s cubic-bezier(0,0,0.2,1) infinite"></div>
      <div style="position:absolute;inset:8px;background:#f97316;border-radius:50%;border:3px solid white;box-shadow:0 2px 12px rgba(249,115,22,0.6);display:flex;align-items:center;justify-content:center;">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="white"><path d="M12 2L4.5 20.29l.71.71L12 18l6.79 3 .71-.71z"/></svg>
      </div>
    </div>`,
    className: "",
    iconSize: [44, 44],
    iconAnchor: [22, 22],
  });
}

function LiveMap({ driverLat, driverLng, destLat, destLng, status, isLive, lastLocationUpdate }: MapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const leafletMapRef = useRef<any>(null);
  const leafletRef = useRef<any>(null);
  const driverMarkerRef = useRef<any>(null);
  const destMarkerRef = useRef<any>(null);
  const polylineRef = useRef<any>(null);
  const initDoneRef = useRef(false);

  const hasDriver = driverLat != null && driverLng != null;
  const hasDest = destLat != null && destLng != null;

  // Overlay message when driver is not yet located
  const overlayMsg =
    !hasDriver && status === "pending"  ? "انتظر المطعم يحدد السائق الآن" :
    !hasDriver && status === "assigned" ? "تم اختيار السائق، في انتظار تأكيد التوصيل" :
    !hasDriver                          ? "في انتظار موقع السائق..." :
    null;

  // Always initialise — default center is Biskra
  useEffect(() => {
    if (!mapRef.current || initDoneRef.current) return;
    initDoneRef.current = true;

    const init = async () => {
      const L = await import("leaflet");
      if (!mapRef.current) return;
      leafletRef.current = L;

      const centerLat = hasDriver ? driverLat! : hasDest ? destLat! : BISKRA_LAT;
      const centerLng = hasDriver ? driverLng! : hasDest ? destLng! : BISKRA_LNG;
      const zoom      = (hasDriver || hasDest) ? 14 : 12;

      const map = (L as any).map(mapRef.current, {
        zoomControl: true,
        attributionControl: true,
      }).setView([centerLat, centerLng], zoom);

      (L as any).tileLayer(
        "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
        {
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a> &copy; <a href="https://carto.com/">CARTO</a>',
          subdomains: "abcd",
          maxZoom: 19,
        }
      ).addTo(map);

      if (hasDest) {
        const dm = (L as any).marker([destLat!, destLng!], { icon: makeDivIcon(L, "dest") }).addTo(map);
        dm.bindPopup('<div style="font-family:sans-serif;direction:rtl;text-align:right;font-size:13px;font-weight:600;color:#111;">📍 وجهة التوصيل</div>');
        destMarkerRef.current = dm;
      }

      if (hasDriver) {
        const drm = (L as any).marker([driverLat!, driverLng!], { icon: makeDivIcon(L, "driver") }).addTo(map);
        drm.bindPopup('<div style="font-family:sans-serif;direction:rtl;text-align:right;font-size:13px;font-weight:600;color:#111;">🚗 موقع السائق</div>');
        driverMarkerRef.current = drm;
      }

      if (hasDriver && hasDest) {
        const poly = (L as any).polyline(
          [[driverLat!, driverLng!], [destLat!, destLng!]],
          { color: "#f97316", weight: 3, opacity: 0.7, dashArray: "8, 8" }
        ).addTo(map);
        polylineRef.current = poly;
        map.fitBounds((L as any).latLngBounds([[driverLat!, driverLng!], [destLat!, destLng!]]), { padding: [40, 40] });
      }

      leafletMapRef.current = map;
    };

    init();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Update / create driver marker whenever position changes
  useEffect(() => {
    if (!initDoneRef.current || !leafletMapRef.current || !hasDriver) return;
    const L   = leafletRef.current;
    const map = leafletMapRef.current;

    if (driverMarkerRef.current) {
      driverMarkerRef.current.setLatLng([driverLat!, driverLng!]);
    } else if (L) {
      // First time we get driver location — create marker
      const drm = L.marker([driverLat!, driverLng!], { icon: makeDivIcon(L, "driver") }).addTo(map);
      drm.bindPopup('<div style="font-family:sans-serif;direction:rtl;text-align:right;font-size:13px;font-weight:600;color:#111;">🚗 موقع السائق</div>');
      driverMarkerRef.current = drm;

      // Create polyline if dest already on map
      if (hasDest && !polylineRef.current) {
        const poly = L.polyline(
          [[driverLat!, driverLng!], [destLat!, destLng!]],
          { color: "#f97316", weight: 3, opacity: 0.7, dashArray: "8, 8" }
        ).addTo(map);
        polylineRef.current = poly;
      }

      // Zoom into driver location immediately
      map.setView([driverLat!, driverLng!], 15);
    }

    // Update polyline
    if (polylineRef.current) {
      const latlngs = polylineRef.current.getLatLngs();
      if (latlngs.length >= 2) {
        latlngs[0] = { lat: driverLat!, lng: driverLng! };
        polylineRef.current.setLatLngs(latlngs);
      }
    }

    map.panTo([driverLat!, driverLng!]);
  }, [driverLat, driverLng]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="relative">
      <div
        ref={mapRef}
        style={{ height: "320px", width: "100%", borderRadius: 0 }}
      />

      {/* Overlay when driver location not yet available */}
      {overlayMsg && (
        <div style={{
          position: "absolute", inset: 0, zIndex: 1000,
          display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 12,
          background: "rgba(0,0,0,0.52)", backdropFilter: "blur(3px)",
        }}>
          <div style={{ fontSize: 36 }}>⏳</div>
          <p style={{
            color: "#fff", fontWeight: 700, fontSize: 15,
            textAlign: "center", padding: "0 24px", lineHeight: 1.5,
          }}>
            {overlayMsg}
          </p>
        </div>
      )}

      {isLive && hasDriver && (
        <div className="absolute top-3 right-3 z-[1001] bg-black/70 backdrop-blur-sm rounded-full px-3 py-1.5 flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-red-500 animate-pulse" />
          <span className="text-xs text-white font-semibold">مباشر</span>
        </div>
      )}
      {lastLocationUpdate && hasDriver && (
        <div className="absolute bottom-3 left-3 z-[1001] bg-black/70 backdrop-blur-sm rounded-full px-2.5 py-1 text-[10px] text-white/70">
          آخر تحديث: {lastLocationUpdate.toLocaleTimeString("ar-DZ")}
        </div>
      )}
    </div>
  );
}

interface OrderEvent {
  id: number;
  event: string;
  note?: string | null;
  createdAt: string;
}

function EventTimeline({ events }: { events: OrderEvent[] }) {
  if (!events || events.length === 0) return null;
  const sorted = [...events].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
  );
  return (
    <div className="space-y-0">
      {sorted.map((ev, i) => {
        const isLast = i === sorted.length - 1;
        return (
          <div key={ev.id} className="flex gap-3">
            <div className="flex flex-col items-center">
              <div className={`h-2.5 w-2.5 rounded-full mt-1.5 flex-shrink-0 ${isLast ? "bg-primary" : "bg-border"}`} />
              {!isLast && <div className="w-px flex-1 bg-border/60 mt-1 mb-1 min-h-[20px]" />}
            </div>
            <div className="pb-3">
              <p className={`text-sm font-medium ${isLast ? "text-foreground" : "text-muted-foreground"}`}>
                {eventLabel(ev.event)}
              </p>
              {ev.note && <p className="text-xs text-muted-foreground mt-0.5">{ev.note}</p>}
              <p className="text-[10px] text-muted-foreground/60 mt-0.5">
                {formatTime(ev.createdAt)} — {timeAgo(ev.createdAt)}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function Track() {
  const [inputId, setInputId] = useState("");
  const [activeOrderId, setActiveOrderId] = useState<string | null>(null);
  const [isLive, setIsLive] = useState(false);
  const [lastLocationUpdate, setLastLocationUpdate] = useState<Date | null>(null);
  const [liveDriverPos, setLiveDriverPos] = useState<{ lat: number; lng: number } | null>(null);
  const [destPos, setDestPos] = useState<{ lat: number; lng: number } | null>(null);
  const geocodedAddressRef = useRef<string | null>(null);

  const { data: tracking, isLoading, error } = useTrackOrder(
    activeOrderId ?? "",
    {
      query: {
        enabled: !!activeOrderId,
        queryKey: getTrackOrderQueryKey(activeOrderId ?? ""),
        refetchInterval: 8000,
      },
    }
  );

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const orderId = params.get("orderId");
    if (orderId && !activeOrderId) {
      setInputId(orderId.toUpperCase());
      setActiveOrderId(orderId.toUpperCase());
    }
  }, []);

  useEffect(() => {
    if (tracking?.lat != null && tracking?.lng != null) {
      setLiveDriverPos({ lat: tracking.lat, lng: tracking.lng });
    }
  }, [tracking?.lat, tracking?.lng]);

  useEffect(() => {
    if (!tracking?.deliveryAddress) return;
    if (geocodedAddressRef.current === tracking.deliveryAddress) return;
    geocodedAddressRef.current = tracking.deliveryAddress;
    geocodeAddress(tracking.deliveryAddress).then(pos => {
      if (pos) setDestPos(pos);
    });
  }, [tracking?.deliveryAddress]);

  useEffect(() => {
    if (!activeOrderId) return;
    const es = new EventSource(`/api/track/${activeOrderId}/stream`);
    es.onopen = () => setIsLive(true);
    es.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === "location" && data.lat != null && data.lng != null) {
          setLiveDriverPos({ lat: data.lat, lng: data.lng });
          setLastLocationUpdate(new Date());
        }
      } catch (_) {}
    };
    es.onerror = () => setIsLive(false);
    return () => { es.close(); setIsLive(false); };
  }, [activeOrderId]);

  const handleTrack = () => {
    const id = inputId.trim().toUpperCase();
    if (!id) return;
    setActiveOrderId(id);
    setLiveDriverPos(null);
    setDestPos(null);
    setLastLocationUpdate(null);
    geocodedAddressRef.current = null;
  };

  const whatsappLink = (phone: string) =>
    `https://wa.me/${phone.replace(/\D/g, "")}`;

  // Always show map when tracking data exists — centres on Biskra by default
  const showMap = !!tracking && !error;

  return (
    <div style={{ minHeight: "100vh", backgroundColor: "#F4F0E8", display: "flex", flexDirection: "column", alignItems: "center", padding: "40px 16px", fontFamily: "system-ui,-apple-system,sans-serif", direction: "rtl" }}>
      <style>{`
        @keyframes ping {
          75%, 100% { transform: scale(2); opacity: 0; }
        }
      `}</style>
      <div style={{ width: "100%", maxWidth: 460 }}>

        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: 32 }}>
          <img src={`${import.meta.env.BASE_URL}logo.png`} alt="RANI JAYY!" style={{ width: 72, height: 72, objectFit: "contain", margin: "0 auto 14px" }} />
          <h1 style={{ fontSize: 30, fontWeight: 900, color: "#1B5E20", letterSpacing: 1, marginBottom: 4 }}>RANI JAYY!</h1>
          <p style={{ color: "#6B7B6E", fontSize: 14 }}>تتبع طلبك لحظة بلحظة</p>
        </div>

        {/* Search */}
        <div style={{ display: "flex", gap: 10, marginBottom: 24 }}>
          <input
            value={inputId}
            onChange={e => setInputId(e.target.value.toUpperCase())}
            onKeyDown={e => e.key === "Enter" && handleTrack()}
            placeholder="رقم الطلب (مثال: RJVWUKWX)"
            dir="ltr"
            style={{
              flex: 1, border: "1.5px solid #DDE8DD", borderRadius: 14,
              padding: "14px 16px", fontSize: 15, fontFamily: "monospace",
              textAlign: "center", letterSpacing: 4, backgroundColor: "#FFFFFF",
              color: "#1A1A1A", outline: "none",
            }}
          />
          <button
            onClick={handleTrack}
            disabled={!inputId.trim()}
            style={{
              backgroundColor: "#1B5E20", color: "#FFF",
              border: "none", borderRadius: 14, padding: "0 20px",
              cursor: "pointer", flexShrink: 0,
              opacity: !inputId.trim() ? 0.5 : 1,
            }}
          >
            <Search size={18} />
          </button>
        </div>

        {/* Loading */}
        {isLoading && (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", padding: "56px 0", gap: 14 }}>
            <div style={{ width: 40, height: 40, borderRadius: "50%", border: "4px solid #DDE8DD", borderTopColor: "#1B5E20", animation: "spin 0.8s linear infinite" }} className="animate-spin" />
            <p style={{ color: "#6B7B6E", fontSize: 14 }}>جاري البحث عن طلبك...</p>
          </div>
        )}

        {/* Error */}
        {error && !isLoading && (
          <div style={{ backgroundColor: "rgba(198,40,40,.08)", border: "1px solid rgba(198,40,40,.2)", borderRadius: 16, padding: "18px 20px", display: "flex", alignItems: "center", gap: 10 }}>
            <AlertCircle size={16} color="#C62828" style={{ flexShrink: 0 }} />
            <span style={{ color: "#C62828", fontSize: 14 }}>رقم الطلب غير موجود، تأكد من الرقم وحاول مجدداً.</span>
          </div>
        )}

        {/* Tracking Result */}
        {tracking && !error && (
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>

            {/* Main Card */}
            <div style={{ backgroundColor: "#FFFFFF", borderRadius: 20, border: "1.5px solid #DDE8DD", overflow: "hidden", boxShadow: "0 2px 12px rgba(0,0,0,.05)" }}>
              <div style={{ height: 4, background: "linear-gradient(to right, #1B5E20, #4CAF50, #81C784)" }} />
              <div style={{ padding: "20px 20px", display: "flex", flexDirection: "column", gap: 20 }}>

                {/* Order ID + Status */}
                <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
                  <div>
                    <p style={{ fontSize: 10, color: "#6B7B6E", textTransform: "uppercase", letterSpacing: 3, marginBottom: 4, fontWeight: 600 }}>رقم الطلب</p>
                    <span style={{ fontFamily: "monospace", fontWeight: 900, color: "#1A1A1A", fontSize: 24, letterSpacing: 2 }}>
                      {tracking.orderId}
                    </span>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 6 }}>
                    <span style={{
                      fontSize: 12, fontWeight: 700, padding: "5px 12px", borderRadius: 99, border: "1px solid",
                      ...(tracking.status === "delivered"  ? { background: "#E8F5E9", color: "#2E7D32", borderColor: "#A5D6A7" } :
                          tracking.status === "in_transit" ? { background: "#FFF3E0", color: "#E65100", borderColor: "#FFCC80" } :
                          tracking.status === "assigned"   ? { background: "#E3F2FD", color: "#1565C0", borderColor: "#90CAF9" } :
                          tracking.status === "cancelled"  ? { background: "#FFEBEE", color: "#C62828", borderColor: "#EF9A9A" } :
                          { background: "#F5F5F5", color: "#6B7B6E", borderColor: "#E0E0E0" }),
                    }}>
                      {tracking.status === "pending"    ? "⏳ في الانتظار" :
                       tracking.status === "assigned"   ? "🚖 سائق معيّن" :
                       tracking.status === "in_transit" ? "🔴 في الطريق" :
                       tracking.status === "delivered"  ? "✅ تم التوصيل" :
                       "❌ ملغى"}
                    </span>
                    {isLive && tracking.status === "in_transit" && (
                      <span style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 11, color: "#C62828", fontWeight: 600 }}>
                        <Radio size={10} />
                        مباشر
                      </span>
                    )}
                  </div>
                </div>

                {/* Progress */}
                <OrderProgress status={tracking.status} />

                {/* Info */}
                <div style={{ display: "flex", flexDirection: "column", gap: 10, paddingTop: 16, borderTop: "1px solid #DDE8DD", fontSize: 14 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, color: "#6B7B6E" }}>
                    <User size={16} color="#9E9E9E" style={{ flexShrink: 0 }} />
                    <span>{tracking.customerName}</span>
                    {tracking.customerPhone && (
                      <a href={`tel:${tracking.customerPhone}`} style={{ marginRight: "auto", fontSize: 12, color: "#1B5E20", fontFamily: "monospace" }}>
                        {tracking.customerPhone}
                      </a>
                    )}
                  </div>

                  <div style={{ display: "flex", alignItems: "flex-start", gap: 10, color: "#6B7B6E" }}>
                    <MapPin size={16} color="#9E9E9E" style={{ flexShrink: 0, marginTop: 1 }} />
                    <span dir="auto" style={{ lineHeight: 1.5 }}>{tracking.deliveryAddress}</span>
                  </div>

                  {tracking.restaurantName && (
                    <div style={{ display: "flex", alignItems: "center", gap: 10, color: "#6B7B6E" }}>
                      <ChefHat size={16} color="#9E9E9E" style={{ flexShrink: 0 }} />
                      <span>{tracking.restaurantName}</span>
                      {tracking.restaurantPhone && (
                        <a href={`tel:${tracking.restaurantPhone}`} style={{ marginRight: "auto", fontSize: 12, color: "#1B5E20", fontFamily: "monospace" }}>
                          {tracking.restaurantPhone}
                        </a>
                      )}
                    </div>
                  )}

                  {tracking.notes && (
                    <div style={{ display: "flex", alignItems: "flex-start", gap: 10, backgroundColor: "#F4F0E8", borderRadius: 12, padding: "10px 14px" }}>
                      <FileText size={15} color="#9E9E9E" style={{ flexShrink: 0, marginTop: 1 }} />
                      <p style={{ color: "#6B7B6E", fontSize: 13, lineHeight: 1.6 }}>{tracking.notes}</p>
                    </div>
                  )}

                  <div style={{ display: "flex", alignItems: "center", gap: 10, color: "#AAAAAA" }}>
                    <CalendarClock size={15} style={{ flexShrink: 0 }} />
                    <span style={{ fontSize: 12 }}>
                      أُنشئ الطلب {formatDate(tracking.createdAt)} — {formatTime(tracking.createdAt)}
                    </span>
                  </div>
                </div>

                {/* Driver Section */}
                {tracking.driverName && (
                  <div style={{ display: "flex", alignItems: "center", gap: 12, backgroundColor: "#E8F5E9", border: "1px solid #A5D6A7", borderRadius: 16, padding: "12px 16px" }}>
                    <div style={{ width: 38, height: 38, borderRadius: "50%", backgroundColor: "#C8E6C9", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                      <Truck size={16} color="#1B5E20" />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ fontSize: 10, color: "#2E7D32", textTransform: "uppercase", letterSpacing: 2, fontWeight: 600, marginBottom: 2 }}>السائق</p>
                      <p style={{ color: "#1A1A1A", fontWeight: 700, fontSize: 14, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{tracking.driverName}</p>
                    </div>
                    {tracking.driverPhone && (
                      <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
                        <a
                          href={`tel:${tracking.driverPhone}`}
                          style={{ width: 34, height: 34, borderRadius: "50%", backgroundColor: "#FFFFFF", border: "1px solid #DDE8DD", display: "flex", alignItems: "center", justifyContent: "center" }}
                        >
                          <Phone size={14} color="#1A1A1A" />
                        </a>
                        <a
                          href={whatsappLink(tracking.driverPhone)}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ width: 34, height: 34, borderRadius: "50%", backgroundColor: "#E8F5E9", border: "1px solid #A5D6A7", display: "flex", alignItems: "center", justifyContent: "center" }}
                        >
                          <MessageCircle size={14} color="#2E7D32" />
                        </a>
                      </div>
                    )}
                  </div>
                )}

                {/* ETA */}
                {tracking.eta && tracking.status === "in_transit" && (
                  <div style={{ display: "flex", alignItems: "center", gap: 12, backgroundColor: "#FFF3E0", border: "1px solid #FFCC80", borderRadius: 16, padding: "12px 16px" }}>
                    <Clock size={16} color="#E65100" style={{ flexShrink: 0 }} />
                    <div>
                      <p style={{ fontSize: 10, color: "#E65100", textTransform: "uppercase", letterSpacing: 2, fontWeight: 600, marginBottom: 2 }}>الوقت المتوقع</p>
                      <p style={{ color: "#BF360C", fontWeight: 700, fontSize: 14 }}>{tracking.eta}</p>
                    </div>
                  </div>
                )}

              </div>
            </div>

            {/* Live Map */}
            {showMap && (
              <div style={{ backgroundColor: "#FFFFFF", borderRadius: 20, border: "1.5px solid #DDE8DD", overflow: "hidden", boxShadow: "0 2px 12px rgba(0,0,0,.05)" }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 16px", borderBottom: "1px solid #DDE8DD" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    {isLive && liveDriverPos ? (
                      <>
                        <span style={{ width: 8, height: 8, borderRadius: "50%", backgroundColor: "#C62828", display: "inline-block" }} className="animate-pulse" />
                        <span style={{ fontSize: 12, fontWeight: 700, color: "#1A1A1A" }}>تتبع مباشر</span>
                      </>
                    ) : (
                      <>
                        <MapPin size={14} color="#6B7B6E" />
                        <span style={{ fontSize: 12, fontWeight: 700, color: "#1A1A1A" }}>موقع التوصيل</span>
                      </>
                    )}
                  </div>
                  {liveDriverPos && destPos && (
                    <span style={{ fontSize: 11, color: "#6B7B6E" }}>🚗 السائق → 📍 الوجهة</span>
                  )}
                </div>
                <LiveMap
                  driverLat={liveDriverPos?.lat ?? null}
                  driverLng={liveDriverPos?.lng ?? null}
                  destLat={destPos?.lat ?? null}
                  destLng={destPos?.lng ?? null}
                  status={tracking.status}
                  isLive={isLive}
                  lastLocationUpdate={lastLocationUpdate}
                />
              </div>
            )}

            {/* Event Timeline */}
            {tracking.events && tracking.events.length > 0 && (
              <div style={{ backgroundColor: "#FFFFFF", borderRadius: 20, border: "1.5px solid #DDE8DD", padding: "20px", boxShadow: "0 2px 12px rgba(0,0,0,.05)" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
                  <Clock size={15} color="#6B7B6E" />
                  <h3 style={{ fontSize: 14, fontWeight: 700, color: "#1A1A1A" }}>سجل الطلب</h3>
                </div>
                <EventTimeline events={tracking.events} />
              </div>
            )}

            {/* Delivered Banner */}
            {tracking.status === "delivered" && (
              <div style={{ backgroundColor: "#E8F5E9", border: "1.5px solid #A5D6A7", borderRadius: 20, padding: "28px 20px", textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
                <CheckCircle2 size={44} color="#2E7D32" />
                <p style={{ color: "#1B5E20", fontWeight: 900, fontSize: 22 }}>وصل طلبك! 🎉</p>
                <p style={{ color: "#4CAF50", fontSize: 14 }}>تم التوصيل بنجاح. شكراً لاختيارك RANI JAYY!</p>
              </div>
            )}

          </div>
        )}

        {/* Empty State */}
        {!activeOrderId && !isLoading && (
          <div style={{ textAlign: "center", padding: "56px 0", display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
            <div style={{ width: 72, height: 72, borderRadius: 20, backgroundColor: "#E8F5E9", display: "flex", alignItems: "center", justifyContent: "center", border: "1.5px solid #DDE8DD" }}>
              <Package size={32} color="#1B5E20" />
            </div>
            <p style={{ color: "#1A1A1A", fontWeight: 700, fontSize: 18 }}>تتبع طلبك الآن</p>
            <p style={{ color: "#6B7B6E", fontSize: 14 }}>أدخل رقم الطلب أعلاه لمتابعة حالته وموقع السائق</p>
            <p style={{ color: "#AAAAAA", fontSize: 12, fontFamily: "monospace" }}>
              أو افتح: /track?orderId=RJXXXXXX
            </p>
          </div>
        )}

        <div style={{ marginTop: 32, textAlign: "center" }}>
          <a href="/login" style={{ fontSize: 12, color: "#AAAAAA", textDecoration: "none" }}>
            دخول المتجر ←
          </a>
        </div>
      </div>
    </div>
  );
}
