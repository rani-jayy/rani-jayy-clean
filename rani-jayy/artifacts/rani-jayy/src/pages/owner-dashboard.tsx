import { useState, useEffect, useCallback } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ShieldCheck, LogOut, Store, Users,
  ToggleLeft, ToggleRight, Calendar, CheckCircle2,
  XCircle, AlertTriangle, RefreshCw, Copy, ChevronDown, ChevronUp, Plus, Key, Trash2,
} from "lucide-react";

interface RestaurantRecord {
  id: number;
  name: string;
  address: string | null;
  phone: string | null;
  apiKey: string;
  isActive: boolean;
  subscriptionPlan: string | null;
  subscriptionStart: string | null;
  subscriptionEnd: string | null;
  subscriptionStatus: "none" | "active" | "upcoming" | "expired";
  totalOrders: number;
  activeOrders: number;
  createdAt: string;
}

function toInputDate(iso: string | null): string {
  if (!iso) return "";
  return iso.slice(0, 10);
}

function formatDate(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("ar-DZ", { day: "numeric", month: "long", year: "numeric" });
}

function subStatusBadge(status: RestaurantRecord["subscriptionStatus"], isActive: boolean) {
  if (!isActive) return <Badge className="bg-red-500/15 text-red-400 border-red-500/30 text-xs">متوقف</Badge>;
  if (status === "active") return <Badge className="bg-green-500/15 text-green-400 border-green-500/30 text-xs">✅ نشط</Badge>;
  if (status === "upcoming") return <Badge className="bg-blue-500/15 text-blue-400 border-blue-500/30 text-xs">🕐 قادم</Badge>;
  if (status === "expired") return <Badge className="bg-orange-500/15 text-orange-400 border-orange-500/30 text-xs">⚠️ منتهي</Badge>;
  return <Badge className="bg-muted text-muted-foreground border-border text-xs">بدون اشتراك</Badge>;
}

function DeleteConfirmModal({
  restaurantName,
  onConfirm,
  onCancel,
  deleting,
}: {
  restaurantName: string;
  onConfirm: () => void;
  onCancel: () => void;
  deleting: boolean;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      onClick={e => { if (e.target === e.currentTarget) onCancel(); }}
    >
      <Card className="w-full max-w-sm border-red-500/30 shadow-2xl">
        <CardContent className="pt-6 space-y-4">
          <div className="flex flex-col items-center text-center gap-3">
            <div className="h-14 w-14 rounded-full bg-red-500/15 flex items-center justify-center">
              <Trash2 className="h-7 w-7 text-red-400" />
            </div>
            <div>
              <h3 className="font-bold text-foreground text-lg">حذف المطعم؟</h3>
              <p className="text-sm text-muted-foreground mt-1">
                سيتم حذف <span className="font-semibold text-foreground">«{restaurantName}»</span> نهائياً.
                <br />هذا الإجراء لا يمكن التراجع عنه.
              </p>
            </div>
          </div>
          <div className="flex gap-2 pt-1">
            <Button
              variant="outline"
              className="flex-1"
              onClick={onCancel}
              disabled={deleting}
            >
              إلغاء
            </Button>
            <Button
              className="flex-1 bg-red-600 hover:bg-red-700 text-white"
              onClick={onConfirm}
              disabled={deleting}
            >
              {deleting ? "جاري الحذف..." : "نعم، احذف"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function RestaurantCard({
  r,
  ownerSecret,
  onUpdated,
  onDeleted,
}: {
  r: RestaurantRecord;
  ownerSecret: string;
  onUpdated: () => void;
  onDeleted: (id: number) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [form, setForm] = useState({
    subscriptionStart: toInputDate(r.subscriptionStart),
    subscriptionEnd: toInputDate(r.subscriptionEnd),
    subscriptionPlan: r.subscriptionPlan ?? "",
  });

  const patch = useCallback(
    async (body: object) => {
      const res = await fetch(`/api/owner/restaurants/${r.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-owner-secret": ownerSecret,
        },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error("فشل التحديث");
      onUpdated();
    },
    [r.id, ownerSecret, onUpdated]
  );

  const handleToggle = async () => {
    setToggling(true);
    try {
      await patch({ isActive: !r.isActive });
    } finally {
      setToggling(false);
    }
  };

  const handleSaveSubscription = async () => {
    setSaving(true);
    try {
      await patch({
        subscriptionStart: form.subscriptionStart || null,
        subscriptionEnd: form.subscriptionEnd || null,
        subscriptionPlan: form.subscriptionPlan.trim() || null,
      });
      setExpanded(false);
    } finally {
      setSaving(false);
    }
  };

  const copyKey = () => {
    navigator.clipboard.writeText(r.apiKey);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      const res = await fetch(`/api/owner/restaurants/${r.id}`, {
        method: "DELETE",
        headers: { "x-owner-secret": ownerSecret },
      });
      if (!res.ok) {
        const text = await res.text();
        let msg = "فشل الحذف";
        try { msg = (JSON.parse(text) as { error?: string }).error ?? msg; } catch {}
        throw new Error(msg);
      }
      onDeleted(r.id);
    } catch (err) {
      alert(err instanceof Error ? err.message : "خطأ غير متوقع");
    } finally {
      setDeleting(false);
      setShowDeleteConfirm(false);
    }
  };

  const daysLeft =
    r.subscriptionEnd && r.subscriptionStatus === "active"
      ? Math.ceil((new Date(r.subscriptionEnd).getTime() - Date.now()) / 86400000)
      : null;

  return (
    <Card className={`border transition-all ${r.isActive ? "border-border" : "border-red-500/20 bg-red-500/3"}`}>
      <CardContent className="pt-5 space-y-4">
        {/* Header row */}
        <div className="flex items-start gap-3">
          <div className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${
            r.isActive ? "bg-violet-500/15" : "bg-red-500/10"
          }`}>
            <Store className={`h-5 w-5 ${r.isActive ? "text-violet-400" : "text-red-400"}`} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-bold text-foreground text-base leading-tight">{r.name}</h3>
              {subStatusBadge(r.subscriptionStatus, r.isActive)}
            </div>
            {r.address && <p className="text-xs text-muted-foreground mt-0.5">{r.address}</p>}
            {r.phone && <p className="text-xs text-muted-foreground/70 font-mono">{r.phone}</p>}
          </div>
          {/* Actions */}
          <div className="flex items-center gap-1 shrink-0">
            <button
              onClick={handleToggle}
              disabled={toggling}
              title={r.isActive ? "إيقاف الخدمة" : "تفعيل الخدمة"}
              className="disabled:opacity-50 transition-opacity"
            >
              {r.isActive ? (
                <ToggleRight className="h-8 w-8 text-green-400 hover:text-green-300 transition-colors" />
              ) : (
                <ToggleLeft className="h-8 w-8 text-muted-foreground hover:text-foreground transition-colors" />
              )}
            </button>
            <button
              onClick={() => setShowDeleteConfirm(true)}
              title="حذف المطعم"
              className="p-1.5 rounded-lg text-muted-foreground hover:text-red-400 hover:bg-red-500/10 transition-colors"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-3 gap-2">
          <div className="bg-muted/40 rounded-lg px-3 py-2 text-center">
            <p className="text-lg font-black text-foreground">{r.totalOrders}</p>
            <p className="text-[10px] text-muted-foreground">إجمالي الطلبات</p>
          </div>
          <div className="bg-muted/40 rounded-lg px-3 py-2 text-center">
            <p className="text-lg font-black text-orange-400">{r.activeOrders}</p>
            <p className="text-[10px] text-muted-foreground">طلبات نشطة</p>
          </div>
          <div className="bg-muted/40 rounded-lg px-3 py-2 text-center">
            <p className="text-lg font-black text-foreground">{daysLeft ?? "—"}</p>
            <p className="text-[10px] text-muted-foreground">أيام متبقية</p>
          </div>
        </div>

        {/* Subscription summary */}
        <div className="flex items-center gap-2 text-xs text-muted-foreground border-t border-border pt-3">
          <Calendar className="h-3.5 w-3.5 shrink-0" />
          <span>
            {r.subscriptionStart && r.subscriptionEnd
              ? `${formatDate(r.subscriptionStart)} ← → ${formatDate(r.subscriptionEnd)}`
              : "لا يوجد اشتراك محدد"}
          </span>
          {r.subscriptionPlan && (
            <Badge variant="outline" className="text-[10px] mr-auto">{r.subscriptionPlan}</Badge>
          )}
        </div>

        {/* API Key */}
        <div className="flex items-center gap-2 bg-muted/30 rounded-lg px-3 py-2">
          <code className="text-[11px] font-mono text-muted-foreground flex-1 truncate">{r.apiKey}</code>
          <button onClick={copyKey} className="text-muted-foreground hover:text-foreground shrink-0" title="نسخ">
            {copied ? <CheckCircle2 className="h-3.5 w-3.5 text-green-400" /> : <Copy className="h-3.5 w-3.5" />}
          </button>
        </div>

        {/* Expand subscription editor */}
        <button
          onClick={() => setExpanded(e => !e)}
          className="w-full flex items-center justify-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors py-1"
        >
          <Calendar className="h-3.5 w-3.5" />
          تعديل الاشتراك
          {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </button>

        {expanded && (
          <div className="space-y-3 border-t border-border pt-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-muted-foreground block mb-1">تاريخ البداية</label>
                <Input
                  type="date"
                  value={form.subscriptionStart}
                  onChange={e => setForm(f => ({ ...f, subscriptionStart: e.target.value }))}
                  className="h-9 text-sm"
                  dir="ltr"
                />
              </div>
              <div>
                <label className="text-xs text-muted-foreground block mb-1">تاريخ الانتهاء</label>
                <Input
                  type="date"
                  value={form.subscriptionEnd}
                  onChange={e => setForm(f => ({ ...f, subscriptionEnd: e.target.value }))}
                  className="h-9 text-sm"
                  dir="ltr"
                />
              </div>
            </div>
            <div>
              <label className="text-xs text-muted-foreground block mb-1">الخطة (اختياري)</label>
              <Input
                value={form.subscriptionPlan}
                onChange={e => setForm(f => ({ ...f, subscriptionPlan: e.target.value }))}
                placeholder="مثال: شهري، سنوي..."
                className="h-9 text-sm"
              />
            </div>
            <div className="flex gap-2">
              <Button
                size="sm"
                className="flex-1 bg-violet-600 hover:bg-violet-700 text-white"
                onClick={handleSaveSubscription}
                disabled={saving}
              >
                {saving ? "جاري الحفظ..." : "حفظ الاشتراك"}
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setExpanded(false)}
              >
                إلغاء
              </Button>
            </div>
          </div>
        )}
      </CardContent>

      {showDeleteConfirm && (
        <DeleteConfirmModal
          restaurantName={r.name}
          onConfirm={handleDelete}
          onCancel={() => setShowDeleteConfirm(false)}
          deleting={deleting}
        />
      )}
    </Card>
  );
}

function CreateRestaurantModal({
  ownerSecret,
  onCreated,
  onClose,
}: {
  ownerSecret: string;
  onCreated: (r: RestaurantRecord) => void;
  onClose: () => void;
}) {
  const [form, setForm] = useState({ name: "", address: "", phone: "" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<RestaurantRecord | null>(null);
  const [keyCopied, setKeyCopied] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/owner/restaurants", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-owner-secret": ownerSecret,
        },
        body: JSON.stringify({
          name: form.name.trim(),
          address: form.address.trim() || null,
          phone: form.phone.trim() || null,
        }),
      });
      const text = await res.text();
      let data: RestaurantRecord;
      try { data = JSON.parse(text); } catch { throw new Error("خطأ في الاستجابة"); }
      if (!res.ok) throw new Error((data as unknown as { error?: string }).error ?? "فشل الإنشاء");
      setCreated(data);
      onCreated(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "خطأ غير متوقع");
    } finally {
      setSaving(false);
    }
  };

  const copyKey = () => {
    if (!created) return;
    navigator.clipboard.writeText(created.apiKey);
    setKeyCopied(true);
    setTimeout(() => setKeyCopied(false), 2000);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <Card className="w-full max-w-md border-border shadow-2xl">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <div className="h-8 w-8 rounded-lg bg-violet-600/20 flex items-center justify-center">
              <Plus className="h-4 w-4 text-violet-400" />
            </div>
            إضافة مطعم / متجر جديد
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {!created ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="text-xs text-muted-foreground block mb-1.5">اسم المطعم / المتجر *</label>
                <Input
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  placeholder="مثال: بيتزا الجزائر"
                  required
                  autoFocus
                />
              </div>
              <div>
                <label className="text-xs text-muted-foreground block mb-1.5">العنوان (اختياري)</label>
                <Input
                  value={form.address}
                  onChange={e => setForm(f => ({ ...f, address: e.target.value }))}
                  placeholder="الولاية، المدينة..."
                />
              </div>
              <div>
                <label className="text-xs text-muted-foreground block mb-1.5">رقم الهاتف (اختياري)</label>
                <Input
                  value={form.phone}
                  onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
                  placeholder="+213 XX XX XX XX"
                  dir="ltr"
                />
              </div>
              {error && (
                <div className="flex items-center gap-2 text-sm text-destructive bg-destructive/10 px-3 py-2 rounded-lg">
                  <XCircle className="h-4 w-4 shrink-0" />
                  {error}
                </div>
              )}
              <div className="flex gap-2 pt-1">
                <Button
                  type="submit"
                  disabled={saving || !form.name.trim()}
                  className="flex-1 bg-violet-600 hover:bg-violet-700 text-white"
                >
                  {saving ? "جاري الإنشاء..." : "إنشاء المطعم"}
                </Button>
                <Button type="button" variant="outline" onClick={onClose}>
                  إلغاء
                </Button>
              </div>
            </form>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center gap-3 p-3 bg-green-500/10 border border-green-500/20 rounded-xl">
                <CheckCircle2 className="h-6 w-6 text-green-400 shrink-0" />
                <div>
                  <p className="font-bold text-foreground text-sm">{created.name}</p>
                  <p className="text-xs text-muted-foreground">تم الإنشاء بنجاح!</p>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-1.5 text-xs text-amber-400">
                  <Key className="h-3.5 w-3.5" />
                  <span className="font-semibold">مفتاح API — احفظه الآن لن يظهر مرة أخرى!</span>
                </div>
                <div className="flex items-center gap-2 bg-muted/50 border border-border rounded-lg px-3 py-3">
                  <code className="text-sm font-mono text-foreground flex-1 break-all">{created.apiKey}</code>
                  <button
                    onClick={copyKey}
                    className="shrink-0 text-muted-foreground hover:text-foreground transition-colors"
                    title="نسخ المفتاح"
                  >
                    {keyCopied ? (
                      <CheckCircle2 className="h-4 w-4 text-green-400" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </button>
                </div>
                <p className="text-xs text-muted-foreground">
                  شارك هذا المفتاح مع صاحب المطعم للدخول إلى لوحة التحكم.
                </p>
              </div>

              <Button className="w-full" onClick={onClose}>
                حسناً، تم ✓
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export function OwnerDashboard() {
  const [, navigate] = useLocation();
  const [restaurants, setRestaurants] = useState<RestaurantRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [showCreate, setShowCreate] = useState(false);

  const ownerSecret = sessionStorage.getItem("rj_owner_secret") ?? "";

  const fetchRestaurants = useCallback(async () => {
    try {
      const res = await fetch("/api/owner/restaurants", {
        headers: { "x-owner-secret": ownerSecret },
      });
      if (res.status === 401) {
        sessionStorage.removeItem("rj_owner_secret");
        navigate("/owner/login");
        return;
      }
      if (!res.ok) throw new Error("فشل جلب البيانات");
      const data = await res.json();
      setRestaurants(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "خطأ غير متوقع");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [ownerSecret, navigate]);

  useEffect(() => {
    if (!ownerSecret) {
      navigate("/owner/login");
      return;
    }
    fetchRestaurants();
  }, [ownerSecret, fetchRestaurants, navigate]);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchRestaurants();
  };

  const handleLogout = () => {
    sessionStorage.removeItem("rj_owner_secret");
    navigate("/owner/login");
  };

  // Summary stats
  const totalRestaurants = restaurants.length;
  const activeRestaurants = restaurants.filter(r => r.isActive).length;
  const activeSubs = restaurants.filter(r => r.subscriptionStatus === "active").length;
  const expiredSubs = restaurants.filter(r => r.subscriptionStatus === "expired").length;

  return (
    <div className="min-h-screen bg-background dark" dir="rtl">
      {/* Top bar */}
      <div className="border-b border-border bg-card">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center gap-3">
          <div className="h-8 w-8 rounded-lg bg-violet-600 flex items-center justify-center shrink-0">
            <ShieldCheck className="h-4 w-4 text-white" />
          </div>
          <div className="flex-1">
            <h1 className="text-sm font-black text-foreground leading-none">لوحة المالك</h1>
            <p className="text-[11px] text-muted-foreground">RANI JAYY! Owner Panel</p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleRefresh}
            disabled={refreshing}
            className="h-8 w-8 p-0"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleLogout}
            className="h-8 gap-1.5 text-muted-foreground hover:text-foreground text-xs"
          >
            <LogOut className="h-3.5 w-3.5" />
            خروج
          </Button>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">

        {/* Summary Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Card className="border-border">
            <CardContent className="pt-4 pb-4 text-center">
              <Store className="h-5 w-5 text-violet-400 mx-auto mb-1" />
              <p className="text-2xl font-black text-foreground">{totalRestaurants}</p>
              <p className="text-[11px] text-muted-foreground">إجمالي المطاعم</p>
            </CardContent>
          </Card>
          <Card className="border-border">
            <CardContent className="pt-4 pb-4 text-center">
              <CheckCircle2 className="h-5 w-5 text-green-400 mx-auto mb-1" />
              <p className="text-2xl font-black text-green-400">{activeRestaurants}</p>
              <p className="text-[11px] text-muted-foreground">خدمة مفعّلة</p>
            </CardContent>
          </Card>
          <Card className="border-border">
            <CardContent className="pt-4 pb-4 text-center">
              <Calendar className="h-5 w-5 text-blue-400 mx-auto mb-1" />
              <p className="text-2xl font-black text-blue-400">{activeSubs}</p>
              <p className="text-[11px] text-muted-foreground">اشتراك نشط</p>
            </CardContent>
          </Card>
          <Card className="border-border">
            <CardContent className="pt-4 pb-4 text-center">
              <AlertTriangle className="h-5 w-5 text-orange-400 mx-auto mb-1" />
              <p className="text-2xl font-black text-orange-400">{expiredSubs}</p>
              <p className="text-[11px] text-muted-foreground">اشتراك منتهي</p>
            </CardContent>
          </Card>
        </div>

        {/* Section header */}
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-foreground flex items-center gap-2">
            <Users className="h-4 w-4 text-violet-400" />
            المطاعم المشتركة
          </h2>
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">{totalRestaurants} مطعم</span>
            <Button
              size="sm"
              onClick={() => setShowCreate(true)}
              className="h-8 gap-1.5 bg-violet-600 hover:bg-violet-700 text-white text-xs"
            >
              <Plus className="h-3.5 w-3.5" />
              إضافة مطعم
            </Button>
          </div>
        </div>

        {/* Loading */}
        {loading && (
          <div className="flex flex-col items-center py-16 gap-3">
            <div className="h-10 w-10 rounded-full border-4 border-violet-500 border-t-transparent animate-spin" />
            <p className="text-muted-foreground text-sm">جاري التحميل...</p>
          </div>
        )}

        {/* Error */}
        {error && (
          <Card className="border-destructive/30 bg-destructive/5">
            <CardContent className="py-5 flex items-center gap-2 text-destructive">
              <XCircle className="h-4 w-4 shrink-0" />
              <span className="text-sm">{error}</span>
            </CardContent>
          </Card>
        )}

        {/* Empty */}
        {!loading && !error && restaurants.length === 0 && (
          <Card className="border-border">
            <CardContent className="py-12 text-center space-y-2">
              <Store className="h-10 w-10 text-muted-foreground/30 mx-auto" />
              <p className="text-muted-foreground text-sm">لا يوجد مطاعم مسجلة بعد</p>
            </CardContent>
          </Card>
        )}

        {/* Restaurant list */}
        {!loading && !error && restaurants.length > 0 && (
          <div className="space-y-3">
            {restaurants.map(r => (
              <RestaurantCard
                key={r.id}
                r={r}
                ownerSecret={ownerSecret}
                onUpdated={fetchRestaurants}
                onDeleted={(id) => setRestaurants(prev => prev.filter(x => x.id !== id))}
              />
            ))}
          </div>
        )}
      </div>

      {showCreate && (
        <CreateRestaurantModal
          ownerSecret={ownerSecret}
          onCreated={(r) => {
            setRestaurants(prev => [...prev, r]);
          }}
          onClose={() => setShowCreate(false)}
        />
      )}
    </div>
  );
}
