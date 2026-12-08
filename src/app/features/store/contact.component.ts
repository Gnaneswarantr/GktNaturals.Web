import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { ToastService } from '../../core/toast.service';

@Component({
  selector: 'app-contact',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './contact.component.html',
})
export class ContactComponent implements OnInit {
  private api = inject(ApiService);
  private fb = inject(FormBuilder);
  private toast = inject(ToastService);

  protected readonly sending = signal(false);
  protected readonly store = signal<Record<string, string>>({});

  protected readonly form = this.fb.nonNullable.group({
    name: ['', Validators.required],
    phone: ['', [Validators.required, Validators.pattern(/^[6-9]\d{9}$/)]],
    email: [''],
    message: ['', [Validators.required, Validators.minLength(10)]],
  });

  ngOnInit(): void {
    this.api.storeInfo().subscribe({
      next: (response) => this.store.set(response.values),
      error: () => undefined,
    });
  }

  protected submit(event: Event): void {
    event.preventDefault();
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.sending.set(true);
    const value = this.form.getRawValue();

    this.api
      .contact({ name: value.name, phone: value.phone, email: value.email || null, message: value.message })
      .subscribe({
        next: (response) => {
          this.sending.set(false);
          this.toast.success(response.message);
          this.form.reset();
        },
        error: (error: any) => {
          this.sending.set(false);
          this.toast.handle(error);
        },
      });
  }
}
