import { useRoute, Link } from "wouter";
import { Package, ArrowLeft, Clock, MapPin, CreditCard, CheckCircle, Truck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { useGetOrder, getGetOrderQueryKey } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";

const STATUS_COLORS: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-800",
  processing: "bg-blue-100 text-blue-800",
  shipped: "bg-purple-100 text-purple-800",
  delivered: "bg-green-100 text-green-800",
  cancelled: "bg-red-100 text-red-800",
};

const STATUS_STEPS = ["pending", "processing", "shipped", "delivered"];

export default function OrderDetailPage() {
  const [, params] = useRoute("/orders/:id");
  const id = Number(params?.id);
  const { isAuthenticated } = useAuth();

  const { data: order, isLoading } = useGetOrder(id, {
    query: { enabled: !!id && isAuthenticated, queryKey: getGetOrderQueryKey(id) },
  });

  if (isLoading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-8 space-y-4">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-48 rounded-xl" />
        <Skeleton className="h-32 rounded-xl" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <Package className="w-12 h-12 mx-auto mb-3 opacity-40" />
        <p className="font-medium">Order not found</p>
        <Link href="/orders"><Button variant="outline" className="mt-4">Back to Orders</Button></Link>
      </div>
    );
  }

  const stepIndex = STATUS_STEPS.indexOf(order.status);
  const isCancelled = order.status === "cancelled";

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Link href="/orders">
        <Button variant="ghost" size="sm" className="mb-4 gap-2">
          <ArrowLeft className="w-4 h-4" /> Back to Orders
        </Button>
      </Link>

      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-serif text-2xl font-bold" data-testid="text-order-number">Order #{order.id}</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Placed on {new Date(order.createdAt).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}
          </p>
        </div>
        <Badge className={`text-sm border-0 ${STATUS_COLORS[order.status] ?? ""}`}>
          {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
        </Badge>
      </div>

      {/* Progress tracker */}
      {!isCancelled && (
        <div className="bg-card border border-card-border rounded-xl p-5 mb-5">
          <h2 className="font-semibold mb-4">Order Status</h2>
          <div className="flex items-center gap-0">
            {STATUS_STEPS.map((step, i) => (
              <div key={step} className="flex items-center flex-1">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                  i <= stepIndex ? "bg-primary text-white" : "bg-muted text-muted-foreground"
                }`}>
                  {i < stepIndex ? <CheckCircle className="w-4 h-4" /> : <span className="text-xs font-bold">{i + 1}</span>}
                </div>
                <div className={`text-xs text-center mt-1 absolute translate-x-1 -translate-y-6 w-16 ${i <= stepIndex ? "text-primary font-medium" : "text-muted-foreground"}`} style={{ left: `calc(${(i / (STATUS_STEPS.length - 1)) * 100}% - 2rem)`, position: "relative", transform: "none" }}>
                  {step.charAt(0).toUpperCase() + step.slice(1)}
                </div>
                {i < STATUS_STEPS.length - 1 && (
                  <div className={`h-0.5 flex-1 mx-1 ${i < stepIndex ? "bg-primary" : "bg-muted"}`} />
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Items */}
      <div className="bg-card border border-card-border rounded-xl p-5 mb-5">
        <h2 className="font-semibold mb-4">Items Ordered</h2>
        <div className="space-y-3">
          {(order.items as any[]).map((item: any, i: number) => (
            <div key={i} className="flex gap-3" data-testid={`order-item-${i}`}>
              <img src={item.imageUrl} alt={item.name} className="w-16 h-16 rounded-lg object-cover border border-border shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm leading-snug">{item.name}</p>
                <p className="text-xs text-muted-foreground mt-0.5">Qty: {item.quantity} × ${item.price.toFixed(2)}</p>
              </div>
              <p className="font-semibold text-sm shrink-0">${item.subtotal.toFixed(2)}</p>
            </div>
          ))}
        </div>
        <Separator className="my-4" />
        <div className="flex justify-between font-bold text-lg" data-testid="text-order-total">
          <span>Total</span>
          <span>${order.total.toFixed(2)}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Shipping Address */}
        <div className="bg-card border border-card-border rounded-xl p-5">
          <div className="flex items-center gap-2 mb-3">
            <MapPin className="w-4 h-4 text-primary" />
            <h2 className="font-semibold">Shipping Address</h2>
          </div>
          <div className="text-sm text-muted-foreground space-y-0.5" data-testid="text-shipping-address">
            <p className="font-medium text-foreground">{(order.shippingAddress as any).fullName}</p>
            <p>{(order.shippingAddress as any).address}</p>
            <p>{(order.shippingAddress as any).city}, {(order.shippingAddress as any).state} {(order.shippingAddress as any).postalCode}</p>
            <p>{(order.shippingAddress as any).country}</p>
            {(order.shippingAddress as any).phone && <p>{(order.shippingAddress as any).phone}</p>}
          </div>
        </div>

        {/* Payment */}
        <div className="bg-card border border-card-border rounded-xl p-5">
          <div className="flex items-center gap-2 mb-3">
            <CreditCard className="w-4 h-4 text-primary" />
            <h2 className="font-semibold">Payment</h2>
          </div>
          <p className="text-sm text-muted-foreground">
            {order.paymentMethod === "cod" ? "Cash on Delivery" : "Credit Card (Demo)"}
          </p>
        </div>
      </div>
    </div>
  );
}
