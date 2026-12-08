import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, map, tap } from 'rxjs';
import { ApiService } from './api.service';
import { Cart } from './models';

@Injectable({ providedIn: 'root' })
export class CartService {
  private api = inject(ApiService);

  readonly cart = signal<Cart | null>(null);
  readonly count = computed(() => this.cart()?.itemCount ?? 0);
  readonly busy = signal(false);
  readonly pincode = signal<string | null>(null);

  load(): void {
    this.api.cart(this.pincode()).subscribe({
      next: (cart) => this.remember(cart),
      error: () => this.cart.set(null),
    });
  }

  addVariant(variantId: number, quantity = 1): Observable<Cart> {
    return this.mutate(this.api.addCartItem({ variantId, quantity }, this.pincode()));
  }

  addCombo(comboId: number, quantity = 1): Observable<Cart> {
    return this.mutate(this.api.addCartItem({ comboId, quantity }, this.pincode()));
  }

  update(itemId: number, quantity: number): Observable<Cart> {
    return this.mutate(this.api.updateCartItem(itemId, quantity, this.pincode()));
  }

  remove(itemId: number): Observable<Cart> {
    return this.mutate(this.api.removeCartItem(itemId, this.pincode()));
  }

  applyCoupon(code: string | null): Observable<Cart> {
    return this.mutate(this.api.applyCoupon(code, this.pincode()));
  }

  setPincode(pincode: string | null): void {
    this.pincode.set(pincode);
    this.load();
  }

  private mutate(request: Observable<Cart>): Observable<Cart> {
    this.busy.set(true);
    return request.pipe(
      tap({
        next: (cart) => {
          this.remember(cart);
          this.busy.set(false);
        },
        error: () => this.busy.set(false),
      }),
    );
  }

  private remember(cart: Cart): void {
    if (cart?.cartKey) localStorage.setItem('gkt_cart_key', cart.cartKey);
    this.cart.set(cart);
  }
}
