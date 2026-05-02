import { Link } from "wouter";
import { ArrowRight, Truck, Shield, RotateCcw, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useGetFeaturedProducts, useListCategories } from "@workspace/api-client-react";
import { ProductCard } from "@/components/ProductCard";

export default function HomePage() {
  const { data: featured, isLoading: featuredLoading } = useGetFeaturedProducts();
  const { data: categories, isLoading: categoriesLoading } = useListCategories();

  return (
    <div className="min-h-screen">
      {/* Hero */}
      <section className="relative bg-gradient-to-br from-primary to-blue-800 text-white overflow-hidden">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml,%3Csvg width=%2260%22 height=%2260%22 viewBox=%220 0 60 60%22 xmlns=%22http://www.w3.org/2000/svg%22%3E%3Cg fill=%22none%22 fill-rule=%22evenodd%22%3E%3Cg fill=%22%23ffffff%22 fill-opacity=%220.04%22%3E%3Cpath d=%22M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z%22/%3E%3C/g%3E%3C/g%3E%3C/svg%3E')] opacity-30" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-28">
          <div className="max-w-2xl">
            <Badge className="mb-4 bg-white/20 text-white border-white/30 backdrop-blur-sm">
              Summer Collection 2025
            </Badge>
            <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-bold leading-tight mb-6">
              Discover Products You'll Love
            </h1>
            <p className="text-lg text-white/80 mb-8 leading-relaxed">
              Shop thousands of curated products with fast delivery, easy returns, and secure payments.
            </p>
            <div className="flex flex-col sm:flex-row gap-3">
              <Link href="/products">
                <Button size="lg" className="bg-white text-primary hover:bg-white/90 font-semibold" data-testid="button-shop-now">
                  Shop Now <ArrowRight className="ml-2 w-4 h-4" />
                </Button>
              </Link>
              <Link href="/products?featured=true">
                <Button size="lg" variant="outline" className="border-white/40 text-white hover:bg-white/10">
                  View Featured
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Trust Badges */}
      <section className="border-b border-border bg-card">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              { icon: Truck, title: "Free Shipping", desc: "On orders over $50" },
              { icon: Shield, title: "Secure Payments", desc: "SSL encrypted checkout" },
              { icon: RotateCcw, title: "Easy Returns", desc: "30-day return policy" },
            ].map(({ icon: Icon, title, desc }) => (
              <div key={title} className="flex items-center gap-3 p-3">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <p className="font-semibold text-sm">{title}</p>
                  <p className="text-xs text-muted-foreground">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold">Shop by Category</h2>
            <p className="text-muted-foreground mt-1 text-sm">Find exactly what you're looking for</p>
          </div>
          <Link href="/products" className="text-sm text-primary font-medium hover:underline hidden sm:flex items-center gap-1">
            View all <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {categoriesLoading
            ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-32 rounded-xl" />)
            : categories?.map((cat) => (
                <Link key={cat.id} href={`/products?categoryId=${cat.id}`} data-testid={`card-category-${cat.id}`}>
                  <div className="group relative h-32 bg-gradient-to-br from-primary/10 to-primary/5 border border-border rounded-xl overflow-hidden flex flex-col items-center justify-center gap-2 hover:border-primary/40 hover:shadow-md transition-all duration-200 cursor-pointer">
                    {cat.imageUrl && (
                      <img src={cat.imageUrl} alt={cat.name} className="absolute inset-0 w-full h-full object-cover opacity-20 group-hover:opacity-30 transition-opacity" />
                    )}
                    <p className="relative font-semibold text-sm text-center px-2">{cat.name}</p>
                    <Badge variant="secondary" className="relative text-xs">{cat.productCount ?? 0} items</Badge>
                  </div>
                </Link>
              ))}
        </div>
      </section>

      {/* Featured Products */}
      <section className="py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold">Featured Products</h2>
            <p className="text-muted-foreground mt-1 text-sm">Hand-picked selections just for you</p>
          </div>
          <Link href="/products" className="text-sm text-primary font-medium hover:underline hidden sm:flex items-center gap-1">
            View all <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {featuredLoading
            ? Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="space-y-3">
                  <Skeleton className="aspect-square rounded-xl" />
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-4 w-1/2" />
                </div>
              ))
            : featured?.map((product) => <ProductCard key={product.id} product={product} />)}
        </div>
        {featured?.length === 0 && !featuredLoading && (
          <div className="text-center py-12 text-muted-foreground">
            <p>No featured products yet. Check back soon!</p>
          </div>
        )}
      </section>

      {/* CTA Banner */}
      <section className="mx-4 sm:mx-6 lg:mx-8 mb-12 rounded-2xl bg-gradient-to-r from-accent to-orange-600 text-white overflow-hidden">
        <div className="max-w-7xl mx-auto px-8 py-10 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div>
            <h2 className="font-serif text-2xl font-bold mb-2">New Arrivals Every Week</h2>
            <p className="text-white/80 text-sm">Stay ahead with the latest trends delivered straight to your door.</p>
          </div>
          <Link href="/products">
            <Button size="lg" className="bg-white text-accent hover:bg-white/90 font-semibold shrink-0">
              Explore Now <ArrowRight className="ml-2 w-4 h-4" />
            </Button>
          </Link>
        </div>
      </section>
    </div>
  );
}
