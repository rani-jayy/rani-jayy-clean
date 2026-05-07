import { Link, useLocation } from "wouter";
import { LayoutDashboard, ShoppingBag, Users, Store, Map as MapIcon, Car, LogOut, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/auth";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface LayoutProps {
  children: React.ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const [location] = useLocation();
  const { restaurant, logoutRestaurant } = useAuth();

  const navigation = [
    { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    { name: "Orders", href: "/orders", icon: ShoppingBag },
    { name: "Drivers", href: "/drivers", icon: Users },
    { name: "Restaurants", href: "/restaurants", icon: Store },
  ];

  const externalLinks = [
    { name: "Customer Tracking", href: "/track", icon: MapIcon },
    { name: "Driver App", href: "/driver/login", icon: Car },
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col md:flex-row dark">
      {/* Sidebar */}
      <div className="w-full md:w-64 bg-card border-b md:border-r border-border flex-shrink-0 flex md:flex-col">
        {/* Logo + User */}
        <div className="p-4 md:p-5 flex items-center justify-between w-full border-b border-border">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 bg-primary rounded-md flex items-center justify-center flex-shrink-0">
              <span className="text-primary-foreground font-bold text-base">R</span>
            </div>
            <div className="hidden md:block">
              <p className="font-bold text-sm text-card-foreground leading-tight">RANI JAYY!</p>
              {restaurant && (
                <p className="text-xs text-muted-foreground truncate max-w-[140px]">{restaurant.name}</p>
              )}
            </div>
            <span className="font-bold text-sm text-card-foreground md:hidden">RANI JAYY!</span>
          </div>

          {restaurant && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm" className="h-7 w-7 p-0 hidden md:flex">
                  <ChevronDown className="h-4 w-4 text-muted-foreground" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <div className="px-2 py-1.5">
                  <p className="text-xs font-semibold text-foreground truncate">{restaurant.name}</p>
                  <p className="text-xs text-muted-foreground font-mono truncate">{restaurant.apiKey.slice(0, 16)}...</p>
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/track" className="cursor-pointer">
                    <MapIcon className="h-4 w-4 mr-2" />
                    Customer Tracking
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={logoutRestaurant}
                  className="text-destructive focus:text-destructive cursor-pointer"
                >
                  <LogOut className="h-4 w-4 mr-2" />
                  Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>

        {/* Nav */}
        <div className="flex-1 overflow-x-auto md:overflow-y-auto">
          <nav className="flex md:flex-col p-2 md:p-4 gap-1">
            <div className="px-2 md:pb-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider hidden md:block">
              Dispatch
            </div>
            {navigation.map((item) => {
              const isActive = location === item.href;
              return (
                <Link key={item.name} href={item.href} className={cn(
                  "flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors whitespace-nowrap",
                  isActive ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                )}>
                  <item.icon className="h-4 w-4" />
                  <span className="hidden md:inline">{item.name}</span>
                </Link>
              );
            })}

            <div className="px-2 md:pt-6 md:pb-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider hidden md:block">
              Apps
            </div>
            {externalLinks.map((item) => (
              <Link key={item.name} href={item.href} className={cn(
                "flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors whitespace-nowrap",
                "text-muted-foreground hover:bg-secondary hover:text-foreground"
              )}>
                <item.icon className="h-4 w-4" />
                <span className="hidden md:inline">{item.name}</span>
              </Link>
            ))}

            {/* Mobile logout */}
            <button
              onClick={logoutRestaurant}
              className="md:hidden flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium text-destructive hover:bg-destructive/10 transition-colors ml-auto"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </nav>
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1 overflow-auto flex flex-col">
        <div className="p-4 md:p-8 flex-1 max-w-7xl w-full mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
}
