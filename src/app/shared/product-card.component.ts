import { Component, inject, input } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { CartService } from '../core/cart.service';
import { ProductCard } from '../core/models';
import { ToastService } from '../core/toast.service';

@Component({
  selector: 'app-product-card',
  imports: [RouterLink, CurrencyPipe],
  templateUrl: './product-card.component.html',
})
export class ProductCardComponent {
  readonly product = input.required<ProductCard>();
  protected readonly cart = inject(CartService);
  private toast = inject(ToastService);

  protected add(event: Event): void {
    event.preventDefault();
    event.stopPropagation();

    this.cart.addVariant(this.product().defaultVariantId, 1).subscribe({
      next: () => this.toast.success(this.product().name + ' added to cart'),
      error: (error) => this.toast.handle(error, 'Could not add this item to your cart.'),
    });
  }
}
