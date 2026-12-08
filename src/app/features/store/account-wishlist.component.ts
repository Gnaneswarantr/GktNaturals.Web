import { Component, OnInit, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { CartService } from '../../core/cart.service';
import { WishlistItem } from '../../core/models';
import { ToastService } from '../../core/toast.service';

@Component({
  selector: 'app-account-wishlist',
  imports: [CurrencyPipe, RouterLink],
  templateUrl: './account-wishlist.component.html',
})
export class AccountWishlistComponent implements OnInit {
  private api = inject(ApiService);
  private toast = inject(ToastService);
  private cart = inject(CartService);

  protected readonly items = signal<WishlistItem[]>([]);
  protected readonly loading = signal(true);

  ngOnInit(): void {
    this.load();
    this.cart.load();
  }

  private load(): void {
    this.api.wishlist().subscribe({
      next: (items) => {
        this.items.set(items);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  protected remove(productId: number): void {
    this.api.removeWishlist(productId).subscribe({
      next: () => {
        this.items.update((items) => items.filter((item) => item.productId !== productId));
        this.toast.info('Removed from wishlist');
      },
      error: (error: any) => this.toast.handle(error),
    });
  }
}
