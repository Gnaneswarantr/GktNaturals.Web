import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { AuditLog } from '../../core/models';
import { ToastService } from '../../core/toast.service';

@Component({
  selector: 'app-admin-settings',
  imports: [DatePipe, FormsModule],
  templateUrl: './settings.component.html',
})
export class AdminSettingsComponent implements OnInit {
  private api = inject(ApiService);
  private toast = inject(ToastService);
  protected readonly auth = inject(AuthService);

  protected values: Record<string, string> = {};
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly audit = signal<AuditLog[]>([]);
  protected readonly auditPage = signal(1);
  protected readonly auditTotal = signal(0);
  private readonly auditPageSize = 10;

  ngOnInit(): void {
    this.api.settings().subscribe({
      next: (response) => {
        this.values = { ...response.values };
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.toast.handle(error);
      },
    });

    this.loadAudit(1);
  }

  protected save(): void {
    this.saving.set(true);
    this.api.saveSettings(this.values).subscribe({
      next: (response) => {
        this.saving.set(false);
        this.values = { ...response.values };
        this.toast.success('Settings saved');
        this.loadAudit(1);
      },
      error: (error: unknown) => {
        this.saving.set(false);
        this.toast.handle(error);
      },
    });
  }

  protected loadAudit(page: number): void {
    this.auditPage.set(page);
    this.api.auditLogs({ page, pageSize: this.auditPageSize }).subscribe({
      next: (response) => {
        this.audit.set(response.items);
        this.auditTotal.set(response.total);
      },
      error: () => undefined,
    });
  }

  protected auditPages(): number[] {
    return Array.from({ length: Math.ceil(this.auditTotal() / this.auditPageSize) }, (_, index) => index + 1);
  }
}
