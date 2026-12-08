import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { CartService } from '../../core/cart.service';
import { ToastService } from '../../core/toast.service';

@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './register.component.html',
})
export class RegisterComponent {
  private auth = inject(AuthService);
  private cart = inject(CartService);
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private toast = inject(ToastService);

  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly form = this.fb.nonNullable.group(
    {
      fullName: ['', [Validators.required, Validators.minLength(2)]],
      mobile: ['', [Validators.required, Validators.pattern(/^[6-9]\d{9}$/)]],
      email: [''],
      password: ['', [Validators.required, Validators.minLength(8)]],
      confirmPassword: ['', Validators.required],
    },
    {
      validators: (group) =>
        group.get('password')?.value === group.get('confirmPassword')?.value ? null : { mismatch: true },
    },
  );

  protected submit(event: Event): void {
    event.preventDefault();
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.error.set(null);
    const value = this.form.getRawValue();

    this.auth
      .register({
        fullName: value.fullName.trim(),
        mobile: value.mobile.trim(),
        email: value.email.trim() || null,
        password: value.password,
      })
      .subscribe({
        next: () => {
          this.loading.set(false);
          this.toast.success('Account created. Happy cooking!');
          this.cart.load();
          void this.router.navigate(['/account']);
        },
        error: (error: any) => {
          this.loading.set(false);
          this.error.set(error?.error?.detail ?? 'We could not create your account.');
        },
      });
  }
}
