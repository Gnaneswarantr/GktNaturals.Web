import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { combineLatest } from 'rxjs';
import { ApiService } from '../../core/api.service';
import { Category, ProductCard } from '../../core/models';
import { ProductCardComponent } from '../../shared/product-card.component';

@Component({
  selector: 'app-product-list',
  imports: [RouterLink, ProductCardComponent],
  templateUrl: './product-list.component.html',
  styles: [
    `
      .listing-layout {
        display: grid;
        grid-template-columns: 250px 1fr;
        gap: 1.6rem;
        align-items: start;
      }
      .filters {
        position: sticky;
        top: 90px;
      }
      .mobile-filter {
        display: none;
      }
      @media (max-width: 900px) {
        .listing-layout {
          grid-template-columns: 1fr;
        }
        .filters {
          display: none;
          position: static;
        }
        .filters.drawer-open {
          display: grid;
        }
        .mobile-filter {
          display: inline-flex;
        }
      }
    `,
  ],
})
export class ProductListComponent implements OnInit {
  private api = inject(ApiService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  protected readonly sizes = ['500ml', '1L'];
  protected readonly categories = signal<Category[]>([]);
  protected readonly products = signal<ProductCard[]>([]);
  protected readonly total = signal(0);
  protected readonly page = signal(1);
  protected readonly pageSize = 9;
  protected readonly loading = signal(true);
  protected readonly drawerOpen = signal(false);

  protected readonly slug = signal<string | null>(null);
  protected readonly categoryName = signal<string | null>(null);
  protected readonly search = signal<string | null>(null);
  protected readonly size = signal<string | null>(null);
  protected readonly minPrice = signal<number | null>(null);
  protected readonly maxPrice = signal<number | null>(null);
  protected readonly inStock = signal(false);
  protected readonly sort = signal('featured');

  ngOnInit(): void {
    this.api.categories().subscribe({
      next: (categories) => this.categories.set(categories),
      error: () => undefined,
    });

    combineLatest([this.route.paramMap, this.route.queryParamMap]).subscribe(([params, query]) => {
      this.slug.set(params.get('slug'));
      this.search.set(query.get('search'));
      this.size.set(query.get('size'));
      this.sort.set(query.get('sort') || 'featured');
      this.inStock.set(query.get('inStock') === 'true');
      this.page.set(Number(query.get('page') || 1));
      this.minPrice.set(query.get('minPrice') === null ? null : Number(query.get('minPrice')));
      this.maxPrice.set(query.get('maxPrice') === null ? null : Number(query.get('maxPrice')));

      const category = this.categories().find((c) => c.slug === params.get('slug'));
      this.categoryName.set(category?.name ?? null);
      this.load();
    });
  }

  private load(): void {
    this.loading.set(true);
    this.api
      .products({
        category: this.slug() ?? undefined,
        search: this.search() ?? undefined,
        size: this.size() ?? undefined,
        minPrice: this.minPrice(),
        maxPrice: this.maxPrice(),
        inStock: this.inStock() || null,
        sort: this.sort(),
        page: this.page(),
        pageSize: this.pageSize,
      })
      .subscribe({
        next: (response) => {
          this.products.set(response.items);
          this.total.set(response.total);
          this.loading.set(false);
        },
        error: () => this.loading.set(false),
      });
  }

  protected pages(): number[] {
    const count = Math.ceil(this.total() / this.pageSize);
    return Array.from({ length: count }, (_, index) => index + 1);
  }

  protected goToPage(page: number): void {
    if (page < 1 || page > this.pages().length) return;
    void this.router.navigate([], { relativeTo: this.route, queryParams: { page }, queryParamsHandling: 'merge' });
  }

  protected setCategory(slug: string | null): void {
    if (slug) {
      void this.router.navigate(['/category', slug], { queryParams: this.currentQuery() });
    } else {
      void this.router.navigate(['/products'], { queryParams: this.currentQuery() });
    }
  }

  protected setSize(size: string | null): void {
    this.patch({ size, page: null });
  }

  protected setPrice(min: number | null, max: number | null): void {
    this.patch({ minPrice: min, maxPrice: max, page: null });
  }

  protected setInStock(value: boolean): void {
    this.patch({ inStock: value ? 'true' : null, page: null });
  }

  protected setSort(value: string): void {
    this.patch({ sort: value, page: null });
  }

  protected clearFilters(): void {
    this.router.navigate([this.slug() ? ['/category', this.slug()] : ['/products']], {
      queryParams: this.search() ? { search: this.search() } : {},
    });
  }

  private patch(values: Record<string, unknown>): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: values,
      queryParamsHandling: 'merge',
    });
  }

  private currentQuery(): Record<string, unknown> {
    return {
      size: this.size(),
      minPrice: this.minPrice(),
      maxPrice: this.maxPrice(),
      inStock: this.inStock() ? 'true' : null,
      sort: this.sort() === 'featured' ? null : this.sort(),
      search: this.search(),
    };
  }
}
