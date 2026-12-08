import { Component, OnInit, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { Banner, Category, Combo, ProductCard } from '../../core/models';
import { ProductCardComponent } from '../../shared/product-card.component';
import { CartService } from '../../core/cart.service';
import { ToastService } from '../../core/toast.service';

@Component({
  selector: 'app-home',
  imports: [RouterLink, CurrencyPipe, ProductCardComponent],
  templateUrl: './home.component.html',
})
export class HomeComponent implements OnInit {
  private api = inject(ApiService);
  protected readonly cart = inject(CartService);
  private toast = inject(ToastService);

  protected readonly banners = signal<Banner[]>([]);
  protected readonly banner = signal<Banner | null>(null);
  protected readonly categories = signal<Category[]>([]);
  protected readonly featured = signal<ProductCard[]>([]);
  protected readonly combos = signal<Combo[]>([]);
  protected readonly combo = signal<Combo | null>(null);
  protected readonly loading = signal(true);

  ngOnInit(): void {
    this.api.banners().subscribe({
      next: (banners) => {
        this.banners.set(banners);
        this.banner.set(banners[0] ?? null);
      },
      error: () => undefined,
    });

    this.api.categories().subscribe({
      next: (categories) => this.categories.set(categories),
      error: () => undefined,
    });

    this.api.products({ pageSize: 4, sort: 'featured' }).subscribe({
      next: (response) => {
        this.featured.set(response.items);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });

    this.api.combos().subscribe({
      next: (combos) => {
        this.combos.set(combos);
        this.combo.set(combos[0] ?? null);
      },
      error: () => undefined,
    });
  }

  protected addCombo(combo: Combo): void {
    this.cart.addCombo(combo.id, 1).subscribe({
      next: () => this.toast.success(combo.name + ' added to cart'),
      error: (error: any) => this.toast.handle(error, 'Could not add this combo.'),
    });
  }
}
