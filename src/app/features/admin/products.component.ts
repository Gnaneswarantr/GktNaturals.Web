import { Component, OnInit, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { AdminProductRow, Category } from '../../core/models';
import { ToastService } from '../../core/toast.service';

@Component({
  selector: 'app-admin-products',
  imports: [CurrencyPipe, FormsModule, RouterLink],
  templateUrl: './products.component.html',
})
export class AdminProductsComponent implements OnInit {
  private api = inject(ApiService);
  private toast = inject(ToastService);
  protected readonly auth = inject(AuthService);

  protected readonly products = signal<AdminProductRow[]>([]);
  protected readonly categories = signal<Category[]>([]);
  protected readonly loading = signal(true);
  protected readonly page = signal(1);
  protected readonly total = signal(0);
  private readonly pageSize = 15;

  protected search = '';
  protected categoryId: number | null = null;
  protected active: boolean | null = null;

  ngOnInit(): void {
    this.api.adminCategories().subscribe({
      next: (categories) => this.categories.set(categories),
      error: () => undefined,
    });
    this.load(1);
  }

  protected load(page: number): void {
    this.page.set(page);
    this.loading.set(true);

    this.api
      .adminProducts({ search: this.search || undefined, categoryId: this.categoryId, active: this.active, page, pageSize: this.pageSize })
      .subscribe({
        next: (response) => {
          this.products.set(response.items);
          this.total.set(response.total);
          this.loading.set(false);
        },
        error: () => this.loading.set(false),
      });
  }

  protected pages(): number[] {
    return Array.from({ length: Math.ceil(this.total() / this.pageSize) }, (_, index) => index + 1);
  }

  protected deactivate(product: AdminProductRow): void {
    if (!confirm('Deactivate ' + product.name + '? It will be hidden from the storefront.')) return;

    this.api.deactivateProduct(product.id).subscribe({
      next: () => {
        this.toast.info('Product deactivated');
        this.load(this.page());
      },
      error: (error: unknown) => this.toast.handle(error),
    });
  }
}
