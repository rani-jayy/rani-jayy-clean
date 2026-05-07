import { Link } from "wouter";
import { Zap, MapPin, Shield, Smartphone, BarChart3, ChevronLeft, CheckCircle2, Truck, Users, Clock } from "lucide-react";

const C = {
  bg: "#F4F0E8",
  primary: "#1B5E20",
  accent: "#2E7D32",
  card: "#FFFFFF",
  border: "#DDE8DD",
  text: "#1A1A1A",
  muted: "#6B7B6E",
  lightGreen: "#E8F5E9",
};

const features = [
  { icon: Zap, titleAr: "تتبع فوري", desc: "يرى العميل موقع السائق مباشرة على الخريطة، يُحدَّث كل 5 ثوانٍ." },
  { icon: Smartphone, titleAr: "تطبيق السائق", desc: "تطبيق جوال بسيط يبث الموقع GPS بضغطة واحدة." },
  { icon: Shield, titleAr: "مفتاح API آمن", desc: "كل متجر يحصل على مفتاح API فريد لإنشاء الطلبات بأمان." },
  { icon: MapPin, titleAr: "ودجت قابل للتضمين", desc: "أضف سطراً واحداً لموقعك وامنح عملاءك التتبع المباشر." },
  { icon: BarChart3, titleAr: "لوحة تحكم كاملة", desc: "أدِر الطلبات، عيِّن السائقين، وراقب التوصيلات لحظةً بلحظة." },
  { icon: Users, titleAr: "إدارة السائقين", desc: "أنشئ حسابات السائقين وتابع نشاطهم ومواقعهم بسهولة." },
];

const steps = [
  { num: "01", label: "إنشاء الطلب عبر API أو لوحة التحكم" },
  { num: "02", label: "تعيين سائق للطلب" },
  { num: "03", label: "السائق يبدأ التوصيل — GPS يبث مباشرة" },
  { num: "04", label: "العميل يتابع على الخريطة" },
  { num: "05", label: "السائق يؤكد التسليم — الجميع يُبلَّغ" },
];

export function Onboarding() {
  return (
    <div style={{ backgroundColor: C.bg, minHeight: "100vh", fontFamily: "system-ui, -apple-system, sans-serif", color: C.text, direction: "rtl" }}>

      {/* Navbar */}
      <nav style={{
        position: "sticky", top: 0, zIndex: 50,
        backgroundColor: "rgba(255,255,255,0.9)", backdropFilter: "blur(12px)",
        borderBottom: `1px solid ${C.border}`,
        padding: "0 24px",
      }}>
        <div style={{ maxWidth: 1100, margin: "0 auto", display: "flex", alignItems: "center", justifyContent: "space-between", height: 64 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <img src={`${import.meta.env.BASE_URL}logo.png`} alt="RANI JAYY!" style={{ width: 36, height: 36, objectFit: "contain" }} />
            <span style={{ fontWeight: 800, fontSize: 20, color: C.primary, letterSpacing: 1 }}>RANI JAYY!</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <Link href="/track">
              <span style={{ color: C.muted, fontSize: 14, fontWeight: 600, cursor: "pointer", padding: "8px 16px", borderRadius: 10, transition: "color .2s" }}>
                تتبع طلب
              </span>
            </Link>
            <Link href="/login">
              <span style={{
                backgroundColor: C.primary, color: "#FFF", fontSize: 14, fontWeight: 700,
                padding: "9px 20px", borderRadius: 10, cursor: "pointer",
              }}>
                دخول المتجر
              </span>
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section style={{ maxWidth: 1100, margin: "0 auto", padding: "72px 24px 80px", textAlign: "center" }}>
        <div style={{
          display: "inline-flex", alignItems: "center", gap: 8,
          backgroundColor: C.lightGreen, border: `1px solid ${C.border}`,
          color: C.primary, fontSize: 13, fontWeight: 700,
          padding: "6px 18px", borderRadius: 99, marginBottom: 28,
        }}>
          <span style={{ width: 7, height: 7, borderRadius: "50%", backgroundColor: C.primary, display: "inline-block", animation: "pulse 2s infinite" }} />
          منصة توصيل مباشر — الجزائر وشمال أفريقيا
        </div>

        <div style={{ marginBottom: 24 }}>
          <img src={`${import.meta.env.BASE_URL}logo.png`} alt="RANI JAYY!" style={{ width: 96, height: 96, objectFit: "contain", margin: "0 auto 16px" }} />
        </div>

        <h1 style={{ fontSize: 56, fontWeight: 900, color: C.primary, marginBottom: 12, lineHeight: 1.1, letterSpacing: -1 }}>
          RANI JAYY!
        </h1>
        <p style={{ fontSize: 22, fontWeight: 700, color: C.text, marginBottom: 16 }}>راني جاي!</p>
        <p style={{ fontSize: 18, color: C.muted, maxWidth: 580, margin: "0 auto 40px", lineHeight: 1.7 }}>
          امنح عملاءك تتبعاً حياً لكل توصيل. API واحد، سطر واحد، بدون بنية تحتية إضافية.
          مبني خصيصاً للمطاعم والمتاجر في الجزائر.
        </p>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 14, justifyContent: "center" }}>
          <Link href="/login">
            <span style={{
              display: "inline-flex", alignItems: "center", gap: 8,
              backgroundColor: C.primary, color: "#FFF",
              fontSize: 17, fontWeight: 800, padding: "16px 32px", borderRadius: 14, cursor: "pointer",
            }}>
              ابدأ مجاناً — دخول المتجر
              <ChevronLeft size={20} />
            </span>
          </Link>
          <Link href="/track">
            <span style={{
              display: "inline-flex", alignItems: "center", gap: 8,
              backgroundColor: C.card, color: C.primary,
              border: `1.5px solid ${C.border}`,
              fontSize: 17, fontWeight: 700, padding: "16px 32px", borderRadius: 14, cursor: "pointer",
            }}>
              تتبع طلب
            </span>
          </Link>
        </div>
      </section>

      {/* Stats bar */}
      <div style={{ backgroundColor: C.primary, padding: "24px 24px" }}>
        <div style={{ maxWidth: 1100, margin: "0 auto", display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 40 }}>
          {[
            { val: "5s", label: "تحديث الموقع" },
            { val: "API", label: "تكامل بسيط" },
            { val: "24/7", label: "توصيل مستمر" },
            { val: "100%", label: "مجاني للبدء" },
          ].map(s => (
            <div key={s.val} style={{ textAlign: "center" }}>
              <div style={{ fontSize: 26, fontWeight: 900, color: "#FFF", marginBottom: 4 }}>{s.val}</div>
              <div style={{ fontSize: 13, color: "rgba(255,255,255,.7)", fontWeight: 500 }}>{s.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* How It Works */}
      <section style={{ padding: "72px 24px" }}>
        <div style={{ maxWidth: 1100, margin: "0 auto" }}>
          <div style={{ textAlign: "center", marginBottom: 48 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 12, marginBottom: 12 }}>
              <div style={{ height: 1, width: 48, backgroundColor: C.primary }} />
              <span style={{ fontSize: 13, fontWeight: 700, color: C.primary, letterSpacing: 2, textTransform: "uppercase" }}>كيف يعمل</span>
              <div style={{ height: 1, width: 48, backgroundColor: C.primary }} />
            </div>
            <h2 style={{ fontSize: 32, fontWeight: 800, color: C.text, marginBottom: 8 }}>من الطلب إلى الباب في 5 خطوات</h2>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 16, justifyContent: "center" }}>
            {steps.map((step, i) => (
              <div key={step.num} style={{
                backgroundColor: C.card, border: `1.5px solid ${C.border}`,
                borderRadius: 18, padding: "24px 20px", textAlign: "center",
                flex: "1 1 160px", maxWidth: 200,
                boxShadow: "0 2px 8px rgba(0,0,0,.04)",
              }}>
                <div style={{
                  width: 44, height: 44, borderRadius: "50%", backgroundColor: C.primary,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  margin: "0 auto 14px",
                }}>
                  <span style={{ color: "#FFF", fontWeight: 900, fontSize: 15 }}>{step.num}</span>
                </div>
                <p style={{ fontSize: 14, fontWeight: 600, color: C.text, lineHeight: 1.5 }}>{step.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section style={{ backgroundColor: C.card, borderTop: `1px solid ${C.border}`, borderBottom: `1px solid ${C.border}`, padding: "72px 24px" }}>
        <div style={{ maxWidth: 1100, margin: "0 auto" }}>
          <div style={{ textAlign: "center", marginBottom: 48 }}>
            <h2 style={{ fontSize: 32, fontWeight: 800, color: C.text, marginBottom: 8 }}>كل ما تحتاجه</h2>
            <p style={{ color: C.muted, fontSize: 16 }}>منظومة توصيل متكاملة لمتجرك</p>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 20 }}>
            {features.map((f) => (
              <div key={f.titleAr} style={{
                backgroundColor: C.bg, border: `1.5px solid ${C.border}`,
                borderRadius: 18, padding: "24px",
                display: "flex", flexDirection: "column", gap: 12,
              }}>
                <div style={{
                  width: 48, height: 48, borderRadius: 14, backgroundColor: C.lightGreen,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  border: `1px solid ${C.border}`,
                }}>
                  <f.icon size={22} color={C.primary} />
                </div>
                <h3 style={{ fontSize: 17, fontWeight: 700, color: C.text }}>{f.titleAr}</h3>
                <p style={{ fontSize: 14, color: C.muted, lineHeight: 1.65 }}>{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* API Quickstart */}
      <section style={{ padding: "72px 24px" }}>
        <div style={{ maxWidth: 800, margin: "0 auto" }}>
          <div style={{ textAlign: "center", marginBottom: 40 }}>
            <h2 style={{ fontSize: 32, fontWeight: 800, color: C.text, marginBottom: 8 }}>التكامل في دقائق</h2>
            <p style={{ color: C.muted, fontSize: 16 }}>أنشئ طلباً من نظامك الحالي باستدعاء API واحد</p>
          </div>
          <div style={{
            backgroundColor: "#0F1117", borderRadius: 18, padding: "28px 24px",
            fontFamily: "monospace", fontSize: 14, lineHeight: 1.8, overflowX: "auto",
            direction: "ltr",
          }}>
            <div style={{ color: "#6B7B6E", marginBottom: 4 }}># إنشاء طلب جديد</div>
            <div><span style={{ color: "#F97316" }}>curl</span><span style={{ color: "#E0E0E0" }}> -X POST https://your-domain.replit.app/api/public/orders \</span></div>
            <div style={{ color: "#E0E0E0" }}>  -H <span style={{ color: "#22C55E" }}>"X-API-Key: your_api_key"</span> \</div>
            <div style={{ color: "#E0E0E0" }}>  -d <span style={{ color: "#22C55E" }}>'{`{"customerName":"اسم العميل","deliveryAddress":"عنوان التوصيل","customerPhone":"رقم الهاتف"}`}'</span></div>
            <div style={{ color: "#6B7B6E", marginTop: 16, marginBottom: 4 }}># الرد</div>
            <div style={{ color: "#60A5FA" }}>{`{ "orderId": "RJ4X7K2P", ... }`}</div>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 16, marginTop: 24, justifyContent: "center" }}>
            {["بدون Firebase", "بدون خوادم إضافية", "OpenStreetMap مجاناً"].map(item => (
              <div key={item} style={{ display: "flex", alignItems: "center", gap: 8, color: C.muted, fontSize: 14 }}>
                <CheckCircle2 size={16} color={C.primary} />
                {item}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Banner */}
      <section style={{ backgroundColor: C.primary, padding: "64px 24px", textAlign: "center" }}>
        <img src={`${import.meta.env.BASE_URL}logo.png`} alt="logo" style={{ width: 64, height: 64, margin: "0 auto 20px", objectFit: "contain" }} />
        <h2 style={{ fontSize: 36, fontWeight: 900, color: "#FFF", marginBottom: 12 }}>جاهز للانطلاق؟</h2>
        <p style={{ color: "rgba(255,255,255,.75)", fontSize: 17, marginBottom: 32 }}>
          سجّل دخولك بمفتاح API الخاص بمتجرك وابدأ التوصيل خلال دقائق.
        </p>
        <Link href="/login">
          <span style={{
            display: "inline-flex", alignItems: "center", gap: 8,
            backgroundColor: "#FFF", color: C.primary,
            fontSize: 17, fontWeight: 800, padding: "16px 36px", borderRadius: 14, cursor: "pointer",
          }}>
            ابدأ الآن
            <ChevronLeft size={20} />
          </span>
        </Link>
      </section>

      {/* Footer */}
      <footer style={{ borderTop: `1px solid ${C.border}`, padding: "24px", textAlign: "center" }}>
        <p style={{ color: C.muted, fontSize: 13 }}>RANI JAYY! — مبني للجزائر وشمال أفريقيا · OpenStreetMap</p>
      </footer>
    </div>
  );
}
