import { useState } from "react";
import { useLocation } from "wouter";
import { ArrowLeft, MapPin, User, Phone, FileText, CheckCircle, ExternalLink } from "lucide-react";
import { useCart } from "@/lib/cart";

type Step = "details" | "confirm" | "success";

interface OrderDetails {
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  notes: string;
}

const API_BASE = import.meta.env.BASE_URL.replace(/\/$/, "").replace("/gosto-food", "");
const RANI_JAYY_TRACK_URL = `${window.location.origin}/track`;

export default function Checkout() {
  const [, navigate] = useLocation();
  const { items, total, clear } = useCart();
  const [step, setStep] = useState<Step>("details");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [trackingCode, setTrackingCode] = useState("");
  const [form, setForm] = useState<OrderDetails>({
    customerName: "",
    customerPhone: "",
    deliveryAddress: "",
    notes: "",
  });

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  }

  function handleNext(e: React.FormEvent) {
    e.preventDefault();
    if (!form.customerName.trim() || !form.customerPhone.trim() || !form.deliveryAddress.trim()) {
      setError("الرجاء ملء جميع الحقول المطلوبة.");
      return;
    }
    setError("");
    setStep("confirm");
  }

  async function handlePlaceOrder() {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${API_BASE}/api/gosto/order`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: form.customerName.trim(),
          customerPhone: form.customerPhone.trim(),
          deliveryAddress: form.deliveryAddress.trim(),
          notes: form.notes.trim() || null,
          items: items.map((ci) => ({
            id: ci.item.id,
            name: ci.item.name,
            qty: ci.quantity,
            price: ci.item.price,
          })),
          totalAmount: total,
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error((data as { error?: string }).error ?? "Failed to place order");
      }

      const data = await res.json() as { orderId: string };
      setTrackingCode(data.orderId);
      clear();
      setStep("success");
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : "فشل إرسال الطلب. حاول مرة أخرى.");
    } finally {
      setLoading(false);
    }
  }

  if (items.length === 0 && step !== "success") {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-4 text-center p-4">
        <div className="text-6xl">🛒</div>
        <h2 className="text-xl font-black">السلة فارغة</h2>
        <p className="text-muted-foreground text-sm">أضف بعض الأصناف قبل الإكمال.</p>
        <button onClick={() => navigate("/")} className="bg-primary text-white px-6 py-3 rounded-xl font-bold">
          العودة للقائمة
        </button>
      </div>
    );
  }

  if (step === "success") {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-6 text-center p-6">
        <div className="w-20 h-20 bg-green-500/10 rounded-full flex items-center justify-center">
          <CheckCircle size={40} className="text-green-400" />
        </div>
        <div>
          <h1 className="text-3xl font-black mb-2">تم الطلب! 🎉</h1>
          <p className="text-muted-foreground">طلبك قيد التحضير. تابعه مباشرة على RANI JAYY.</p>
        </div>

        <div className="bg-card border border-border rounded-2xl p-6 w-full max-w-sm space-y-3">
          <p className="text-xs text-muted-foreground">رمز التتبع الخاص بك</p>
          <p className="font-mono font-black text-primary text-3xl tracking-widest">{trackingCode}</p>
          <p className="text-xs text-muted-foreground">
            أدخل هذا الرمز في صفحة التتبع لمتابعة السائق على الخريطة مباشرة.
          </p>
        </div>

        <div className="flex flex-col gap-3 w-full max-w-sm">
          <a
            href={`${RANI_JAYY_TRACK_URL}?orderId=${trackingCode}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 bg-primary text-white py-4 rounded-xl font-black text-base"
          >
            تتبع طلبي الآن
            <ExternalLink size={16} />
          </a>
          <button
            onClick={() => navigate("/")}
            className="bg-card border border-border py-3 rounded-xl font-bold text-sm hover:bg-secondary transition-colors"
          >
            طلب المزيد
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-md border-b border-border">
        <div className="max-w-2xl mx-auto px-4 h-14 flex items-center gap-3">
          <button
            onClick={() => (step === "confirm" ? setStep("details") : navigate("/"))}
            className="p-2 rounded-xl hover:bg-secondary transition-colors"
          >
            <ArrowLeft size={18} />
          </button>
          <h1 className="font-black text-lg">
            {step === "details" ? "بياناتك" : "تأكيد الطلب"}
          </h1>
          <div className="ml-auto flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${step === "details" ? "bg-primary" : "bg-green-400"}`} />
            <div className={`w-8 h-0.5 ${step === "confirm" ? "bg-primary" : "bg-border"}`} />
            <div className={`w-2 h-2 rounded-full ${step === "confirm" ? "bg-primary" : "bg-border"}`} />
          </div>
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-4 py-6 space-y-4">
        {step === "details" && (
          <form onSubmit={handleNext} className="space-y-4">
            <div className="bg-card border border-border rounded-2xl p-5 space-y-4">
              <h2 className="font-bold flex items-center gap-2">
                <User size={16} className="text-primary" /> معلومات التواصل
              </h2>
              <div className="space-y-3">
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">الاسم الكامل *</label>
                  <input
                    name="customerName"
                    value={form.customerName}
                    onChange={handleChange}
                    placeholder="أحمد بن علي"
                    className="w-full bg-secondary border border-border rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-primary transition-colors"
                  />
                </div>
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">
                    <Phone size={11} className="inline mr-1" />رقم الهاتف *
                  </label>
                  <input
                    name="customerPhone"
                    value={form.customerPhone}
                    onChange={handleChange}
                    placeholder="+213 XX XX XX XX"
                    type="tel"
                    className="w-full bg-secondary border border-border rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-primary transition-colors"
                  />
                </div>
              </div>
            </div>

            <div className="bg-card border border-border rounded-2xl p-5 space-y-3">
              <h2 className="font-bold flex items-center gap-2">
                <MapPin size={16} className="text-primary" /> عنوان التوصيل *
              </h2>
              <input
                name="deliveryAddress"
                value={form.deliveryAddress}
                onChange={handleChange}
                placeholder="الشارع، الحي، المدينة..."
                className="w-full bg-secondary border border-border rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-primary transition-colors"
              />
            </div>

            <div className="bg-card border border-border rounded-2xl p-5 space-y-3">
              <h2 className="font-bold flex items-center gap-2">
                <FileText size={16} className="text-primary" />
                ملاحظات <span className="text-muted-foreground font-normal text-sm">(اختياري)</span>
              </h2>
              <textarea
                name="notes"
                value={form.notes}
                onChange={handleChange}
                placeholder="بدون بصل من فضلك، صوص إضافي..."
                rows={3}
                className="w-full bg-secondary border border-border rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-primary transition-colors resize-none"
              />
            </div>

            {error && (
              <p className="text-sm text-destructive bg-destructive/10 px-4 py-3 rounded-xl">{error}</p>
            )}

            <button
              type="submit"
              className="w-full bg-primary hover:bg-primary/90 text-white py-4 rounded-xl font-black text-base transition-all active:scale-[0.98]"
            >
              مراجعة الطلب ←
            </button>
          </form>
        )}

        {step === "confirm" && (
          <div className="space-y-4">
            <div className="bg-card border border-border rounded-2xl p-5">
              <h2 className="font-bold mb-4">ملخص الطلب</h2>
              <div className="space-y-3">
                {items.map(({ item, quantity }) => (
                  <div key={item.id} className="flex items-center gap-3">
                    <span className="text-2xl">{item.emoji}</span>
                    <div className="flex-1">
                      <p className="text-sm font-semibold">{item.name}</p>
                      <p className="text-xs text-muted-foreground">×{quantity}</p>
                    </div>
                    <p className="font-bold text-sm">{(item.price * quantity).toLocaleString()} DA</p>
                  </div>
                ))}
              </div>
              <div className="border-t border-border mt-4 pt-4 flex justify-between font-black">
                <span>المجموع</span>
                <span className="text-primary">{total.toLocaleString()} DA</span>
              </div>
            </div>

            <div className="bg-card border border-border rounded-2xl p-5 space-y-3">
              <h2 className="font-bold">تفاصيل التوصيل</h2>
              <div className="space-y-2 text-sm">
                <div className="flex gap-2"><span className="text-muted-foreground w-20 shrink-0">الاسم</span><span className="font-semibold">{form.customerName}</span></div>
                <div className="flex gap-2"><span className="text-muted-foreground w-20 shrink-0">الهاتف</span><span className="font-semibold">{form.customerPhone}</span></div>
                <div className="flex gap-2"><span className="text-muted-foreground w-20 shrink-0">العنوان</span><span className="font-semibold">{form.deliveryAddress}</span></div>
                {form.notes && <div className="flex gap-2"><span className="text-muted-foreground w-20 shrink-0">ملاحظات</span><span className="font-semibold">{form.notes}</span></div>}
              </div>
            </div>

            <div className="bg-card border border-border rounded-2xl p-5">
              <div className="flex items-center justify-between">
                <span className="font-bold">طريقة الدفع</span>
                <span className="bg-secondary px-3 py-1 rounded-lg text-sm font-semibold">💵 الدفع عند الاستلام</span>
              </div>
            </div>

            {error && (
              <p className="text-sm text-destructive bg-destructive/10 px-4 py-3 rounded-xl">{error}</p>
            )}

            <button
              onClick={handlePlaceOrder}
              disabled={loading}
              className="w-full bg-primary hover:bg-primary/90 text-white py-4 rounded-xl font-black text-base transition-all active:scale-[0.98] disabled:opacity-60"
            >
              {loading ? "جاري إرسال الطلب..." : "🎉 تأكيد الطلب"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
