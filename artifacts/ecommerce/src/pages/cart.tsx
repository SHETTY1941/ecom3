import { Link, useLocation } from "wouter";
import { ShoppingCart, Trash2, Plus, Minus, ArrowRight, Package } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { useGetCart, getGetCartQueryKey, useUpdateCartItem, useRemoveCartItem, useClearCart } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "@/hooks/use-toast";

export default function CartPage() {
  const { isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();

  const { data: cart, isLoading } = useGetCart({
    query: { enabled: isAuthenticated },
  });
  const updateItem = useUpdateCartItem();
  const removeItem = useRemoveCartItem();
  const clearCart = useClearCart();

  if (!isAuthenticated) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <ShoppingCart className="w-16 h-16 mx-auto mb-4 text-muted-foreground opacity-40" />
        <h1 className="font-serif text-2xl font-bold mb-2">Your Cart</h1>
        <p className="text-muted-foreground mb-6">Sign in to view your cart and checkout.</p>
        <Link href="/login"><Button size="lg">Sign In</Button></Link>
      </div>
    );
  }

  function handleUpdateQty(productId: number, quantity: number) {
    updateItem.mutate(
      { productId, data: { quantity } } as any,
      { onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetCartQueryKey() }) }
    );
  }

  function handleRemove(productId: number) {
    removeItem.mutate(
      { productId } as any,
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetCartQueryKey() });
          toast({ title: "Item removed from cart" });
        },
      }
    );
  }

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8 space-y-4">
        {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-xl" />)}
      </div>
    );
  }

  if (!cart?.items.length) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <ShoppingCart className="w-16 h-16 mx-auto mb-4 text-muted-foreground opacity-40" />
        <h1 className="font-serif text-2xl font-bold mb-2">Your cart is empty</h1>
        <p className="text-muted-foreground mb-6">Add some products and come back here to checkout.</p>
        <Link href="/products"><Button size="lg">Start Shopping</Button></Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-serif text-3xl font-bold">Your Cart</h1>
        <Button
          variant="ghost"
          size="sm"
          className="text-muted-foreground text-xs"
          onClick={() => clearCart.mutate({ data: undefined } as any, { onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetCartQueryKey() }) })}
          disabled={clearCart.isPending}
        >
          Clear all
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Items */}
        <div className="lg:col-span-2 space-y-3">
          {cart.items.map((item) => (
            <div key={item.productId} className="bg-card border border-card-border rounded-xl p-4 flex gap-4" data-testid={`cart-item-${item.productId}`}>
              <Link href={`/products/${item.productId}`}>
                <img
                  src={item.imageUrl}
                  alt={item.name}
                  className="w-20 h-20 rounded-lg object-cover shrink-0 border border-border hover:opacity-90 transition-opacity"
                />
              </Link>
              <div className="flex-1 min-w-0">
                <Link href={`/products/${item.productId}`}>
                  <h3 className="font-semibold text-sm leading-snug hover:text-primary transition-colors line-clamp-2">{item.name}</h3>
                </Link>
                <p className="text-sm font-bold mt-1" data-testid={`text-price-${item.productId}`}>${item.price.toFixed(2)}</p>
                <div className="flex items-center gap-3 mt-2">
                  <div className="flex items-center border border-border rounded-lg overflow-hidden">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 rounded-none"
                      onClick={() => handleUpdateQty(item.productId, item.quantity - 1)}
                      disabled={updateItem.isPending}
                      data-testid={`button-decrease-${item.productId}`}
                    >
                      <Minus className="w-3 h-3" />
                    </Button>
                    <span className="w-8 text-center text-sm font-semibold" data-testid={`text-quantity-${item.productId}`}>{item.quantity}</span>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 rounded-none"
                      onClick={() => handleUpdateQty(item.productId, item.quantity + 1)}
                      disabled={updateItem.isPending}
                      data-testid={`button-increase-${item.productId}`}
                    >
                      <Plus className="w-3 h-3" />
                    </Button>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-muted-foreground hover:text-destructive"
                    onClick={() => handleRemove(item.productId)}
                    disabled={removeItem.isPending}
                    data-testid={`button-remove-${item.productId}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
              <div className="text-right shrink-0">
                <p className="font-bold text-sm" data-testid={`text-subtotal-${item.productId}`}>${item.subtotal.toFixed(2)}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Summary */}
        <div className="lg:col-span-1">
          <div className="bg-card border border-card-border rounded-xl p-5 sticky top-24">
            <h2 className="font-semibold text-lg mb-4">Order Summary</h2>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-muted-foreground">
                <span>Subtotal ({cart.itemCount} items)</span>
                <span>${cart.total.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-muted-foreground">
                <span>Shipping</span>
                <span>{cart.total >= 50 ? "Free" : "$5.99"}</span>
              </div>
            </div>
            <Separator className="my-4" />
            <div className="flex justify-between font-bold text-lg mb-5" data-testid="text-cart-total">
              <span>Total</span>
              <span>${(cart.total + (cart.total >= 50 ? 0 : 5.99)).toFixed(2)}</span>
            </div>
            <Button
              size="lg"
              className="w-full"
              onClick={() => setLocation("/checkout")}
              data-testid="button-checkout"
            >
              Proceed to Checkout <ArrowRight className="ml-2 w-4 h-4" />
            </Button>
            <Link href="/products">
              <Button variant="ghost" size="sm" className="w-full mt-2 text-muted-foreground">
                Continue Shopping
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
