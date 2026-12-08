import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { AdminReview, Banner, Enquiry, PageContent } from '../../core/models';
import { ToastService } from '../../core/toast.service';

@Component({
  selector: 'app-admin-content',
  imports: [DatePipe, FormsModule],
  templateUrl: './content.component.html',
})
export class AdminContentComponent implements OnInit {
  private api = inject(ApiService);
  private toast = inject(ToastService);
  protected readonly auth = inject(AuthService);

  protected readonly tabs = ['Banners', 'Pages', 'Reviews', 'Enquiries'];
  protected readonly tab = signal('Banners');
  protected readonly banners = signal<Banner[]>([]);
  protected readonly pages = signal<PageContent[]>([]);
  protected readonly reviews = signal<AdminReview[]>([]);
  protected readonly enquiries = signal<Enquiry[]>([]);
  protected readonly saving = signal(false);
  protected readonly showBannerForm = signal(false);
  protected readonly bannerId = signal<number | null>(null);
  protected readonly pageId = signal<number | null>(null);
  protected readonly reviewFilter = signal('');
  protected readonly reviewFilters = [
    { label: 'Pending', value: 'Pending' },
    { label: 'Approved', value: 'Approved' },
    { label: 'All', value: '' },
  ];

  protected bannerModel = {
    title: '',
    subtitle: '',
    desktopImageUrl: '',
    mobileImageUrl: '',
    ctaLabel: 'Shop now',
    ctaUrl: '/products',
    displayOrder: 1,
    isActive: true,
  };

  protected pageModel = { title: '', slug: '', bodyHtml: '', isPublished: true };

  ngOnInit(): void {
    this.loadBanners();
    this.loadPages();
    this.loadReviews('Pending');
    this.loadEnquiries();
  }

  private loadBanners(): void {
    this.api.adminBanners().subscribe({ next: (banners) => this.banners.set(banners), error: () => undefined });
  }

  private loadPages(): void {
    this.api.adminPages().subscribe({ next: (pages) => this.pages.set(pages), error: () => undefined });
  }

  protected loadReviews(status = this.reviewFilter()): void {
    this.reviewFilter.set(status);
    this.api.adminReviews(status || undefined).subscribe({ next: (reviews) => this.reviews.set(reviews), error: () => undefined });
  }

  protected loadEnquiries(): void {
    this.api.enquiries().subscribe({ next: (enquiries) => this.enquiries.set(enquiries), error: () => undefined });
  }

  protected startBanner(): void {
    this.bannerId.set(null);
    this.bannerModel = {
      title: '',
      subtitle: '',
      desktopImageUrl: '',
      mobileImageUrl: '',
      ctaLabel: 'Shop now',
      ctaUrl: '/products',
      displayOrder: this.banners().length + 1,
      isActive: true,
    };
    this.showBannerForm.set(true);
  }

  protected editBanner(banner: Banner): void {
    this.bannerId.set(banner.id);
    this.bannerModel = {
      title: banner.title,
      subtitle: banner.subtitle ?? '',
      desktopImageUrl: banner.desktopImageUrl ?? '',
      mobileImageUrl: banner.mobileImageUrl ?? '',
      ctaLabel: banner.ctaLabel ?? '',
      ctaUrl: banner.ctaUrl ?? '',
      displayOrder: banner.displayOrder ?? 1,
      isActive: banner.isActive !== false,
    };
    this.showBannerForm.set(true);
  }

  protected saveBanner(event: Event): void {
    event.preventDefault();
    if (!this.bannerModel.title.trim()) {
      this.toast.error('Banner title is required.');
      return;
    }

    this.saving.set(true);
    const id = this.bannerId();
    const request = (id ? this.api.updateBanner(id, this.bannerModel) : this.api.createBanner(this.bannerModel)) as any;

    request.subscribe({
      next: () => {
        this.saving.set(false);
        this.showBannerForm.set(false);
        this.toast.success(id ? 'Banner updated' : 'Banner created');
        this.loadBanners();
      },
      error: (error: unknown) => {
        this.saving.set(false);
        this.toast.handle(error);
      },
    });
  }

  protected deleteBanner(banner: Banner): void {
    if (!confirm('Delete this banner?')) return;
    this.api.deleteBanner(banner.id).subscribe({
      next: () => {
        this.toast.info('Banner deleted');
        this.loadBanners();
      },
      error: (error: unknown) => this.toast.handle(error),
    });
  }

  protected openPage(page: PageContent): void {
    this.pageId.set(page.id);
    this.api.adminPage(page.id).subscribe({
      next: (full) => {
        this.pageModel = {
          title: full.title,
          slug: full.slug,
          bodyHtml: full.bodyHtml ?? '',
          isPublished: full.isPublished,
        };
      },
      error: (error: unknown) => this.toast.handle(error),
    });
  }

  protected newPage(): void {
    this.pageId.set(null);
    this.pageModel = { title: '', slug: '', bodyHtml: '', isPublished: true };
  }

  protected savePage(): void {
    if (!this.pageModel.title.trim()) {
      this.toast.error('Page title is required.');
      return;
    }

    this.saving.set(true);
    const id = this.pageId();
    const request = (id ? this.api.updatePage(id, this.pageModel) : this.api.createPage(this.pageModel)) as any;

    request.subscribe({
      next: (response: { id?: number }) => {
        this.saving.set(false);
        this.toast.success(id ? 'Page updated' : 'Page created');
        if (!id && response.id) this.pageId.set(response.id);
        this.loadPages();
      },
      error: (error: unknown) => {
        this.saving.set(false);
        this.toast.handle(error);
      },
    });
  }

  protected deletePage(page: PageContent): void {
    if (!confirm('Delete page ' + page.title + '?')) return;
    this.api.deletePage(page.id).subscribe({
      next: () => {
        this.toast.info('Page deleted');
        this.loadPages();
        if (this.pageId() === page.id) this.newPage();
      },
      error: (error: unknown) => this.toast.handle(error),
    });
  }

  protected moderate(review: AdminReview, status: string): void {
    this.api.moderateReview(review.id, status).subscribe({
      next: () => {
        this.toast.success('Review ' + status.toLowerCase());
        this.loadReviews();
      },
      error: (error: unknown) => this.toast.handle(error),
    });
  }

  protected setEnquiryStatus(enquiry: Enquiry, status: string): void {
    this.api.updateEnquiry(enquiry.id, status).subscribe({
      next: () => {
        enquiry.status = status;
        this.toast.success('Enquiry updated');
      },
      error: (error: unknown) => this.toast.handle(error),
    });
  }
}
