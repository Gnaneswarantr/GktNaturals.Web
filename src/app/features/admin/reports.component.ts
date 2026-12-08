import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { Report } from '../../core/models';
import { ToastService } from '../../core/toast.service';

@Component({
  selector: 'app-admin-reports',
  imports: [CurrencyPipe, DatePipe, FormsModule],
  templateUrl: './reports.component.html',
})
export class AdminReportsComponent implements OnInit {
  private api = inject(ApiService);
  private toast = inject(ToastService);

  protected readonly report = signal<Report | null>(null);
  protected readonly loading = signal(true);
  protected from = '';
  protected to = '';

  private readonly maxValue = computed(() => Math.max(1, ...(this.report()?.salesTrend.map((point) => point.value) ?? [1])));

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.api.reports(this.from || undefined, this.to || undefined).subscribe({
      next: (report) => {
        this.report.set(report);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  protected barHeight(value: number): number {
    return Math.max(4, Math.round((Number(value) / this.maxValue()) * 100));
  }

  protected exportCsv(): void {
    this.api.reportExport(this.from || undefined, this.to || undefined).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement('a');
        anchor.href = url;
        anchor.download = 'gkt-orders.csv';
        anchor.click();
        setTimeout(() => URL.revokeObjectURL(url), 30000);
      },
      error: (error: unknown) => this.toast.handle(error, 'Export failed.'),
    });
  }
}
