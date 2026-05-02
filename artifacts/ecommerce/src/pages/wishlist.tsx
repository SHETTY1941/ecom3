import { Link } from "wouter";
import { Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useGetWishlist, getGetWishlistQueryKey } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { ProductCard } from "@/components/ProductCard";

export default function WishlistPage() {
  const { isAuthenticated } = useAuth();
  const { data: products, isLoading } = useGetWishlist({
    query: { enabled: isAuthenticated, queryKey: getGetWishlistQueryKey() },
  });

  if (!isAuthenticated) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <Heart className="w-16 h-16 mx-auto mb-4 text-muted-foreground opacity-40" />
        <h1 className="font-serif text-2xl font-bold mb-2">Wishlist</h1>
        <p className="text-muted-foreground mb-6">Sign in to save your favorite products.</p>
        <Link href="/login"><Button size="lg">Sign In</Button></Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="font-serif text-3xl font-bold mb-6">My Wishlist</h1>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="space-y-3">
              <Skeleton className="aspect-square rounded-xl" />
              <Skeleton className="h-4 w-3/4" />
            </div>
          ))}
        </div>
      ) : !products?.length ? (
        <div className="text-center py-16 text-muted-foreground">
          <Heart className="w-12 h-12 mx-auto mb-3 opacity-40" />
          <p className="font-medium">Your wishlist is empty</p>
          <p className="text-sm mt-1">Save products you love by clicking the heart icon.</p>
          <Link href="/products"><Button variant="outline" className="mt-4">Browse Products</Button></Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} wishlisted />
          ))}
        </div>
      )}
    </div>
  );
}
