import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../core/auth.service';
import { ApiService } from '../../core/api.service';
import { ToastService } from '../../core/toast.service';

@Component({
  selector: 'app-account-profile',
  imports: [ReactiveFormsModule],
  templateUrl: './account-profile.component.html',
})
export class AccountProfileComponent implements OnInit {
  private api = inject(ApiService);
  private fb = inject(FormBuilder);
  private toast = inject(ToastService);
  protected readonly auth = inject(AuthService);

  protected readonly savingProfile = signal(false);
  protected readonly savingPassword = signal(false);

  protected readonly profileForm = this.fb.nonNullable.group({
    fullName: ['', Validators.required],
    email: [''],
  });

  protected readonly passwordForm = this.fb.nonNullable.group({
    currentPassword: ['', Validators.required],
    newPassword: ['', [Validators.required, Validators.minLength(8)]],
  });

  ngOnInit(): void {
    const user = this.auth.user();
    this.profileForm.patchValue({ fullName: user?.fullName ?? '', email: user?.email ?? '' });
  }

  protected saveProfile(event: Event): void {
    event.preventDefault();
    if (this.profileForm.invalid) {
      this.profileForm.markAllAsTouched();
      return;
    }

    this.savingProfile.set(true);
    const value = this.profileForm.getRawValue();

    this.auth.updateProfile({ fullName: value.fullName.trim(), email: value.email.trim() || null }).subscribe({
      next: () => {
        this.savingProfile.set(false);
        this.toast.success('Profile updated');
      },
      error: (error: any) => {
        this.savingProfile.set(false);
        this.toast.handle(error);
      },
    });
  }

  protected changePassword(event: Event): void {
    event.preventDefault();
    if (this.passwordForm.invalid) {
      this.passwordForm.markAllAsTouched();
      return;
    }

    this.savingPassword.set(true);
    this.api.changePassword(this.passwordForm.getRawValue()).subscribe({
      next: () => {
        this.savingPassword.set(false);
        this.passwordForm.reset();
        this.toast.success('Password updated. Please sign in again.');
        this.auth.signOut();
      },
      error: (error: any) => {
        this.savingPassword.set(false);
        this.toast.handle(error);
      },
    });
  }
}
