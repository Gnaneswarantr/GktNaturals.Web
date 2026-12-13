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
  protected readonly whatsappNumber = signal('917548833808');
  private pollHandle: ReturnType<typeof setInterval> | null = null;

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.reload(id);
    this.api.storeInfo().subscribe({
      next: (response) => {
        if (response.values['WhatsAppNumber']) this.whatsappNumber.set(response.values['WhatsAppNumber']);
      },
      error: () => undefined,
    });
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

  protected whatsappOrderUrl(): string {
    const order = this.order();
    if (!order) return 'https://wa.me/' + this.whatsappNumber();
    const lines: string[] = [];
    lines.push('Hello GKT Naturals, I would like to place an order.');
    lines.push('Order: ' + order.orderNumber);
    lines.push('');
    lines.push('Products:');
    order.items.forEach((item, index) => {
      lines.push(`${index + 1}. ${item.productName} - ${item.variantSize} x ${item.quantity} = Rs. ${item.lineTotal}`);
    });
    lines.push('');
    lines.push('Delivery details:');
    const address = order.shippingAddress;
    lines.push(`${address.recipientName}`);
    lines.push(`${address.line1}${address.line2 ? ', ' + address.line2 : ''}`);
    if (address.landmark) lines.push(`Landmark: ${address.landmark}`);
    lines.push(`${address.city}, ${address.state} - ${address.pincode}`);
    lines.push(`Phone: ${address.phone}`);
    lines.push('');
    lines.push('Price summary:');
    lines.push(`Subtotal: Rs. ${order.subTotal}`);
    if (order.discountTotal > 0) lines.push(`Discount: -Rs. ${order.discountTotal}`);
    lines.push(`Delivery: Rs. ${order.deliveryFee}`);
    lines.push(`GST: Rs. ${order.taxTotal}`);
    lines.push(`Total: Rs. ${order.grandTotal}`);
    lines.push('');
    lines.push('Payment method: UPI / WhatsApp');
    lines.push('Please confirm the order.');
    return 'https://wa.me/' + this.whatsappNumber() + '?text=' + encodeURIComponent(lines.join('\n'));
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
