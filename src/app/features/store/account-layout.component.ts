import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-account-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './account-layout.component.html',
})
export class AccountLayoutComponent {
  protected readonly auth = inject(AuthService);
}
