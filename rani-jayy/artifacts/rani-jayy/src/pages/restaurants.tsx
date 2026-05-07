import { useListRestaurants } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Store, Phone, MapPin, KeyRound } from "lucide-react";

export function Restaurants() {
  const { data: restaurants, isLoading } = useListRestaurants();
  const restaurant = restaurants?.[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Restaurants</h1>
          <p className="text-muted-foreground">Live restaurant profile connected to the system.</p>
        </div>
      </div>

      {isLoading ? (
        <Card className="bg-card">
          <CardContent className="py-8">Loading...</CardContent>
        </Card>
      ) : !restaurant ? (
        <Card className="bg-card border-border">
          <CardContent className="py-10 text-center">
            <Store className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-foreground">No restaurants available</h3>
            <p className="text-muted-foreground mt-1">Live restaurant data will appear here once it exists.</p>
          </CardContent>
        </Card>
      ) : (
        <Card className="bg-card border-border">
          <CardHeader>
            <CardTitle>{restaurant.name}</CardTitle>
            <CardDescription>Live restaurant profile</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {restaurant.address && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <MapPin className="h-4 w-4" />
                <span>{restaurant.address}</span>
              </div>
            )}
            {restaurant.phone && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Phone className="h-4 w-4" />
                <span>{restaurant.phone}</span>
              </div>
            )}
            <div className="flex items-center gap-2 rounded-lg border border-border bg-secondary/40 px-3 py-2">
              <KeyRound className="h-4 w-4 text-primary" />
              <div>
                <Label className="text-xs text-muted-foreground">API Key</Label>
                <div className="font-mono text-sm">{restaurant.apiKey}</div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
