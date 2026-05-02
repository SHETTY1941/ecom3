import { useState } from "react";
import { Link } from "wouter";
import { Heart, ShoppingCart, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/hooks/use-auth";
import { useAddToCart, useAddToWishlist, useRemoveFromWishlist, getGetCartQueryKey, getGetWishlistQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

interface Product {
  id: number;
  name: string;
  price: number;
  comparePrice?: number;
  imageUrl: string;
  rating?: number;
  reviewCount?: number;
  stock?: number;
  featured?: boolean;
  categoryName?: string;
}

interface ProductCardProps {
  product: Product;
  wishlisted?: boolean;
}

export function ProductCard({ product, wishlisted = false }: ProductCardProps) {
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();
  const [addedToCart, setAddedToCart] = useState(false);
  const [isWishlisted, setIsWishlisted] = useState(wishlisted);

  const addToCart = useAddToCart();
  const addToWishlist = useAddToWishlist();
  const removeFromWishlist = useRemoveFromWishlist();

  const discount = product.comparePrice
    ? Math.round(((product.comparePrice - product.price) / product.comparePrice) * 100)
    : null;

  function handleAddToCart(e: React.MouseEvent) {
    e.preventDefault();
    if (!isAuthenticated) {
      toast({ title: "Sign in required", description: "Please sign in to add items to your cart." });
      return;
    }
    addToCart.mutate(
      { data: { productId: product.id, quantity: 1 } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetCartQueryKey() });
          setAddedToCart(true);
          setTimeout(() => setAddedToCart(false), 1500);
          toast({ title: "Added to cart", description: product.name });
        },
      }
    );
  }

  function handleWishlist(e: React.MouseEvent) {
    e.preventDefault();
    if (!isAuthenticated) {
      toast({ title: "Sign in required", description: "Please sign in to save items." });
      return;
    }
    if (isWishlisted) {
      removeFromWishlist.mutate(
        { productId: product.id } as any,
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getGetWishlistQueryKey() });
            setIsWishlisted(false);
          },
        }
      );
    } else {
      addToWishlist.mutate(
        { productId: product.id } as any,
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getGetWishlistQueryKey() });
            setIsWishlisted(true);
            toast({ title: "Saved to wishlist" });
          },
        }
      );
    }
  }

  return (
    <Link href={`/products/${product.id}`} data-testid={`card-product-${product.id}`}>
      <div className="group relative bg-card border border-card-border rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-all duration-300 hover:-translate-y-0.5">
        {/* Image */}
        <div className="relative aspect-square bg-muted overflow-hidden">
          <img
            src={product.imageUrl}
            alt={product.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            loading="lazy"
          />
          {discount && (
            <Badge className="absolute top-2 left-2 bg-accent text-white text-xs font-semibold border-0">
              -{discount}%
            </Badge>
          )}
          {product.stock === 0 && (
            <div className="absolute inset-0 bg-background/60 flex items-center justify-center">
              <Badge variant="secondary" className="text-sm">Out of Stock</Badge>
            </div>
          )}
          {/* Wishlist button */}
          <button
            onClick={handleWishlist}
            className={cn(
              "absolute top-2 right-2 w-8 h-8 rounded-full flex items-center justify-center transition-all duration-200",
              "bg-white/90 shadow-sm hover:bg-white hover:scale-110",
              isWishlisted ? "text-red-500" : "text-muted-foreground"
            )}
            data-testid={`button-wishlist-${product.id}`}
          >
            <Heart className={cn("w-4 h-4", isWishlisted && "fill-current")} />
          </button>
        </div>

        {/* Info */}
        <div className="p-4">
          {product.categoryName && (
            <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">{product.categoryName}</p>
          )}
          <h3 className="font-semibold text-sm leading-tight line-clamp-2 mb-2 group-hover:text-primary transition-colors">
            {product.name}
          </h3>

          {/* Rating */}
          {product.rating !== undefined && product.rating > 0 && (
            <div className="flex items-center gap-1 mb-2">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              <span className="text-xs text-muted-foreground">
                {product.rating.toFixed(1)} ({product.reviewCount ?? 0})
              </span>
            </div>
          )}

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-foreground">${product.price.toFixed(2)}</span>
              {product.comparePrice && (
                <span className="text-xs text-muted-foreground line-through">${product.comparePrice.toFixed(2)}</span>
              )}
            </div>
            <Button
              size="sm"
              variant={addedToCart ? "secondary" : "default"}
              className="h-8 px-3 text-xs shrink-0"
              onClick={handleAddToCart}
              disabled={addToCart.isPending || product.stock === 0}
              data-testid={`button-add-to-cart-${product.id}`}
            >
              <ShoppingCart className="w-3.5 h-3.5 mr-1" />
              {addedToCart ? "Added!" : "Add"}
            </Button>
          </div>
        </div>
      </div>
    </Link>
  );
}
