import { Component, OnInit, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { DeliveryZone, DispatchItem } from '../../core/models';
import { ToastService } from '../../core/toast.service';

@Component({
  selector: 'app-admin-delivery',
  imports: [CurrencyPipe, FormsModule, RouterLink],
  templateUrl: './delivery.component.html',
})
export class AdminDeliveryComponent implements OnInit {
  private api = inject(ApiService);
  private toast = inject(ToastService);
  protected readonly auth = inject(AuthService);

  protected readonly zones = signal<DeliveryZone[]>([]);
  protected readonly dispatch = signal<DispatchItem[]>([]);
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly showZoneForm = signal(false);
  protected readonly zoneId = signal<number | null>(null);
  protected readonly assignItem = signal<DispatchItem | null>(null);

  protected zoneModel = {
    name: '',
    deliveryFee: 49,
    freeDeliveryThreshold: 999,
    estimatedDays: 3,
    isActive: true,
    pincodesText: '',
  };

  protected assignment = { assigneeName: '', assigneePhone: '', trackingReference: '', deliveryStatus: 'Assigned' };

  ngOnInit(): void {
    this.load();
  }

  private load(): void {
    this.loading.set(true);
    this.api.zones().subscribe({
      next: (zones) => {
        this.zones.set(zones);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });

    this.api.dispatch().subscribe({
      next: (dispatch) => this.dispatch.set(dispatch),
      error: () => undefined,
    });
  }

  protected startZone(): void {
    this.zoneId.set(null);
    this.zoneModel = { name: '', deliveryFee: 49, freeDeliveryThreshold: 999, estimatedDays: 3, isActive: true, pincodesText: '' };
    this.showZoneForm.set(true);
  }

  protected editZone(zone: DeliveryZone): void {
    this.zoneId.set(zone.id);
    this.zoneModel = {
      name: zone.name,
      deliveryFee: zone.deliveryFee,
      freeDeliveryThreshold: zone.freeDeliveryThreshold,
      estimatedDays: zone.estimatedDays,
      isActive: zone.isActive,
      pincodesText: zone.pincodes.join(', '),
    };
    this.showZoneForm.set(true);
  }

  protected saveZone(event: Event): void {
    event.preventDefault();
    const pincodes = this.zoneModel.pincodesText
      .split(/[\s,]+/)
      .map((pin) => pin.trim())
      .filter(Boolean);

    if (!this.zoneModel.name.trim() || pincodes.length === 0) {
      this.toast.error('Enter a zone name and at least one PIN code.');
      return;
    }

    this.saving.set(true);
    const payload = {
      name: this.zoneModel.name.trim(),
      deliveryFee: Number(this.zoneModel.deliveryFee),
      freeDeliveryThreshold: Number(this.zoneModel.freeDeliveryThreshold),
      estimatedDays: Number(this.zoneModel.estimatedDays),
      isActive: this.zoneModel.isActive,
      pincodes,
    };

    const id = this.zoneId();
    const request = (id ? this.api.updateZone(id, payload) : this.api.createZone(payload)) as any;

    request.subscribe({
      next: () => {
        this.saving.set(false);
        this.showZoneForm.set(false);
        this.toast.success(id ? 'Zone updated' : 'Zone created');
        this.load();
      },
      error: (error: unknown) => {
        this.saving.set(false);
        this.toast.handle(error);
      },
    });
  }

  protected removeZone(zone: DeliveryZone): void {
    if (!confirm('Delete zone ' + zone.name + '?')) return;

    this.api.deleteZone(zone.id).subscribe({
      next: () => {
        this.toast.info('Zone deleted');
        this.load();
      },
      error: (error: unknown) => this.toast.handle(error),
    });
  }

  protected assign(item: DispatchItem): void {
    this.assignment = {
      assigneeName: item.assigneeName ?? '',
      assigneePhone: '',
      trackingReference: item.trackingReference ?? '',
      deliveryStatus: item.deliveryStatus || 'Assigned',
    };
    this.assignItem.set(item);
  }

  protected saveAssignment(event: Event): void {
    event.preventDefault();
    const item = this.assignItem();
    if (!item) return;

    this.saving.set(true);
    this.api
      .assignDelivery({
        orderId: item.orderId,
        assigneeName: this.assignment.assigneeName || null,
        assigneePhone: this.assignment.assigneePhone || null,
        trackingReference: this.assignment.trackingReference || null,
        deliveryStatus: this.assignment.deliveryStatus,
      })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.assignItem.set(null);
          this.toast.success('Delivery updated');
          this.load();
        },
        error: (error: unknown) => {
          this.saving.set(false);
          this.toast.handle(error);
        },
      });
  }
}
