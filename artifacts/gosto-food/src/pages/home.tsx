import { useState } from "react";
import { useLocation } from "wouter";
import {
  ShoppingCart, Star, Clock, MapPin, Flame, Zap, Search,
  ChevronRight, Truck, Shield, Headphones, Tag,
} from "lucide-react";
import { MENU_ITEMS, MENU_CATEGORIES } from "@/lib/menu";
import { useCart } from "@/lib/cart";
import CartDrawer from "@/components/CartDrawer";
import MenuCard from "@/components/MenuCard";

const DEALS = [
  { id: "d1", label: "20% OFF", title: "Burger Combo", desc: "Any burger + fries + drink", emoji: "🍔", color: "from-orange-600 to-red-600" },
  { id: "d2", label: "FREE DELIVERY", title: "Orders +1500 DA", desc: "This weekend only", emoji: "🛵", color: "from-amber-500 to-orange-600" },
  { id: "d3", label: "NEW", title: "Spicy Collection", desc: "Ghost pepper challenge", emoji: "🌶️", color: "from-red-700 to-rose-600" },
];

const FEATURES = [
  { icon: Truck, label: "توصيل مجاني", desc: "+1500 DA" },
  { icon: Zap, label: "30 دقيقة", desc: "وقت التوصيل" },
  { icon: Shield, label: "جودة مضمونة", desc: "أو الاسترداد" },
  { icon: Headphones, label: "دعم 24/7", desc: "خدمة العملاء" },
];

export default function Home() {
  const [activeCategory, setActiveCategory] = useState<string>("All");
  const [cartOpen, setCartOpen] = useState(false);
  const [search, setSearch] = useState("");
  const { count } = useCart();
  const [, navigate] = useLocation();

  const categories = ["All", ...MENU_CATEGORIES];

  const filtered = MENU_ITEMS.filter((item) => {
    const matchCat = activeCategory === "All" || item.category === activeCategory;
    const matchSearch = search === "" || item.name.toLowerCase().includes(search.toLowerCase()) || item.description.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  const popular = MENU_ITEMS.filter((i) => i.popular);

  return (
    <div className="min-h-screen bg-background text-foreground">

      {/* ─── Navbar ─── */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-background/90 backdrop-blur-md border-b border-border">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-2xl">🍔</span>
            <span className="font-black text-xl tracking-tight">
              GOSTO <span className="text-primary">FOOD</span>
            </span>
          </div>

          <div className="hidden md:flex flex-1 max-w-xs">
            <div className="relative w-full">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="ابحث في القائمة..."
                className="w-full bg-secondary border border-border rounded-xl pl-9 pr-3 py-2 text-sm focus:outline-none focus:border-primary transition-colors"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate("/track-order")}
              className="hidden sm:flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              <MapPin size={14} />
              تتبع الطلب
            </button>
            <button
              onClick={() => setCartOpen(true)}
              className="relative flex items-center gap-2 bg-primary hover:bg-primary/90 text-white px-4 py-2 rounded-xl font-semibold text-sm transition-all active:scale-95"
            >
              <ShoppingCart size={16} />
              <span>السلة</span>
              {count > 0 && (
                <span className="absolute -top-2 -right-2 bg-white text-primary text-xs font-black w-5 h-5 rounded-full flex items-center justify-center shadow">
                  {count}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* ─── Hero ─── */}
      <section className="relative pt-16 overflow-hidden bg-background">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-transparent pointer-events-none" />
        <div className="absolute top-0 right-0 w-96 h-96 bg-primary/10 rounded-full blur-3xl pointer-events-none -translate-y-1/2 translate-x-1/2" />

        <div className="max-w-6xl mx-auto px-4 py-14 lg:py-20 grid lg:grid-cols-2 gap-12 items-center">
          <div className="relative z-10">
            <div className="inline-flex items-center gap-2 bg-primary/15 text-primary text-sm font-bold px-4 py-2 rounded-full mb-5 border border-primary/20">
              <Flame size={14} className="animate-pulse" />
              <span>توصيل سريع · 30 دقيقة فقط</span>
            </div>
            <h1 className="text-5xl lg:text-7xl font-black leading-[1.05] mb-5">
              جوعان؟<br />
              <span className="text-primary">اطلب الحين!</span>
            </h1>
            <p className="text-muted-foreground text-lg mb-8 leading-relaxed max-w-md">
              برغر بريميوم وفاست فود يوصل لعندك. تتبع طلبك مباشرة على الخريطة مع RANI JAYY.
            </p>

            <div className="flex flex-wrap gap-3 mb-8">
              <button
                onClick={() => document.getElementById("menu-section")?.scrollIntoView({ behavior: "smooth" })}
                className="flex items-center gap-2 bg-primary hover:bg-primary/90 text-white px-6 py-3 rounded-xl font-black text-base transition-all active:scale-95 shadow-lg shadow-primary/30"
              >
                اطلب الآن
                <ChevronRight size={18} />
              </button>
              <button
                onClick={() => navigate("/track-order")}
                className="flex items-center gap-2 bg-card border border-border hover:border-primary/40 text-foreground px-6 py-3 rounded-xl font-bold text-base transition-all"
              >
                <MapPin size={16} className="text-primary" />
                تتبع طلبك
              </button>
            </div>

            <div className="flex items-center gap-5 text-sm">
              <div className="flex items-center gap-1.5">
                <div className="flex">
                  {[1,2,3,4,5].map(i => (
                    <Star key={i} size={14} className="text-yellow-400 fill-yellow-400" />
                  ))}
                </div>
                <span className="font-black">4.9</span>
                <span className="text-muted-foreground">(2.4k تقييم)</span>
              </div>
              <div className="h-4 w-px bg-border" />
              <div className="flex items-center gap-1.5 text-muted-foreground">
                <Clock size={14} />
                <span>20-35 دقيقة</span>
              </div>
              <div className="h-4 w-px bg-border" />
              <div className="flex items-center gap-1.5 text-muted-foreground">
                <MapPin size={14} />
                <span>الجزائر</span>
              </div>
            </div>
          </div>

          <div className="hidden lg:flex justify-center relative">
            <div className="relative w-80 h-80">
              <div className="absolute inset-0 bg-gradient-to-br from-primary/20 to-orange-700/20 rounded-full blur-2xl" />
              <div className="relative w-full h-full bg-card/50 border border-border/50 rounded-full flex items-center justify-center text-[10rem] hover:scale-105 transition-transform duration-500">
                🍔
              </div>
              <div className="absolute -top-3 -right-3 bg-primary text-white rounded-2xl px-4 py-2 text-sm font-black shadow-xl shadow-primary/40 animate-bounce">
                🔥 Hot & Fresh
              </div>
              <div className="absolute -bottom-3 -left-3 bg-card border border-border rounded-2xl px-4 py-2.5 text-sm font-bold shadow-xl flex items-center gap-2">
                <Zap size={16} className="text-yellow-400" />
                توصيل مجاني
              </div>
              <div className="absolute top-1/2 -right-12 bg-card border border-border rounded-xl px-3 py-2 text-xs font-bold shadow-lg flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                45 سائق متاح
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── Features strip ─── */}
      <section className="border-y border-border bg-card/30">
        <div className="max-w-6xl mx-auto px-4 py-5 grid grid-cols-2 lg:grid-cols-4 gap-4">
          {FEATURES.map(({ icon: Icon, label, desc }) => (
            <div key={label} className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                <Icon size={18} className="text-primary" />
              </div>
              <div>
                <p className="font-bold text-sm">{label}</p>
                <p className="text-xs text-muted-foreground">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ─── Deals ─── */}
      <section className="max-w-6xl mx-auto px-4 py-10">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-2xl font-black flex items-center gap-2">
            <Tag size={20} className="text-primary" />
            عروض اليوم
          </h2>
          <span className="text-xs text-muted-foreground bg-secondary px-2.5 py-1 rounded-full font-semibold">لوقت محدود</span>
        </div>
        <div className="grid sm:grid-cols-3 gap-4">
          {DEALS.map((deal) => (
            <div
              key={deal.id}
              className={`relative bg-gradient-to-br ${deal.color} rounded-2xl p-5 overflow-hidden cursor-pointer hover:scale-[1.02] transition-transform`}
            >
              <div className="absolute top-3 right-3 bg-white/20 backdrop-blur-sm text-white text-xs font-black px-2.5 py-1 rounded-full">
                {deal.label}
              </div>
              <div className="text-5xl mb-3">{deal.emoji}</div>
              <h3 className="text-white font-black text-lg leading-tight">{deal.title}</h3>
              <p className="text-white/70 text-sm mt-1">{deal.desc}</p>
              <div className="mt-3 text-white/90 text-xs font-bold flex items-center gap-1">
                اطلب الآن <ChevronRight size={14} />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ─── Popular ─── */}
      <section className="max-w-6xl mx-auto px-4 pb-8">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-2xl font-black">🔥 الأكثر طلباً</h2>
          <button
            onClick={() => setActiveCategory("All")}
            className="text-primary text-sm font-bold flex items-center gap-1 hover:gap-2 transition-all"
          >
            عرض الكل <ChevronRight size={16} />
          </button>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {popular.map((item) => (
            <MenuCard key={item.id} item={item} />
          ))}
        </div>
      </section>

      {/* ─── Full Menu ─── */}
      <section id="menu-section" className="max-w-6xl mx-auto px-4 pb-28">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
          <h2 className="text-2xl font-black">القائمة الكاملة</h2>
          <div className="relative sm:w-64">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ابحث..."
              className="w-full bg-secondary border border-border rounded-xl pl-9 pr-3 py-2 text-sm focus:outline-none focus:border-primary transition-colors"
            />
          </div>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-3 mb-6 scrollbar-hide">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`whitespace-nowrap px-4 py-2 rounded-xl text-sm font-bold transition-all ${
                activeCategory === cat
                  ? "bg-primary text-white shadow-lg shadow-primary/25"
                  : "bg-card border border-border text-muted-foreground hover:text-foreground hover:border-primary/30"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center gap-3">
            <div className="text-5xl">🔍</div>
            <p className="font-bold text-lg">لا توجد نتائج</p>
            <p className="text-muted-foreground text-sm">جرب كلمة بحث مختلفة</p>
            <button onClick={() => setSearch("")} className="text-primary text-sm font-bold">
              مسح البحث
            </button>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((item) => (
              <MenuCard key={item.id} item={item} />
            ))}
          </div>
        )}
      </section>

      {/* ─── Footer ─── */}
      <footer className="border-t border-border bg-card/30 py-8">
        <div className="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-muted-foreground">
          <div className="flex items-center gap-2 font-black text-foreground">
            <span className="text-xl">🍔</span>
            GOSTO <span className="text-primary">FOOD</span>
          </div>
          <p>تتبع طلبك مباشرة عبر <span className="text-primary font-bold">RANI JAYY</span></p>
          <p>© 2026 — كل الحقوق محفوظة</p>
        </div>
      </footer>

      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />

      {count > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 sm:hidden">
          <button
            onClick={() => setCartOpen(true)}
            className="flex items-center gap-3 bg-primary text-white px-6 py-3 rounded-2xl font-black shadow-2xl shadow-primary/50 active:scale-95 transition-all"
          >
            <ShoppingCart size={18} />
            <span>السلة ({count})</span>
          </button>
        </div>
      )}
    </div>
  );
}
