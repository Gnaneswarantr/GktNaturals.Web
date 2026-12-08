import { Component, OnInit, inject, signal } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { Dashboard } from '../../core/models';

@Component({
  selector: 'app-account-dashboard',
  imports: [CurrencyPipe, DatePipe, RouterLink],
  templateUrl: './account-dashboard.component.html',
})
export class AccountDashboardComponent implements OnInit {
  private api = inject(ApiService);

  protected readonly dashboard = signal<Dashboard | null>(null);
  protected readonly loading = signal(true);

  ngOnInit(): void {
    this.api.dashboard().subscribe({
      next: (dashboard) => {
        this.dashboard.set(dashboard);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
