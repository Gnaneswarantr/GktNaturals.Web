import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { AdminDashboard } from '../../core/models';

@Component({
  selector: 'app-admin-dashboard',
  imports: [CurrencyPipe, DatePipe, FormsModule, RouterLink],
  templateUrl: './dashboard.component.html',
})
export class AdminDashboardComponent implements OnInit {
  private api = inject(ApiService);

  protected readonly dashboard = signal<AdminDashboard | null>(null);
  protected readonly loading = signal(true);
  protected from = '';
  protected to = '';

  private readonly maxValue = computed(() => Math.max(1, ...(this.dashboard()?.salesTrend.map((point) => point.value) ?? [1])));

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.api.adminDashboard(this.from || undefined, this.to || undefined).subscribe({
      next: (dashboard) => {
        this.dashboard.set(dashboard);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  protected barHeight(value: number): number {
    return Math.max(4, Math.round((Number(value) / this.maxValue()) * 100));
  }

  protected statusWidth(count: number): number {
    const total = (this.dashboard()?.statusBreakdown ?? []).reduce((sum, row) => sum + row.count, 0);
    return total === 0 ? 0 : Math.round((count / total) * 100);
  }
}
