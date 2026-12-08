import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { CartService } from '../../core/cart.service';
import { ToastService } from '../../core/toast.service';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './login.component.html',
})
export class LoginComponent {
  private auth = inject(AuthService);
  private cart = inject(CartService);
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private toast = inject(ToastService);

  protected readonly loading = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly form = this.fb.nonNullable.group({
    mobileOrEmail: ['', Validators.required],
    password: ['', Validators.required],
  });

  protected submit(event: Event): void {
    event.preventDefault();
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.error.set(null);

    const value = this.form.getRawValue();
    this.auth.login({ mobileOrEmail: value.mobileOrEmail.trim(), password: value.password }).subscribe({
      next: (response) => {
        this.loading.set(false);
        this.toast.success('Welcome back, ' + response.user.fullName.split(' ')[0]);
        this.cart.load();

        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
        const target = returnUrl || (response.user.role !== 'Customer' ? '/admin/dashboard' : '/account');
        void this.router.navigateByUrl(target);
      },
      error: (error: any) => {
        this.loading.set(false);
        this.error.set(error?.error?.detail ?? 'Incorrect mobile/email or password.');
      },
    });
  }
}
