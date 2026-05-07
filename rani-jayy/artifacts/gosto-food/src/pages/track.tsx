import { useLocation } from "wouter";
import { ArrowLeft, ExternalLink } from "lucide-react";

const RANI_JAYY_TRACK_URL = "https://ranijayy.replit.app/track";

export default function TrackPage() {
  const [, navigate] = useLocation();

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-6 text-center p-6">
      <div className="text-6xl">📦</div>
      <div>
        <h1 className="text-3xl font-black mb-2">Track Your Order</h1>
        <p className="text-muted-foreground max-w-sm">
          Real-time tracking is powered by RANI JAYY. Use your tracking code to see your order status and driver location live.
        </p>
      </div>

      <a
        href={RANI_JAYY_TRACK_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center gap-2 bg-primary text-white px-8 py-4 rounded-xl font-black text-base hover:bg-primary/90 transition-all active:scale-95"
      >
        Open RANI JAYY Tracker
        <ExternalLink size={16} />
      </a>

      <button
        onClick={() => navigate("/")}
        className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors text-sm"
      >
        <ArrowLeft size={14} />
        Back to Menu
      </button>
    </div>
  );
}
