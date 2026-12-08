import { Component, OnInit, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { AdminOrderRow } from '../../core/models';

@Component({
  selector: 'app-admin-orders',
  imports: [CurrencyPipe, DatePipe, FormsModule, RouterLink],
  templateUrl: './orders.component.html',
})
export class AdminOrdersComponent implements OnInit {
  private api = inject(ApiService);

  protected readonly statuses = ['Placed', 'Confirmed', 'Packed', 'Shipped', 'OutForDelivery', 'Delivered', 'Cancelled', 'Returned'];
  protected readonly orders = signal<AdminOrderRow[]>([]);
  protected readonly loading = signal(true);
  protected readonly page = signal(1);
  protected readonly total = signal(0);
  private readonly pageSize = 20;

  protected search = '';
  protected status = '';
  protected paymentStatus = '';
  protected from = '';
  protected to = '';

  ngOnInit(): void {
    this.load(1);
  }

  protected load(page: number): void {
    this.page.set(page);
    this.loading.set(true);

    this.api
      .adminOrders({
        search: this.search || undefined,
        status: this.status || undefined,
        paymentStatus: this.paymentStatus || undefined,
        from: this.from || undefined,
        to: this.to || undefined,
        page,
        pageSize: this.pageSize,
      })
      .subscribe({
        next: (response) => {
          this.orders.set(response.items);
          this.total.set(response.total);
          this.loading.set(false);
        },
        error: () => this.loading.set(false),
      });
  }

  protected pages(): number[] {
    return Array.from({ length: Math.ceil(this.total() / this.pageSize) }, (_, index) => index + 1);
  }
}
