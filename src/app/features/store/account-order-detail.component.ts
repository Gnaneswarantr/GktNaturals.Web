import { Component, OnInit, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { OrderDetail } from '../../core/models';
import { ToastService } from '../../core/toast.service';

@Component({
  selector: 'app-account-order-detail',
  imports: [CurrencyPipe, DatePipe, RouterLink],
  templateUrl: './account-order-detail.component.html',
})
export class AccountOrderDetailComponent implements OnInit {
  private api = inject(ApiService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private toast = inject(ToastService);

  protected readonly order = signal<OrderDetail | null>(null);
  protected readonly loading = signal(true);
  protected readonly showCancel = signal(false);
  protected readonly cancelling = signal(false);
  protected readonly cancelReason = signal('');

  ngOnInit(): void {
    this.load();
  }

  private load(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.api.order(id).subscribe({
      next: (order) => {
        this.order.set(order);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  protected canCancel(): boolean {
    const status = this.order()?.status;
    return status === 'Placed' || status === 'Confirmed' || status === 'Packed';
  }

  protected cancel(): void {
    const order = this.order();
    if (!order) return;

    this.cancelling.set(true);
    this.api.cancelOrder(order.id, this.cancelReason() || 'Cancelled by customer').subscribe({
      next: () => {
        this.cancelling.set(false);
        this.showCancel.set(false);
        this.toast.success('Order cancelled');
        this.load();
      },
      error: (error: any) => {
        this.cancelling.set(false);
        this.toast.handle(error);
      },
    });
  }

  protected downloadInvoice(): void {
    const order = this.order();
    if (!order) return;

    this.api.invoiceBlob(order.id).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        window.open(url, '_blank');
        setTimeout(() => URL.revokeObjectURL(url), 60000);
      },
      error: (error: any) => this.toast.handle(error, 'Invoice is not available yet.'),
    });
  }
}
