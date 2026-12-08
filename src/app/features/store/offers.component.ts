import { Component, OnInit, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { CartService } from '../../core/cart.service';
import { Combo } from '../../core/models';
import { ToastService } from '../../core/toast.service';

@Component({
  selector: 'app-offers',
  imports: [CurrencyPipe, RouterLink],
  templateUrl: './offers.component.html',
  styles: [
    `
      .combo-card-top {
        position: relative;
        aspect-ratio: 16 / 9;
        background: var(--cream-2);
      }
      .combo-card-top img {
        width: 100%;
        height: 100%;
        object-fit: cover;
      }
      .combo-items {
        list-style: none;
        padding: 0;
        margin: 0.8rem 0 0;
        display: grid;
        gap: 0.3rem;
        font-size: 0.86rem;
      }
      .combo-items li {
        display: flex;
        justify-content: space-between;
        gap: 1rem;
        border-bottom: 1px dashed var(--line);
        padding-bottom: 0.3rem;
      }
    `,
  ],
})
export class OffersComponent implements OnInit {
  private api = inject(ApiService);
  protected readonly cart = inject(CartService);
  private toast = inject(ToastService);

  protected readonly combos = signal<Combo[]>([]);
  protected readonly loading = signal(true);

  ngOnInit(): void {
    this.api.combos().subscribe({
      next: (combos) => {
        this.combos.set(combos);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  protected add(combo: Combo): void {
    this.cart.addCombo(combo.id, 1).subscribe({
      next: () => this.toast.success(combo.name + ' added to cart'),
      error: (error: any) => this.toast.handle(error),
    });
  }
}
