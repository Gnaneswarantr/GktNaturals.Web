import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { StaticPage } from '../../core/models';

@Component({
  selector: 'app-static-page',
  imports: [RouterLink],
  templateUrl: './static-page.component.html',
  styles: [
    `
      .page-body {
        margin-top: 1rem;
        color: var(--ink);
        font-size: 0.96rem;
      }
    `,
  ],
})
export class StaticPageComponent implements OnInit {
  private api = inject(ApiService);
  private route = inject(ActivatedRoute);

  protected readonly page = signal<StaticPage | null>(null);
  protected readonly loading = signal(true);

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      const slug = params.get('slug');
      if (!slug) return;
      this.loading.set(true);
      this.api.staticPage(slug).subscribe({
        next: (page) => {
          this.page.set(page);
          this.loading.set(false);
        },
        error: () => {
          this.page.set(null);
          this.loading.set(false);
        },
      });
    });
  }
}
