import { Component, OnInit, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { CustomerDetail, CustomerRow } from '../../core/models';
import { ToastService } from '../../core/toast.service';

@Component({
  selector: 'app-admin-customers',
  imports: [CurrencyPipe, DatePipe, FormsModule, RouterLink],
  templateUrl: './customers.component.html',
})
export class AdminCustomersComponent implements OnInit {
  private api = inject(ApiService);
  private toast = inject(ToastService);
  protected readonly auth = inject(AuthService);

  protected readonly customers = signal<CustomerRow[]>([]);
  protected readonly detail = signal<CustomerDetail | null>(null);
  protected readonly loading = signal(true);
  protected readonly page = signal(1);
  protected readonly total = signal(0);
  protected notes = '';
  private readonly pageSize = 20;

  protected search = '';

  ngOnInit(): void {
    this.load(1);
  }

  protected load(page: number): void {
    this.page.set(page);
    this.loading.set(true);

    this.api.customers({ search: this.search || undefined, page, pageSize: this.pageSize }).subscribe({
      next: (response) => {
        this.customers.set(response.items);
        this.total.set(response.total);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  protected pages(): number[] {
    return Array.from({ length: Math.ceil(this.total() / this.pageSize) }, (_, index) => index + 1);
  }

  protected open(id: number): void {
    this.api.customer(id).subscribe({
      next: (customer) => {
        this.detail.set(customer);
        this.notes = customer.internalNotes ?? '';
      },
      error: (error: unknown) => this.toast.handle(error),
    });
  }

  protected toggleStatus(customer: CustomerDetail): void {
    const next = !customer.isActive;
    this.api.updateCustomerStatus(customer.id, { isActive: next, internalNotes: this.notes }).subscribe({
      next: () => {
        this.toast.info(next ? 'Account reactivated' : 'Account deactivated');
        this.open(customer.id);
        this.load(this.page());
      },
      error: (error: unknown) => this.toast.handle(error),
    });
  }

  protected saveNotes(customer: CustomerDetail): void {
    this.api.updateCustomerStatus(customer.id, { isActive: customer.isActive, internalNotes: this.notes }).subscribe({
      next: () => this.toast.success('Notes saved'),
      error: (error: unknown) => this.toast.handle(error),
    });
  }
}
