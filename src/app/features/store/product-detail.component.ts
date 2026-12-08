import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { CartService } from '../../core/cart.service';
import { ProductDetail, ProductVariant } from '../../core/models';
import { ToastService } from '../../core/toast.service';

@Component({
  selector: 'app-product-detail',
  imports: [CurrencyPipe, DatePipe, FormsModule, RouterLink],
  templateUrl: './product-detail.component.html',
})
export class ProductDetailComponent implements OnInit {
  private api = inject(ApiService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private toast = inject(ToastService);
  protected readonly auth = inject(AuthService);
  protected readonly cart = inject(CartService);

  protected readonly tabs = ['Description', 'Ingredients', 'How to use', 'Reviews'];
  protected readonly activeTab = signal('Description');
  protected readonly product = signal<ProductDetail | null>(null);
  protected readonly loading = signal(true);
  protected readonly activeImage = signal<string | null>(null);
  protected readonly selectedVariantId = signal<number | null>(null);
  protected readonly quantity = signal(1);
  protected readonly rating = signal(5);
  protected comment = '';

  protected readonly variant = computed<ProductVariant | null>(() => {
    const product = this.product();
    if (!product) return null;
    return product.variants.find((v) => v.id === this.selectedVariantId()) ?? product.variants[0] ?? null;
  });

  protected readonly unitPrice = computed(() => {
    const variant = this.variant();
    if (!variant) return 0;
    return variant.salePrice > 0 ? variant.salePrice : variant.mrp;
  });

  protected readonly maxQuantity = computed(() => Math.max(1, Math.min(10, this.variant()?.availableStock ?? 1)));

  protected readonly canBuy = computed(() => !!this.variant() && (this.variant()?.availableStock ?? 0) > 0);

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => this.load(params.get('slug')));
  }

  private load(slug: string | null): void {
    if (!slug) return;
    this.loading.set(true);

    this.api.product(slug).subscribe({
      next: (product) => {
        this.product.set(product);
        this.selectedVariantId.set(product.variants[0]?.id ?? null);
        this.activeImage.set(product.images[0]?.url ?? null);
        this.quantity.set(1);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.product.set(null);
      },
    });
  }

  protected addToCart(): void {
    const variant = this.variant();
    if (!variant) return;

    this.cart.addVariant(variant.id, this.quantity()).subscribe({
      next: () => {
        this.toast.success('Added to cart');
        this.quantity.set(1);
      },
      error: (error: any) => this.toast.handle(error),
    });
  }

  protected buyNow(): void {
    const variant = this.variant();
    if (!variant) return;

    this.cart.addVariant(variant.id, this.quantity()).subscribe({
      next: () => void this.router.navigate(['/checkout']),
      error: (error: any) => this.toast.handle(error),
    });
  }

  protected toggleWishlist(): void {
    const product = this.product();
    if (!product || !this.auth.isSignedIn()) return;

    if (product.isWishlisted) {
      this.api.removeWishlist(product.id).subscribe({
        next: () => {
          this.product.set({ ...product, isWishlisted: false });
          this.toast.info('Removed from wishlist');
        },
        error: (error: any) => this.toast.handle(error),
      });
    } else {
      this.api.addWishlist(product.id).subscribe({
        next: () => {
          this.product.set({ ...product, isWishlisted: true });
          this.toast.success('Saved to wishlist');
        },
        error: (error: any) => this.toast.handle(error),
      });
    }
  }

  protected submitReview(): void {
    const product = this.product();
    if (!product) return;

    if (this.comment.trim().length < 10) {
      this.toast.error('Please write at least a few words about the product.');
      return;
    }

    this.api.submitReview(product.id, { rating: this.rating(), comment: this.comment.trim() }).subscribe({
      next: (response) => {
        this.toast.success(response.message);
        this.comment = '';
      },
      error: (error: any) => this.toast.handle(error),
    });
  }
}
