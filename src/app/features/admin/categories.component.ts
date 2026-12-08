import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { Category } from '../../core/models';
import { ToastService } from '../../core/toast.service';

@Component({
  selector: 'app-admin-categories',
  imports: [FormsModule],
  templateUrl: './categories.component.html',
})
export class AdminCategoriesComponent implements OnInit {
  private api = inject(ApiService);
  private toast = inject(ToastService);

  protected readonly categories = signal<Category[]>([]);
  protected readonly loading = signal(true);
  protected readonly showForm = signal(false);
  protected readonly saving = signal(false);
  protected readonly editingId = signal<number | null>(null);

  protected model = {
    name: '',
    slug: '',
    description: '',
    imageUrl: '',
    displayOrder: 0,
    isActive: true,
  };

  ngOnInit(): void {
    this.load();
  }

  private load(): void {
    this.api.adminCategories().subscribe({
      next: (categories) => {
        this.categories.set(categories);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  protected startCreate(): void {
    this.editingId.set(null);
    this.model = { name: '', slug: '', description: '', imageUrl: '', displayOrder: this.categories().length + 1, isActive: true };
    this.showForm.set(true);
  }

  protected edit(category: Category): void {
    this.editingId.set(category.id);
    this.model = {
      name: category.name,
      slug: category.slug,
      description: category.description ?? '',
      imageUrl: category.imageUrl ?? '',
      displayOrder: category.displayOrder,
      isActive: category.isActive,
    };
    this.showForm.set(true);
  }

  protected close(): void {
    this.showForm.set(false);
  }

  protected save(event: Event): void {
    event.preventDefault();
    if (!this.model.name.trim()) {
      this.toast.error('Category name is required.');
      return;
    }

    this.saving.set(true);
    const payload = { ...this.model };
    const id = this.editingId();
    const request = id ? this.api.updateCategory(id, payload) : this.api.createCategory(payload);

    request.subscribe({
      next: () => {
        this.saving.set(false);
        this.showForm.set(false);
        this.toast.success(id ? 'Category updated' : 'Category created');
        this.load();
      },
      error: (error: unknown) => {
        this.saving.set(false);
        this.toast.handle(error);
      },
    });
  }

  protected remove(category: Category): void {
    if (!confirm('Delete ' + category.name + '? Categories used by products cannot be deleted.')) return;

    this.api.deleteCategory(category.id).subscribe({
      next: () => {
        this.toast.info('Category deleted');
        this.load();
      },
      error: (error: unknown) => this.toast.handle(error),
    });
  }
}
