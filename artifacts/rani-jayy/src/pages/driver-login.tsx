import { useState } from "react";
import { useLocation, Link } from "wouter";
import { useAuth } from "@/contexts/auth";
import { Truck, Phone, Lock, AlertCircle, ChevronLeft } from "lucide-react";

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

export function DriverLogin() {
  const [phone, setPhone] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const { loginDriver } = useAuth();
  const [, navigate] = useLocation();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phone.trim() || pin.length < 6) return;
    setError(null);
    setIsLoading(true);
    try {
      await loginDriver(phone.trim(), pin.trim());
      navigate("/driver");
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
          <p style={{ color: C.muted, fontSize: 14 }}>تطبيق السائق</p>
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
              <Truck size={18} color={C.primary} />
            </div>
            <div>
              <div style={{ fontSize: 17, fontWeight: 700, color: C.text }}>تسجيل دخول السائق</div>
              <div style={{ fontSize: 13, color: C.muted }}>رقم الهاتف + رمز PIN</div>
            </div>
          </div>

          <form onSubmit={handleLogin} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {/* Phone */}
            <div>
              <label style={{ fontSize: 13, fontWeight: 600, color: C.primary, display: "flex", alignItems: "center", gap: 6, marginBottom: 8 }}>
                <Phone size={14} /> رقم الهاتف
              </label>
              <input
                value={phone}
                onChange={e => setPhone(e.target.value)}
                placeholder="+213 XX XX XX XX"
                type="tel"
                dir="ltr"
                inputMode="tel"
                autoComplete="tel"
                style={{
                  width: "100%", boxSizing: "border-box",
                  border: `1.5px solid ${C.border}`, borderRadius: 12,
                  padding: "14px 16px", fontSize: 16, textAlign: "center",
                  fontFamily: "monospace", color: C.text,
                  backgroundColor: C.bg, outline: "none",
                }}
              />
            </div>

            {/* PIN */}
            <div>
              <label style={{ fontSize: 13, fontWeight: 600, color: C.primary, display: "flex", alignItems: "center", gap: 6, marginBottom: 8 }}>
                <Lock size={14} /> رمز PIN (6 أرقام)
              </label>
              <input
                value={pin}
                onChange={e => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="• • • • • •"
                type="password"
                inputMode="numeric"
                dir="ltr"
                maxLength={6}
                autoComplete="current-password"
                style={{
                  width: "100%", boxSizing: "border-box",
                  border: `1.5px solid ${C.border}`, borderRadius: 12,
                  padding: "14px 16px", fontSize: 22, textAlign: "center",
                  letterSpacing: 12, fontFamily: "monospace",
                  color: C.primary, backgroundColor: C.bg, outline: "none",
                }}
              />
              <p style={{ fontSize: 12, color: C.muted, marginTop: 6, textAlign: "center" }}>
                رمز PIN يمنحه لك مدير المتجر
              </p>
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
              disabled={!phone.trim() || pin.length < 6 || isLoading}
              style={{
                backgroundColor: C.primary, color: "#FFF",
                border: "none", borderRadius: 14, padding: "16px",
                fontSize: 16, fontWeight: 700, cursor: "pointer",
                display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
                opacity: (!phone.trim() || pin.length < 6 || isLoading) ? 0.5 : 1,
                transition: "opacity .2s",
              }}
            >
              {isLoading ? "جاري الدخول..." : (
                <>دخول <ChevronLeft size={18} /></>
              )}
            </button>
          </form>
        </div>

        {/* Link back */}
        <div style={{ textAlign: "center" }}>
          <Link href="/login">
            <span style={{ color: C.muted, fontSize: 13, cursor: "pointer", textDecoration: "underline" }}>
              ← دخول المتجر
            </span>
          </Link>
        </div>
      </div>
    </div>
  );
}
