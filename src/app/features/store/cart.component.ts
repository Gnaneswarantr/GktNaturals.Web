import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { CartService } from '../../core/cart.service';
import { ToastService } from '../../core/toast.service';

@Component({
  selector: 'app-cart-page',
  imports: [CurrencyPipe, FormsModule, RouterLink],
  templateUrl: './cart.component.html',
})
export class CartPageComponent implements OnInit {
  private api = inject(ApiService);
  private router = inject(Router);
  private toast = inject(ToastService);
  protected readonly cart = inject(CartService);
  protected readonly auth = inject(AuthService);

  protected readonly loading = signal(true);
  protected readonly busy = signal(false);
  protected couponCode = '';

  ngOnInit(): void {
    this.api.cart(this.cart.pincode()).subscribe({
      next: (cart) => {
        this.cart.cart.set(cart);
        localStorage.setItem('gkt_cart_key', cart.cartKey);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  protected freeDeliveryProgress(): number {
    const value = this.cart.cart();
    if (!value) return 0;
    const remaining = value.amountForFreeDelivery ?? 0;
    if (remaining <= 0) return 100;
    const target = value.subTotal + remaining;
    return Math.min(100, Math.round((value.subTotal / target) * 100));
  }

  protected canCheckout(): boolean {
    return (this.cart.cart()?.items.length ?? 0) > 0 && !this.cart.cart()!.items.some((item) => item.note);
  }

  protected change(itemId: number, quantity: number): void {
    this.busy.set(true);
    this.cart.update(itemId, quantity).subscribe({
      next: () => this.busy.set(false),
      error: (error: any) => {
        this.busy.set(false);
        this.toast.handle(error);
      },
    });
  }

  protected remove(itemId: number): void {
    this.busy.set(true);
    this.cart.remove(itemId).subscribe({
      next: () => {
        this.busy.set(false);
        this.toast.info('Item removed from cart');
      },
      error: (error: any) => {
        this.busy.set(false);
        this.toast.handle(error);
      },
    });
  }

  protected applyCoupon(event: Event): void {
    event.preventDefault();
    if (!this.couponCode.trim()) return;

    this.busy.set(true);
    this.cart.applyCoupon(this.couponCode.trim().toUpperCase()).subscribe({
      next: (cart) => {
        this.busy.set(false);
        this.toast.success('Coupon ' + cart.couponCode + ' applied');
      },
      error: (error: any) => {
        this.busy.set(false);
        this.toast.handle(error, 'This coupon could not be applied.');
      },
    });
  }

  protected removeCoupon(): void {
    this.busy.set(true);
    this.cart.applyCoupon(null).subscribe({
      next: () => {
        this.busy.set(false);
        this.couponCode = '';
        this.toast.info('Coupon removed');
      },
      error: (error: any) => {
        this.busy.set(false);
        this.toast.handle(error);
      },
    });
  }

  protected checkout(): void {
    if (!this.auth.isSignedIn()) {
      void this.router.navigate(['/login'], { queryParams: { returnUrl: '/checkout' } });
      return;
    }
    void this.router.navigate(['/checkout']);
  }
}
