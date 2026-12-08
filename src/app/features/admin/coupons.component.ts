import { Component, OnInit, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { Combo, Coupon, CouponPayload, StockRow } from '../../core/models';
import { ToastService } from '../../core/toast.service';

@Component({
  selector: 'app-admin-coupons',
  imports: [CurrencyPipe, DatePipe, FormsModule],
  templateUrl: './coupons.component.html',
})
export class AdminCouponsComponent implements OnInit {
  private api = inject(ApiService);
  private toast = inject(ToastService);
  protected readonly auth = inject(AuthService);

  protected readonly tab = signal<'coupons' | 'combos'>('coupons');
  protected readonly coupons = signal<Coupon[]>([]);
  protected readonly combos = signal<Combo[]>([]);
  protected readonly variants = signal<StockRow[]>([]);
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly showCouponForm = signal(false);
  protected readonly showComboForm = signal(false);
  protected readonly couponId = signal<number | null>(null);
  protected readonly comboId = signal<number | null>(null);
  protected readonly comboItems = signal<{ productVariantId: number; quantity: number }[]>([]);

  protected couponModel = {
    code: '',
    description: '',
    type: 'Percentage',
    value: 10,
    minimumOrderAmount: 599,
    maxDiscountAmount: 150 as number | null,
    startsAt: new Date().toISOString().slice(0, 10),
    endsAt: '' as string,
    usageLimit: 500 as number | null,
    perCustomerLimit: 1 as number | null,
    isActive: true,
  };

  protected comboModel = { name: '', description: '', imageUrl: '', comboPrice: 0, isActive: true };

  ngOnInit(): void {
    this.load();
    this.api.inventory({ pageSize: 100 }).subscribe({
      next: (response) => this.variants.set(response.items),
      error: () => undefined,
    });
  }

  private load(): void {
    this.loading.set(true);
    this.api.coupons().subscribe({
      next: (coupons) => {
        this.coupons.set(coupons);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });

    this.api.adminCombos().subscribe({
      next: (combos) => this.combos.set(combos),
      error: () => undefined,
    });
  }

  protected startCoupon(): void {
    this.couponId.set(null);
    this.couponModel = {
      code: '',
      description: '',
      type: 'Percentage',
      value: 10,
      minimumOrderAmount: 599,
      maxDiscountAmount: 150,
      startsAt: new Date().toISOString().slice(0, 10),
      endsAt: '',
      usageLimit: 500,
      perCustomerLimit: 1,
      isActive: true,
    };
    this.showCouponForm.set(true);
  }

  protected editCoupon(coupon: Coupon): void {
    this.couponId.set(coupon.id);
    this.couponModel = {
      code: coupon.code,
      description: coupon.description ?? '',
      type: coupon.type,
      value: coupon.value,
      minimumOrderAmount: coupon.minimumOrderAmount,
      maxDiscountAmount: coupon.maxDiscountAmount ?? null,
      startsAt: coupon.startsAt.slice(0, 10),
      endsAt: coupon.endsAt ? coupon.endsAt.slice(0, 10) : '',
      usageLimit: coupon.usageLimit ?? null,
      perCustomerLimit: coupon.perCustomerLimit ?? null,
      isActive: coupon.isActive,
    };
    this.showCouponForm.set(true);
  }

  protected saveCoupon(event: Event): void {
    event.preventDefault();
    if (!this.couponModel.code.trim()) {
      this.toast.error('Coupon code is required.');
      return;
    }

    const payload: CouponPayload = {
      code: this.couponModel.code.trim().toUpperCase(),
      description: this.couponModel.description || null,
      type: this.couponModel.type,
      value: Number(this.couponModel.value),
      minimumOrderAmount: Number(this.couponModel.minimumOrderAmount || 0),
      maxDiscountAmount: this.couponModel.maxDiscountAmount ? Number(this.couponModel.maxDiscountAmount) : null,
      startsAt: new Date(this.couponModel.startsAt).toISOString(),
      endsAt: this.couponModel.endsAt ? new Date(this.couponModel.endsAt).toISOString() : null,
      usageLimit: this.couponModel.usageLimit ? Number(this.couponModel.usageLimit) : null,
      perCustomerLimit: this.couponModel.perCustomerLimit ? Number(this.couponModel.perCustomerLimit) : null,
      isActive: this.couponModel.isActive,
    };

    this.saving.set(true);
    const id = this.couponId();
    const request = id ? this.api.updateCoupon(id, payload) : this.api.createCoupon(payload);

    request.subscribe({
      next: () => {
        this.saving.set(false);
        this.showCouponForm.set(false);
        this.toast.success(id ? 'Coupon updated' : 'Coupon created');
        this.load();
      },
      error: (error: unknown) => {
        this.saving.set(false);
        this.toast.handle(error);
      },
    });
  }

  protected deactivateCoupon(coupon: Coupon): void {
    this.api.deactivateCoupon(coupon.id).subscribe({
      next: () => {
        this.toast.info('Coupon deactivated');
        this.load();
      },
      error: (error: unknown) => this.toast.handle(error),
    });
  }

  protected startCombo(): void {
    this.comboId.set(null);
    this.comboModel = { name: '', description: '', imageUrl: '', comboPrice: 0, isActive: true };
    this.comboItems.set([{ productVariantId: 0, quantity: 1 }]);
    this.showComboForm.set(true);
  }

  protected editCombo(combo: Combo): void {
    this.comboId.set(combo.id);
    this.comboModel = {
      name: combo.name,
      description: combo.description ?? '',
      imageUrl: combo.imageUrl ?? '',
      comboPrice: combo.comboPrice,
      isActive: combo.isAvailable,
    };
    this.comboItems.set(combo.items.map((item) => ({ productVariantId: item.variantId, quantity: item.quantity })));
    this.showComboForm.set(true);
  }

  protected addComboItem(): void {
    this.comboItems.update((items) => [...items, { productVariantId: 0, quantity: 1 }]);
  }

  protected removeComboItem(index: number): void {
    this.comboItems.update((items) => items.filter((_, i) => i !== index));
  }

  protected saveCombo(event: Event): void {
    event.preventDefault();
    const items = this.comboItems().filter((item) => item.productVariantId > 0 && item.quantity > 0);

    if (!this.comboModel.name.trim() || items.length === 0 || this.comboModel.comboPrice <= 0) {
      this.toast.error('Add a name, at least one pack size and a combo price.');
      return;
    }

    this.saving.set(true);
    const payload = {
      name: this.comboModel.name.trim(),
      description: this.comboModel.description || null,
      imageUrl: this.comboModel.imageUrl || null,
      comboPrice: Number(this.comboModel.comboPrice),
      isActive: this.comboModel.isActive,
      items,
    };

    const id = this.comboId();
    const request = (id ? this.api.updateCombo(id, payload) : this.api.createCombo(payload)) as any;

    request.subscribe({
      next: () => {
        this.saving.set(false);
        this.showComboForm.set(false);
        this.toast.success(id ? 'Combo updated' : 'Combo created');
        this.load();
      },
      error: (error: unknown) => {
        this.saving.set(false);
        this.toast.handle(error);
      },
    });
  }

  protected deactivateCombo(combo: Combo): void {
    this.api.deactivateCombo(combo.id).subscribe({
      next: () => {
        this.toast.info('Combo deactivated');
        this.load();
      },
      error: (error: unknown) => this.toast.handle(error),
    });
  }
}
