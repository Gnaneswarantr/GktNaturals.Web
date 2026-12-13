import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { CartService } from '../../core/cart.service';
import { Address, AddressPayload } from '../../core/models';
import { ToastService } from '../../core/toast.service';

@Component({
  selector: 'app-cart-page',
  imports: [CurrencyPipe, FormsModule, RouterLink],
  templateUrl: './cart.component.html',
})
export class CartPageComponent implements OnInit {
  private api = inject(ApiService);
  private router = inject(Router);
  private toast = inject(ToastService);
  protected readonly cart = inject(CartService);
  protected readonly auth = inject(AuthService);

  protected readonly loading = signal(true);
  protected readonly busy = signal(false);
  protected readonly whatsappNumber = signal('917548833808');
  protected readonly defaultAddress = signal<Address | null>(null);
  protected readonly showWaAddressForm = signal(false);
  protected couponCode = '';
  protected waAddress = { recipientName: '', phone: '', line1: '', line2: '', landmark: '', city: '', state: '', pincode: '' };

  ngOnInit(): void {
    this.api.cart(this.cart.pincode()).subscribe({
      next: (cart) => {
        this.cart.cart.set(cart);
        localStorage.setItem('gkt_cart_key', cart.cartKey);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });

    this.api.storeInfo().subscribe({
      next: (response) => {
        const number = response.values['WhatsAppNumber'];
        if (number) this.whatsappNumber.set(number);
      },
      error: () => undefined,
    });

    if (this.auth.isSignedIn()) {
      this.api.addresses().subscribe({
        next: (addresses) => {
          const preferred = addresses.find((a) => a.isDefault) ?? addresses[0] ?? null;
          this.defaultAddress.set(preferred);
          if (preferred && !this.cart.pincode()) this.cart.setPincode(preferred.pincode);
        },
        error: () => undefined,
      });
    }
  }

  protected whatsappOrderUrl(): string {
    const cart = this.cart.cart();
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
    const address = this.defaultAddress();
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
    lines.push('Please confirm and share the delivery address and payment details.');
    return 'https://wa.me/' + this.whatsappNumber() + '?text=' + encodeURIComponent(lines.join('\n'));
  }

  protected orderOnWhatsApp(): void {
    if (this.defaultAddress()) {
      window.open(this.whatsappOrderUrl(), '_blank', 'noopener');
      return;
    }
    if (this.cart.pincode() && !this.waAddress.pincode) this.waAddress.pincode = this.cart.pincode()!;
    this.showWaAddressForm.set(true);
  }

  protected submitWaAddress(event: Event): void {
    event.preventDefault();
    const a = this.waAddress;
    const address: Address = {
      id: 0,
      recipientName: a.recipientName,
      phone: a.phone,
      line1: a.line1,
      line2: a.line2 || null,
      landmark: a.landmark || null,
      city: a.city,
      state: a.state,
      pincode: a.pincode,
      isDefault: true,
    };
    this.defaultAddress.set(address);
    this.showWaAddressForm.set(false);

    if (this.auth.isSignedIn()) {
      const payload: AddressPayload = {
        recipientName: a.recipientName,
        phone: a.phone,
        line1: a.line1,
        line2: a.line2 || null,
        landmark: a.landmark || null,
        city: a.city,
        state: a.state,
        pincode: a.pincode,
        isDefault: true,
      };
      this.api.createAddress(payload).subscribe({
        next: (saved) => this.defaultAddress.set(saved),
        error: () => undefined,
      });
    }

    this.cart.setPincode(a.pincode);
    window.open(this.whatsappOrderUrl(), '_blank', 'noopener');
  }

  protected freeDeliveryProgress(): number {
    const value = this.cart.cart();
    if (!value) return 0;
    const remaining = value.amountForFreeDelivery ?? 0;
    if (remaining <= 0) return 100;
    const target = value.subTotal + remaining;
    return Math.min(100, Math.round((value.subTotal / target) * 100));
  }

  protected canCheckout(): boolean {
    return (this.cart.cart()?.items.length ?? 0) > 0 && !this.cart.cart()!.items.some((item) => item.note);
  }

  protected change(itemId: number, quantity: number): void {
    this.busy.set(true);
    this.cart.update(itemId, quantity).subscribe({
      next: () => this.busy.set(false),
      error: (error: any) => {
        this.busy.set(false);
        this.toast.handle(error);
      },
    });
  }

  protected remove(itemId: number): void {
    this.busy.set(true);
    this.cart.remove(itemId).subscribe({
      next: () => {
        this.busy.set(false);
        this.toast.info('Item removed from cart');
      },
      error: (error: any) => {
        this.busy.set(false);
        this.toast.handle(error);
      },
    });
  }

  protected applyCoupon(event: Event): void {
    event.preventDefault();
    if (!this.couponCode.trim()) return;

    this.busy.set(true);
    this.cart.applyCoupon(this.couponCode.trim().toUpperCase()).subscribe({
      next: (cart) => {
        this.busy.set(false);
        this.toast.success('Coupon ' + cart.couponCode + ' applied');
      },
      error: (error: any) => {
        this.busy.set(false);
        this.toast.handle(error, 'This coupon could not be applied.');
      },
    });
  }

  protected removeCoupon(): void {
    this.busy.set(true);
    this.cart.applyCoupon(null).subscribe({
      next: () => {
        this.busy.set(false);
        this.couponCode = '';
        this.toast.info('Coupon removed');
      },
      error: (error: any) => {
        this.busy.set(false);
        this.toast.handle(error);
      },
    });
  }

  protected checkout(): void {
    if (!this.auth.isSignedIn()) {
      void this.router.navigate(['/login'], { queryParams: { returnUrl: '/checkout' } });
      return;
    }
    void this.router.navigate(['/checkout']);
  }
}