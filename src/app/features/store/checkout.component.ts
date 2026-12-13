import { Component, OnInit, inject, signal } from '@angular/core';
import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { CartService } from '../../core/cart.service';
import { Address, AddressPayload, OrderDetail, Serviceability } from '../../core/models';
import { ToastService } from '../../core/toast.service';

@Component({
  selector: 'app-checkout',
  imports: [CurrencyPipe, DecimalPipe, ReactiveFormsModule, RouterLink],
  templateUrl: './checkout.component.html',
})
export class CheckoutComponent implements OnInit {
  private api = inject(ApiService);
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private toast = inject(ToastService);
  protected readonly cart = inject(CartService);

  protected readonly stepLabels = ['Address', 'Payment', 'Review'];
  protected readonly step = signal(1);
  protected readonly loading = signal(true);
  protected readonly placing = signal(false);
  protected readonly saving = signal(false);
  protected readonly addresses = signal<Address[]>([]);
  protected readonly selectedAddressId = signal<number | null>(null);
  protected readonly serviceability = signal<Serviceability | null>(null);
  protected readonly showAddressForm = signal(false);
  protected readonly paymentMethod = signal<'Upi' | 'Cod' | 'WhatsApp'>('Upi');
  protected readonly upiEnabled = signal(true);
  protected readonly codEnabled = signal(true);
  protected readonly codMax = signal(10000);
  protected readonly whatsappNumber = signal('917548833808');

  protected readonly addressForm = this.fb.nonNullable.group({
    recipientName: ['', Validators.required],
    phone: ['', [Validators.required, Validators.pattern(/^[6-9]\d{9}$/)]],
    line1: ['', Validators.required],
    line2: [''],
    landmark: [''],
    city: ['', Validators.required],
    state: ['', Validators.required],
    pincode: ['', [Validators.required, Validators.pattern(/^\d{6}$/)]],
    isDefault: [false],
  });

  ngOnInit(): void {
    this.api.addresses().subscribe({
      next: (addresses) => {
        this.addresses.set(addresses);
        const preferred = addresses.find((a) => a.isDefault) ?? addresses[0];
        if (preferred) this.selectAddress(preferred);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });

    this.api.storeInfo().subscribe({
      next: (response) => {
        const values = response.values;
        this.upiEnabled.set(values['UpiEnabled'] !== 'false');
        this.codEnabled.set(values['CodEnabled'] !== 'false');
        this.codMax.set(Number(values['CodMaxAmount'] || 10000));
        if (values['WhatsAppNumber']) this.whatsappNumber.set(values['WhatsAppNumber']);
        if (!this.upiEnabled()) this.paymentMethod.set('Cod');
      },
      error: () => undefined,
    });

    this.cart.load();
  }

  protected selectAddress(address: Address): void {
    this.selectedAddressId.set(address.id);
    this.cart.setPincode(address.pincode);

    this.api.serviceability(address.pincode).subscribe({
      next: (service) => this.serviceability.set(service),
      error: () => this.serviceability.set(null),
    });
  }

  protected isServiceable(): boolean {
    return this.serviceability()?.isServiceable ?? false;
  }

  protected selectedAddress(): Address | undefined {
    return this.addresses().find((a) => a.id === this.selectedAddressId());
  }

  protected codLimitExceeded(): boolean {
    const total = this.cart.cart()?.grandTotal ?? 0;
    return this.paymentMethod() === 'Cod' && total > this.codMax();
  }

  protected whatsappOrderUrl(): string {
    const cart = this.cart.cart();
    const address = this.selectedAddress();
    if (!cart) return 'https://wa.me/' + this.whatsappNumber();
    const lines: string[] = [];
    lines.push('Hello GKT Naturals, I would like to place an order.');
    lines.push('');
    lines.push('Products:');
    cart.items.forEach((item, index) => {
      lines.push(`${index + 1}. ${item.name} - ${item.size} x ${item.quantity} = Rs. ${item.lineTotal}`);
    });
    lines.push('');
    lines.push('Delivery details:');
    if (address) {
      lines.push(`${address.recipientName}`);
      lines.push(`${address.line1}${address.line2 ? ', ' + address.line2 : ''}`);
      if (address.landmark) lines.push(`Landmark: ${address.landmark}`);
      lines.push(`${address.city}, ${address.state} - ${address.pincode}`);
      lines.push(`Phone: ${address.phone}`);
    } else {
      lines.push(`PIN code: ${this.cart.pincode() ?? 'Not set'}`);
    }
    lines.push('');
    lines.push('Price summary:');
    lines.push(`Subtotal: Rs. ${cart.subTotal}`);
    if (cart.discountTotal > 0) {
      lines.push(`Discount${cart.couponCode ? ' (' + cart.couponCode + ')' : ''}: -Rs. ${cart.discountTotal}`);
    }
    lines.push(`Delivery: Rs. ${cart.deliveryFee}`);
    lines.push(`GST: Rs. ${cart.taxTotal}`);
    lines.push(`Total: Rs. ${cart.grandTotal}`);
    lines.push('');
    lines.push(`Payment method: ${this.paymentMethod() === 'Cod' ? 'Cash on Delivery' : 'UPI'}`);
    lines.push('Please confirm the order.');
    return 'https://wa.me/' + this.whatsappNumber() + '?text=' + encodeURIComponent(lines.join('\n'));
  }


  protected orderOnWhatsApp(): void {
    if (!this.selectedAddress()) {
      this.step.set(1);
      this.toast.error('Please fill your delivery address first.');
      return;
    }
    window.open(this.whatsappOrderUrl(), '_blank', 'noopener');
  }

  protected whatsappOrderUrlForOrder(order: OrderDetail): string {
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
    if (order.discountTotal > 0) {
      lines.push(`Discount${order.couponCode ? ' (' + order.couponCode + ')' : ''}: -Rs. ${order.discountTotal}`);
    }
    lines.push(`Delivery: Rs. ${order.deliveryFee}`);
    lines.push(`GST: Rs. ${order.taxTotal}`);
    lines.push(`Total: Rs. ${order.grandTotal}`);
    lines.push('');
    lines.push('Payment method: UPI / WhatsApp');
    lines.push('Please confirm the order.');
    return 'https://wa.me/' + this.whatsappNumber() + '?text=' + encodeURIComponent(lines.join('\n'));

  }

  protected saveAddress(event: Event): void {
    event.preventDefault();
    if (this.addressForm.invalid) {
      this.addressForm.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    const payload = this.addressForm.getRawValue() as AddressPayload;

    this.api.createAddress(payload).subscribe({
      next: (address) => {
        this.saving.set(false);
        this.addresses.update((list) => [address, ...list]);
        this.selectAddress(address);
        this.showAddressForm.set(false);
        this.addressForm.reset({ isDefault: false });
        this.toast.success('Address saved');
      },
      error: (error: any) => {
        this.saving.set(false);
        this.toast.handle(error);
      },
    });
  }

  protected placeOrder(): void {
    if (this.placing()) return;

    const addressId = this.selectedAddressId();
    if (!addressId) {
      this.step.set(1);
      this.toast.error('Choose a delivery address.');
      return;
    }

    const isWhatsApp = this.paymentMethod() === 'WhatsApp';

    this.placing.set(true);
    const idempotencyKey = crypto.randomUUID();

    this.api
      .createOrder({
        addressId,
        paymentMethod: this.paymentMethod(),
        couponCode: this.cart.cart()?.couponCode ?? null,
        idempotencyKey,
      })
      .subscribe({
        next: (order) => {
          this.placing.set(false);
          this.cart.applyCoupon(null).subscribe({ next: () => undefined, error: () => undefined });
          this.cart.cart.set(null);
          if (isWhatsApp) {
            // Redirect this tab to WhatsApp with the full order details.
            window.location.href = this.whatsappOrderUrlForOrder(order);
            return;
          }
          void this.router.navigate(['/order', order.id]);
        },
        error: (error: any) => {
          this.placing.set(false);
          this.toast.handle(error, 'We could not place your order. Please review your cart.');
        },
      });
  }
}
