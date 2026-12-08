import { Component, OnInit, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { OrderSummary } from '../../core/models';

@Component({
  selector: 'app-account-orders',
  imports: [CurrencyPipe, DatePipe, RouterLink],
  templateUrl: './account-orders.component.html',
})
export class AccountOrdersComponent implements OnInit {
  private api = inject(ApiService);

  protected readonly filters = [
    { label: 'All', value: '' },
    { label: 'In progress', value: 'Placed' },
    { label: 'Shipped', value: 'Shipped' },
    { label: 'Delivered', value: 'Delivered' },
    { label: 'Cancelled', value: 'Cancelled' },
  ];

  protected readonly orders = signal<OrderSummary[]>([]);
  protected readonly status = signal('');
  protected readonly page = signal(1);
  protected readonly total = signal(0);
  protected readonly pageSize = 10;
  protected readonly loading = signal(true);

  ngOnInit(): void {
    this.load();
  }

  private load(): void {
    this.loading.set(true);
    this.api.orders({ page: this.page(), pageSize: this.pageSize, status: this.status() || undefined }).subscribe({
      next: (response) => {
        this.orders.set(response.items);
        this.total.set(response.total);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  protected setStatus(value: string): void {
    this.status.set(value);
    this.page.set(1);
    this.load();
  }

  protected pages(): number[] {
    return Array.from({ length: Math.ceil(this.total() / this.pageSize) }, (_, index) => index + 1);
  }

  protected goTo(page: number): void {
    this.page.set(page);
    this.load();
  }
}
