import { Component, OnInit, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { CartService } from '../core/cart.service';
import { ApiService } from '../core/api.service';

@Component({
  selector: 'app-store-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './store-layout.component.html',
  styles: [
    `
      .site-header {
        position: sticky;
        top: 0;
        z-index: 80;
        background: rgba(255, 249, 233, 0.96);
        backdrop-filter: blur(10px);
        border-bottom: 1px solid var(--line);
      }
      .header-inner {
        display: flex;
        align-items: center;
        gap: 1.2rem;
        padding: 0.7rem 0;
        min-height: 68px;
      }
      .brand {
        display: inline-flex;
        align-items: center;
        gap: 0.55rem;
        color: var(--green);
        flex: none;
      }
      .brand-leaf {
        width: 30px;
        height: 30px;
        color: var(--leaf);
      }
      .brand-text strong {
        display: block;
        font-family: var(--serif);
        font-size: 1.14rem;
        line-height: 1.05;
        color: var(--green-900);
      }
      .brand-text span {
        font-size: 0.62rem;
        letter-spacing: 0.12em;
        text-transform: uppercase;
        color: var(--muted);
      }
      .main-nav {
        display: flex;
        gap: 0.2rem;
        margin-left: 1rem;
        flex: 1;
      }
      .main-nav a {
        padding: 0.45rem 0.8rem;
        border-radius: 999px;
        color: var(--ink);
        font-size: 0.9rem;
        font-weight: 500;
      }
      .main-nav a:hover,
      .main-nav a.active {
        background: var(--leaf-soft);
        color: var(--green);
      }
      .header-actions {
        display: flex;
        align-items: center;
        gap: 0.7rem;
        margin-left: auto;
      }
      .search {
        display: flex;
        align-items: center;
        background: #fff;
        border: 1px solid var(--line);
        border-radius: 999px;
        padding: 0.15rem 0.2rem 0.15rem 0.8rem;
      }
      .search input {
        border: none;
        background: transparent;
        padding: 0.35rem 0;
        font-size: 0.85rem;
        width: 130px;
        outline: none;
      }
      .search button {
        border: none;
        background: var(--leaf-soft);
        color: var(--green);
        width: 1.9rem;
        height: 1.9rem;
        border-radius: 50%;
        cursor: pointer;
        font-size: 1rem;
      }
      .icon-link {
        font-size: 0.85rem;
        color: var(--ink);
        display: inline-flex;
        gap: 0.3rem;
        align-items: center;
      }
      .cart-link {
        position: relative;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 2.4rem;
        height: 2.4rem;
        border-radius: 50%;
        background: var(--green);
        color: #fff;
        font-size: 1rem;
      }
      .cart-count {
        position: absolute;
        top: -4px;
        right: -4px;
        background: var(--gold);
        color: #2d2405;
        border-radius: 999px;
        min-width: 1.15rem;
        height: 1.15rem;
        display: grid;
        place-items: center;
        font-size: 0.66rem;
        font-weight: 800;
        padding: 0 0.2rem;
      }
      .menu-toggle {
        display: none;
        border: 1px solid var(--line);
        background: #fff;
        border-radius: 8px;
        padding: 0.35rem 0.6rem;
        cursor: pointer;
      }
      .site-footer {
        background: var(--green-900);
        color: #cfe0c3;
        margin-top: 3rem;
        padding-top: 2.6rem;
      }
      .footer-grid {
        display: grid;
        grid-template-columns: 1.4fr 1fr 1fr 1.2fr;
        gap: 2rem;
        padding-bottom: 2rem;
      }
      .site-footer h4 {
        color: #fff;
        font-size: 0.92rem;
        margin-bottom: 0.7rem;
      }
      .site-footer a {
        display: block;
        color: #cfe0c3;
        font-size: 0.86rem;
        padding: 0.16rem 0;
      }
      .site-footer a:hover {
        color: #fff;
      }
      .footer-brand {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        color: #fff;
        margin-bottom: 0.6rem;
      }
      .footer-brand strong {
        font-family: var(--serif);
        font-size: 1.15rem;
      }
      .footer-note {
        color: #a9bf9d;
        font-size: 0.82rem;
        margin-bottom: 0.6rem;
      }
      .footer-bottom {
        border-top: 1px solid rgba(255, 255, 255, 0.12);
        padding: 1rem 0 1.4rem;
        display: flex;
        justify-content: space-between;
        gap: 1rem;
        font-size: 0.76rem;
        color: #93ab88;
        flex-wrap: wrap;
      }
      @media (max-width: 1024px) {
        .search input {
          width: 90px;
        }
        .main-nav {
          margin-left: 0.4rem;
        }
      }
      @media (max-width: 860px) {
        .menu-toggle {
          display: inline-flex;
        }
        .main-nav {
          display: none;
          position: absolute;
          top: 100%;
          left: 0;
          right: 0;
          background: var(--cream);
          border-bottom: 1px solid var(--line);
          flex-direction: column;
          padding: 0.7rem 1rem 1rem;
          gap: 0.1rem;
        }
        .main-nav.open {
          display: flex;
        }
        .search {
          display: none;
        }
        .footer-grid {
          grid-template-columns: 1fr 1fr;
        }
      }
      @media (max-width: 560px) {
        .footer-grid {
          grid-template-columns: 1fr;
          gap: 1.4rem;
        }
        .brand-text span {
          display: none;
        }
      }
    `,
  ],
})
export class StoreLayoutComponent implements OnInit {
  protected readonly auth = inject(AuthService);
  protected readonly cart = inject(CartService);
  private api = inject(ApiService);
  private router = inject(Router);

  protected readonly menuOpen = signal(false);
  protected readonly store = signal<Record<string, string>>({});
  protected readonly year = new Date().getFullYear();

  ngOnInit(): void {
    this.cart.load();
    this.api.storeInfo().subscribe({
      next: (response) => this.store.set(response.values),
      error: () => undefined,
    });
  }

  protected whatsapp(): string {
    return this.store()['WhatsAppNumber'] || '919876543210';
  }

  protected search(event: Event): void {
    event.preventDefault();
    const input = (event.target as HTMLFormElement).querySelector('input');
    const term = input?.value?.trim();
    void this.router.navigate(['/products'], { queryParams: term ? { search: term } : {} });
  }
}
