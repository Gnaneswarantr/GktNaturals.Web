import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { OrderDetail, PaymentInitiation } from '../../core/models';
import { ToastService } from '../../core/toast.service';

@Component({
  selector: 'app-order-success',
  imports: [CurrencyPipe, DatePipe, RouterLink],
  templateUrl: './order-success.component.html',
})
export class OrderSuccessComponent implements OnInit, OnDestroy {
  private api = inject(ApiService);
  private route = inject(ActivatedRoute);
  private toast = inject(ToastService);

  protected readonly order = signal<OrderDetail | null>(null);
  protected readonly payment = signal<PaymentInitiation | null>(null);
  protected readonly loading = signal(true);
  protected readonly checking = signal(false);
  private pollHandle: ReturnType<typeof setInterval> | null = null;

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.reload(id);
  }

  ngOnDestroy(): void {
    if (this.pollHandle) clearInterval(this.pollHandle);
  }

  private reload(id: number): void {
    this.api.order(id).subscribe({
      next: (order) => {
        this.order.set(order);
        this.loading.set(false);
        if (order.paymentMethod === 'Upi' && order.paymentStatus !== 'Paid') this.startPolling(id);
      },
      error: () => this.loading.set(false),
    });
  }

  private startPolling(id: number): void {
    if (this.pollHandle) return;
    this.pollHandle = setInterval(() => {
      const current = this.order();
      if (!current || current.paymentStatus === 'Paid') {
        if (this.pollHandle) clearInterval(this.pollHandle);
        this.pollHandle = null;
        return;
      }
      this.api.order(id).subscribe({ next: (order) => this.order.set(order), error: () => undefined });
    }, 4000);
  }

  protected payNow(): void {
    const order = this.order();
    if (!order) return;

    this.checking.set(true);
    this.api.initiateUpi(order.id).subscribe({
      next: (session) => {
        this.payment.set(session);
        this.checking.set(false);
        this.toast.info('Approve the payment request in your UPI app.');
      },
      error: (error: any) => {
        this.checking.set(false);
        this.toast.handle(error);
      },
    });
  }

  protected simulate(session: PaymentInitiation): void {
    this.checking.set(true);
    this.api.simulateUpi(session.gatewayOrderId).subscribe({
      next: (result) => {
        this.checking.set(false);
        if (result.status === 'Paid' || result.status === 'paid') {
          this.toast.success('Payment received');
          const order = this.order();
          if (order) this.reload(order.id);
          this.payment.set(null);
        } else {
          this.toast.info('Payment is still pending.');
        }
      },
      error: (error: any) => {
        this.checking.set(false);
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
