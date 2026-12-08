import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { Address, AddressPayload } from '../../core/models';
import { ToastService } from '../../core/toast.service';

@Component({
  selector: 'app-account-addresses',
  imports: [ReactiveFormsModule],
  templateUrl: './account-addresses.component.html',
})
export class AccountAddressesComponent implements OnInit {
  private api = inject(ApiService);
  private fb = inject(FormBuilder);
  private toast = inject(ToastService);

  protected readonly addresses = signal<Address[]>([]);
  protected readonly loading = signal(true);
  protected readonly showForm = signal(false);
  protected readonly saving = signal(false);
  protected readonly editingId = signal<number | null>(null);

  protected readonly form = this.fb.nonNullable.group({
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
    this.load();
  }

  private load(): void {
    this.api.addresses().subscribe({
      next: (addresses) => {
        this.addresses.set(addresses);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  protected startCreate(): void {
    this.editingId.set(null);
    this.form.reset({ isDefault: false });
    this.showForm.set(true);
  }

  protected edit(address: Address): void {
    this.editingId.set(address.id);
    this.form.setValue({
      recipientName: address.recipientName,
      phone: address.phone,
      line1: address.line1,
      line2: address.line2 ?? '',
      landmark: address.landmark ?? '',
      city: address.city,
      state: address.state,
      pincode: address.pincode,
      isDefault: address.isDefault,
    });
    this.showForm.set(true);
  }

  protected cancel(): void {
    this.showForm.set(false);
    this.editingId.set(null);
    this.form.reset({ isDefault: false });
  }

  protected save(event: Event): void {
    event.preventDefault();
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    const payload = this.form.getRawValue() as AddressPayload;
    const id = this.editingId();

    const request = id ? this.api.updateAddress(id, payload) : this.api.createAddress(payload);
    request.subscribe({
      next: () => {
        this.saving.set(false);
        this.showForm.set(false);
        this.editingId.set(null);
        this.toast.success(id ? 'Address updated' : 'Address added');
        this.load();
      },
      error: (error: any) => {
        this.saving.set(false);
        this.toast.handle(error);
      },
    });
  }

  protected makeDefault(address: Address): void {
    this.api
      .updateAddress(address.id, {
        recipientName: address.recipientName,
        phone: address.phone,
        line1: address.line1,
        line2: address.line2,
        landmark: address.landmark,
        city: address.city,
        state: address.state,
        pincode: address.pincode,
        isDefault: true,
      })
      .subscribe({
        next: () => {
          this.toast.success('Default address updated');
          this.load();
        },
        error: (error: any) => this.toast.handle(error),
      });
  }

  protected remove(address: Address): void {
    if (!confirm('Delete this address?')) return;

    this.api.deleteAddress(address.id).subscribe({
      next: () => {
        this.toast.info('Address deleted');
        this.load();
      },
      error: (error: any) => this.toast.handle(error),
    });
  }
}
