import { Link } from "wouter";
import { Package, ChevronRight, Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useListMyOrders, getListMyOrdersQueryKey } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";

const STATUS_COLORS: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-800",
  processing: "bg-blue-100 text-blue-800",
  shipped: "bg-purple-100 text-purple-800",
  delivered: "bg-green-100 text-green-800",
  cancelled: "bg-red-100 text-red-800",
};

export default function OrdersPage() {
  const { isAuthenticated } = useAuth();
  const { data, isLoading } = useListMyOrders(
    { page: 1, limit: 20 },
    { query: { enabled: isAuthenticated, queryKey: getListMyOrdersQueryKey({ page: 1, limit: 20 }) } }
  );

  if (!isAuthenticated) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <Package className="w-16 h-16 mx-auto mb-4 text-muted-foreground opacity-40" />
        <h1 className="font-serif text-2xl font-bold mb-2">My Orders</h1>
        <p className="text-muted-foreground mb-6">Sign in to view your order history.</p>
        <Link href="/login"><Button size="lg">Sign In</Button></Link>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-8 space-y-4">
        {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-xl" />)}
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="font-serif text-3xl font-bold mb-6">My Orders</h1>

      {!data?.orders.length ? (
        <div className="text-center py-16 text-muted-foreground">
          <Package className="w-12 h-12 mx-auto mb-3 opacity-40" />
          <p className="font-medium">No orders yet</p>
          <p className="text-sm mt-1">Your order history will appear here.</p>
          <Link href="/products"><Button variant="outline" className="mt-4">Start Shopping</Button></Link>
        </div>
      ) : (
        <div className="space-y-4">
          {data.orders.map((order) => (
            <Link key={order.id} href={`/orders/${order.id}`}>
              <div className="bg-card border border-card-border rounded-xl p-5 hover:shadow-md transition-shadow cursor-pointer group" data-testid={`order-${order.id}`}>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-2">
                      <span className="font-semibold text-sm" data-testid={`text-order-id-${order.id}`}>Order #{order.id}</span>
                      <Badge className={`text-xs border-0 ${STATUS_COLORS[order.status] ?? ""}`}>
                        {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground flex items-center gap-1 mb-2">
                      <Clock className="w-3 h-3" />
                      {new Date(order.createdAt).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}
                    </p>
                    <div className="flex gap-2 overflow-hidden">
                      {(order.items as any[]).slice(0, 3).map((item: any, i: number) => (
                        <img
                          key={i}
                          src={item.imageUrl}
                          alt={item.name}
                          className="w-12 h-12 rounded-lg object-cover border border-border"
                        />
                      ))}
                      {(order.items as any[]).length > 3 && (
                        <div className="w-12 h-12 rounded-lg bg-muted flex items-center justify-center text-xs text-muted-foreground border border-border">
                          +{(order.items as any[]).length - 3}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-bold text-lg" data-testid={`text-order-total-${order.id}`}>${order.total.toFixed(2)}</p>
                    <p className="text-xs text-muted-foreground">{(order.items as any[]).length} items</p>
                    <ChevronRight className="w-4 h-4 text-muted-foreground ml-auto mt-2 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
