import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { AdminOrderDetail } from '../../core/models';
import { ToastService } from '../../core/toast.service';

@Component({
  selector: 'app-admin-order-detail',
  imports: [CurrencyPipe, DatePipe, FormsModule, RouterLink],
  templateUrl: './order-detail.component.html',
})
export class AdminOrderDetailComponent implements OnInit {
  private api = inject(ApiService);
  private route = inject(ActivatedRoute);
  private toast = inject(ToastService);
  protected readonly auth = inject(AuthService);

  protected readonly detail = signal<AdminOrderDetail | null>(null);
  protected readonly loading = signal(true);
  protected readonly working = signal(false);

  protected action = { status: '', note: '', assigneeName: '', assigneePhone: '', trackingReference: '' };

  protected readonly nextStatuses = computed(() => {
    const status = this.detail()?.order.status;
    const transitions: Record<string, string[]> = {
      Placed: ['Confirmed', 'Cancelled'],
      Confirmed: ['Packed', 'Cancelled'],
      Packed: ['Shipped', 'Cancelled'],
      Shipped: ['OutForDelivery'],
      OutForDelivery: ['Delivered', 'Returned'],
      Delivered: ['Returned'],
      Cancelled: [],
      Returned: [],
    };
    return transitions[status ?? ''] ?? [];
  });

  ngOnInit(): void {
    this.load();
  }

  private load(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.api.adminOrder(id).subscribe({
      next: (detail) => {
        this.detail.set(detail);
        this.action.status = this.nextStatuses()[0] ?? '';
        this.action.note = '';
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  protected updateStatus(): void {
    const detail = this.detail();
    if (!detail || !this.action.status) return;

    this.working.set(true);
    this.api
      .changeOrderStatus(detail.order.id, {
        status: this.action.status,
        note: this.action.note || null,
        trackingReference: this.action.trackingReference || null,
        assigneeName: this.action.assigneeName || null,
        assigneePhone: this.action.assigneePhone || null,
      })
      .subscribe({
        next: () => {
          this.working.set(false);
          this.toast.success('Order moved to ' + this.action.status);
          this.load();
        },
        error: (error: unknown) => {
          this.working.set(false);
          this.toast.handle(error);
        },
      });
  }

  protected cancelOrder(): void {
    const detail = this.detail();
    if (!detail) return;
    const reason = prompt('Reason for cancelling this order?', 'Cancelled by staff');
    if (!reason) return;

    this.working.set(true);
    this.api.adminCancelOrder(detail.order.id, reason).subscribe({
      next: () => {
        this.working.set(false);
        this.toast.info('Order cancelled');
        this.load();
      },
      error: (error: unknown) => {
        this.working.set(false);
        this.toast.handle(error);
      },
    });
  }

  protected downloadInvoice(): void {
    const detail = this.detail();
    if (!detail) return;

    this.api.adminInvoiceBlob(detail.order.id).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        window.open(url, '_blank');
        setTimeout(() => URL.revokeObjectURL(url), 60000);
      },
      error: (error: unknown) => this.toast.handle(error),
    });
  }
}
