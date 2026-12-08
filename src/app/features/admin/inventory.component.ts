import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { InventoryResponse, StockMovement, StockRow } from '../../core/models';
import { ToastService } from '../../core/toast.service';

@Component({
  selector: 'app-admin-inventory',
  imports: [DatePipe, FormsModule],
  templateUrl: './inventory.component.html',
})
export class AdminInventoryComponent implements OnInit {
  private api = inject(ApiService);
  private toast = inject(ToastService);
  protected readonly auth = inject(AuthService);

  protected readonly inventory = signal<InventoryResponse | null>(null);
  protected readonly history = signal<StockMovement[]>([]);
  protected readonly loading = signal(true);
  protected readonly page = signal(1);
  protected readonly adjustRow = signal<StockRow | null>(null);
  protected readonly adjusting = signal(false);

  protected search = '';
  protected lowStockOnly = false;
  private readonly pageSize = 20;
  private historyVariantId: number | null = null;

  protected adjustment = { movementType: 'Receipt', quantity: 10, reason: '', reference: '' };

  ngOnInit(): void {
    this.load(1);
    this.loadHistory();
  }

  protected load(page: number): void {
    this.page.set(page);
    this.loading.set(true);

    this.api.inventory({ search: this.search || undefined, lowStock: this.lowStockOnly || null, page, pageSize: this.pageSize }).subscribe({
      next: (inventory) => {
        this.inventory.set(inventory);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  protected pages(): number[] {
    const total = this.inventory()?.total ?? 0;
    return Array.from({ length: Math.ceil(total / this.pageSize) }, (_, index) => index + 1);
  }

  protected loadHistory(): void {
    this.api.stockHistory(this.historyVariantId).subscribe({
      next: (history) => this.history.set(history),
      error: () => undefined,
    });
  }

  protected filterHistory(row: StockRow): void {
    this.historyVariantId = row.variantId;
    this.historyLabel.set(row.productName + ' · ' + row.sku);
    this.loadHistory();
  }

  protected readonly historyLabel = signal('Latest movements across all SKUs');

  protected startAdjust(row: StockRow): void {
    this.adjustment = { movementType: 'Receipt', quantity: 10, reason: '', reference: '' };
    this.adjustRow.set(row);
  }

  protected adjust(event: Event): void {
    event.preventDefault();
    const row = this.adjustRow();
    if (!row) return;
    if (!this.adjustment.quantity) {
      this.toast.error('Enter a quantity.');
      return;
    }

    this.adjusting.set(true);
    this.api
      .adjustStock({
        variantId: row.variantId,
        movementType: this.adjustment.movementType,
        quantity: Number(this.adjustment.quantity),
        reason: this.adjustment.reason || null,
        reference: this.adjustment.reference || null,
      })
      .subscribe({
        next: () => {
          this.adjusting.set(false);
          this.adjustRow.set(null);
          this.toast.success('Stock updated');
          this.load(this.page());
          this.loadHistory();
        },
        error: (error: unknown) => {
          this.adjusting.set(false);
          this.toast.handle(error);
        },
      });
  }
}
