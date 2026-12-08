import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiService } from '../../core/api.service';
import { AdminProduct, Category, ProductPayload, VariantPayload } from '../../core/models';
import { ToastService } from '../../core/toast.service';

@Component({
  selector: 'app-admin-product-form',
  imports: [FormsModule, RouterLink],
  templateUrl: './product-form.component.html',
})
export class AdminProductFormComponent implements OnInit {
  private api = inject(ApiService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private toast = inject(ToastService);

  protected readonly productId = signal<number | null>(null);
  protected readonly categories = signal<Category[]>([]);
  protected readonly variants = signal<VariantPayload[]>([]);
  protected readonly images = signal<{ url: string; altText: string; isPrimary: boolean }[]>([]);
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly slug = signal('');

  protected model = {
    name: '',
    slug: '',
    categoryId: 0,
    shortDescription: '',
    description: '',
    ingredients: '',
    usageStorage: '',
    isActive: true,
    isFeatured: false,
  };

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.productId.set(Number.isNaN(id) || id === 0 ? null : id);

    this.api.adminCategories().subscribe({
      next: (categories) => this.categories.set(categories),
      error: () => undefined,
    });

    if (this.productId()) {
      this.api.adminProduct(this.productId()!).subscribe({
        next: (product) => this.apply(product),
        error: (error: unknown) => {
          this.toast.handle(error);
          this.loading.set(false);
        },
      });
    } else {
      this.addVariant();
      this.loading.set(false);
    }
  }

  private apply(product: AdminProduct): void {
    this.model = {
      name: product.name,
      slug: product.slug,
      categoryId: product.categoryId,
      shortDescription: product.shortDescription,
      description: product.description,
      ingredients: product.ingredients ?? '',
      usageStorage: product.usageStorage ?? '',
      isActive: product.isActive,
      isFeatured: product.isFeatured,
    };
    this.slug.set(product.slug);
    this.variants.set(
      product.variants.map((variant) => ({
        id: variant.id,
        sku: variant.sku,
        size: variant.size,
        volume: variant.volume,
        unit: variant.unit,
        mrp: variant.mrp,
        salePrice: variant.salePrice,
        stockQuantity: variant.stockQuantity,
        reorderLevel: variant.reorderLevel,
        isActive: variant.isActive,
      })),
    );
    this.images.set(product.images.map((image) => ({ url: image.url, altText: image.altText ?? '', isPrimary: image.isPrimary })));
    this.loading.set(false);
  }

  protected addVariant(): void {
    this.variants.update((list) => [
      ...list,
      { sku: '', size: '', volume: 500, unit: 'ml', mrp: 0, salePrice: 0, stockQuantity: 0, reorderLevel: 10, isActive: true },
    ]);
  }

  protected removeVariant(index: number): void {
    this.variants.update((list) => list.filter((_, i) => i !== index));
  }

  protected addImage(): void {
    this.images.update((list) => [...list, { url: '', altText: '', isPrimary: list.length === 0 }]);
  }

  protected removeImage(index: number): void {
    this.images.update((list) => list.filter((_, i) => i !== index));
  }

  protected setPrimary(index: number): void {
    this.images.update((list) => list.map((image, i) => ({ ...image, isPrimary: i === index })));
  }

  protected save(event: Event): void {
    event.preventDefault();

    if (!this.model.name.trim() || !this.model.categoryId) {
      this.toast.error('Enter a name and choose a category.');
      return;
    }

    if (this.variants().length === 0) {
      this.toast.error('Add at least one pack size.');
      return;
    }

    if (this.variants().some((variant) => !variant.sku.trim() || !variant.size.trim())) {
      this.toast.error('Every pack size needs a size label and SKU.');
      return;
    }

    const payload: ProductPayload = {
      name: this.model.name.trim(),
      slug: this.model.slug.trim() || null,
      categoryId: this.model.categoryId,
      shortDescription: this.model.shortDescription,
      description: this.model.description,
      ingredients: this.model.ingredients || null,
      usageStorage: this.model.usageStorage || null,
      isActive: this.model.isActive,
      isFeatured: this.model.isFeatured,
      variants: this.variants(),
      images: this.images()
        .filter((image) => image.url.trim())
        .map((image, index) => ({
          url: image.url.trim(),
          altText: image.altText || null,
          displayOrder: index,
          isPrimary: image.isPrimary || index === 0,
        })),
    };

    this.saving.set(true);
    const id = this.productId();
    const request = id ? this.api.updateProduct(id, payload) : this.api.createProduct(payload);

    request.subscribe({
      next: (product) => {
        this.saving.set(false);
        this.toast.success(id ? 'Product updated' : 'Product created');
        void this.router.navigate(['/admin/products', product.id, 'edit']);
      },
      error: (error: unknown) => {
        this.saving.set(false);
        this.toast.handle(error);
      },
    });
  }
}
