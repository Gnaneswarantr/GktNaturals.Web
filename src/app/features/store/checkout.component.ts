import { Component, OnInit, inject, signal } from '@angular/core';
import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { CartService } from '../../core/cart.service';
import { Address, AddressPayload, Serviceability } from '../../core/models';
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
  protected readonly paymentMethod = signal<'Upi' | 'Cod'>('Upi');
  protected readonly upiEnabled = signal(true);
  protected readonly codEnabled = signal(true);
  protected readonly codMax = signal(10000);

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
          void this.router.navigate(['/order', order.id]);
        },
        error: (error: any) => {
          this.placing.set(false);
          this.toast.handle(error, 'We could not place your order. Please review your cart.');
        },
      });
  }
}
