import { useState } from "react";
import { useLocation, Link } from "wouter";
import { useAuth } from "@/contexts/auth";
import { Lock, AlertCircle, ChevronLeft, Truck } from "lucide-react";

const C = {
  bg: "#F4F0E8",
  primary: "#1B5E20",
  card: "#FFFFFF",
  border: "#DDE8DD",
  text: "#1A1A1A",
  muted: "#6B7B6E",
  lightGreen: "#E8F5E9",
  error: "#C62828",
};

export function Login() {
  const [apiKey, setApiKey] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const { loginRestaurant } = useAuth();
  const [, navigate] = useLocation();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!apiKey.trim()) return;
    setError(null);
    setIsLoading(true);
    try {
      await loginRestaurant(apiKey.trim());
      navigate("/orders");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "فشل تسجيل الدخول");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: "100vh", backgroundColor: C.bg, display: "flex",
      flexDirection: "column", alignItems: "center", justifyContent: "center",
      padding: "24px", fontFamily: "system-ui, -apple-system, sans-serif", direction: "rtl",
    }}>
      <div style={{ width: "100%", maxWidth: 400, display: "flex", flexDirection: "column", gap: 28 }}>

        {/* Header */}
        <div style={{ textAlign: "center" }}>
          <img
            src={`${import.meta.env.BASE_URL}logo.png`}
            alt="RANI JAYY!"
            style={{ width: 80, height: 80, objectFit: "contain", margin: "0 auto 16px" }}
          />
          <h1 style={{ fontSize: 28, fontWeight: 900, color: C.primary, letterSpacing: 1, marginBottom: 4 }}>RANI JAYY!</h1>
          <p style={{ color: C.muted, fontSize: 14 }}>لوحة تحكم المطعم / المتجر</p>
        </div>

        {/* Card */}
        <div style={{
          backgroundColor: C.card, borderRadius: 20, padding: "28px 24px",
          border: `1.5px solid ${C.border}`,
          boxShadow: "0 4px 16px rgba(0,0,0,.06)",
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 20 }}>
            <div style={{
              width: 40, height: 40, borderRadius: 12, backgroundColor: C.lightGreen,
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <Lock size={18} color={C.primary} />
            </div>
            <div>
              <div style={{ fontSize: 17, fontWeight: 700, color: C.text }}>دخول المتجر</div>
              <div style={{ fontSize: 13, color: C.muted }}>أدخل مفتاح API الخاص بمتجرك</div>
            </div>
          </div>

          <form onSubmit={handleLogin} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div>
              <label style={{ fontSize: 13, fontWeight: 600, color: C.primary, display: "block", marginBottom: 8 }}>
                مفتاح API
              </label>
              <input
                value={apiKey}
                onChange={e => setApiKey(e.target.value)}
                placeholder="rj_xxxxxxxxxxxxxxxx"
                dir="ltr"
                autoComplete="off"
                style={{
                  width: "100%", boxSizing: "border-box",
                  border: `1.5px solid ${C.border}`, borderRadius: 12,
                  padding: "14px 16px", fontSize: 14,
                  fontFamily: "monospace", color: C.text,
                  backgroundColor: C.bg, outline: "none",
                }}
              />
            </div>

            {error && (
              <div style={{
                display: "flex", alignItems: "flex-start", gap: 10,
                backgroundColor: "rgba(198,40,40,.08)", border: "1px solid rgba(198,40,40,.2)",
                borderRadius: 12, padding: "12px 14px",
              }}>
                <AlertCircle size={16} color={C.error} style={{ flexShrink: 0, marginTop: 1 }} />
                <span style={{ color: C.error, fontSize: 14 }}>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={!apiKey.trim() || isLoading}
              style={{
                backgroundColor: C.primary, color: "#FFF",
                border: "none", borderRadius: 14, padding: "16px",
                fontSize: 16, fontWeight: 700, cursor: "pointer",
                display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
                opacity: (!apiKey.trim() || isLoading) ? 0.5 : 1,
                transition: "opacity .2s",
              }}
            >
              {isLoading ? "جاري الدخول..." : (
                <>دخول <ChevronLeft size={18} /></>
              )}
            </button>
          </form>
        </div>

        {/* Divider + other links */}
        <div style={{ textAlign: "center", display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ flex: 1, height: 1, backgroundColor: C.border }} />
            <span style={{ fontSize: 12, color: C.muted }}>أو</span>
            <div style={{ flex: 1, height: 1, backgroundColor: C.border }} />
          </div>
          <Link href="/driver/login">
            <div style={{
              display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
              backgroundColor: C.card, border: `1.5px solid ${C.border}`,
              borderRadius: 14, padding: "14px",
              cursor: "pointer", color: C.text, fontSize: 14, fontWeight: 600,
            }}>
              <Truck size={17} color={C.primary} />
              أنا سائق — دخول هنا
            </div>
          </Link>
          <Link href="/track">
            <span style={{ color: C.muted, fontSize: 13, cursor: "pointer", textDecoration: "underline" }}>
              تتبع طلب
            </span>
          </Link>
        </div>
      </div>
    </div>
  );
}
