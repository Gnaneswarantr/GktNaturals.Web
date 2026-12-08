import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
  Address,
  AddressPayload,
  AdminDashboard,
  AdminOrderDetail,
  AdminOrderRow,
  AdminProduct,
  AdminProductRow,
  AdminReview,
  AdminUser,
  AuditLog,
  AuthResponse,
  Banner,
  Cart,
  Category,
  Combo,
  Coupon,
  CouponPayload,
  CustomerDetail,
  CustomerRow,
  Dashboard,
  DeliveryZone,
  DispatchItem,
  Enquiry,
  InventoryResponse,
  OrderDetail,
  OrderSummary,
  PageContent,
  Paged,
  PaymentInitiation,
  Permission,
  ProductCard,
  ProductDetail,
  ProductPayload,
  Report,
  Review,
  Role,
  Serviceability,
  StaticPage,
  StockMovement,
  StockRow,
  WishlistItem,
} from './models';

export interface ProductQuery {
  category?: string;
  search?: string;
  size?: string;
  minPrice?: number | null;
  maxPrice?: number | null;
  inStock?: boolean | null;
  sort?: string;
  page?: number;
  pageSize?: number;
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  private http = inject(HttpClient);
  private base = '/api';

  private get<T>(path: string, params?: Record<string, unknown>): Observable<T> {
    return this.http.get<T>(this.base + path, { params: this.toParams(params) });
  }

  private toParams(params?: Record<string, unknown>): HttpParams {
    let httpParams = new HttpParams();
    if (!params) return httpParams;
    for (const [key, value] of Object.entries(params)) {
      if (value === undefined || value === null || value === '') continue;
      httpParams = httpParams.set(key, String(value));
    }
    return httpParams;
  }

  // ---------- Auth ----------
  login(payload: { mobileOrEmail: string; password: string; cartKey?: string | null }) {
    return this.http.post<AuthResponse>(this.base + '/auth/login', payload);
  }

  register(payload: { fullName: string; mobile: string; email?: string | null; password: string; cartKey?: string | null }) {
    return this.http.post<AuthResponse>(this.base + '/auth/register', payload);
  }

  me() {
    return this.get<AuthResponse['user']>('/auth/me');
  }

  updateProfile(payload: { fullName: string; email?: string | null }) {
    return this.http.put<AuthResponse['user']>(this.base + '/auth/profile', payload);
  }

  changePassword(payload: { currentPassword: string; newPassword: string }) {
    return this.http.post<void>(this.base + '/auth/change-password', payload);
  }

  logout() {
    return this.http.post<void>(this.base + '/auth/logout', {});
  }

  // ---------- Catalogue ----------
  categories() {
    return this.get<Category[]>('/catalog/categories');
  }

  products(query: ProductQuery) {
    return this.get<Paged<ProductCard>>('/catalog/products', { ...query });
  }

  product(slug: string) {
    return this.get<ProductDetail>(`/catalog/products/${slug}`);
  }

  productReviews(productId: number) {
    return this.get<Review[]>(`/catalog/products/${productId}/reviews`);
  }

  submitReview(productId: number, payload: { rating: number; comment: string }) {
    return this.http.post<{ message: string }>(`${this.base}/catalog/products/${productId}/reviews`, payload);
  }

  combos() {
    return this.get<Combo[]>('/catalog/combos');
  }

  banners() {
    return this.get<Banner[]>('/catalog/banners');
  }

  staticPage(slug: string) {
    return this.get<StaticPage>(`/catalog/pages/${slug}`);
  }

  storeInfo() {
    return this.get<{ values: Record<string, string> }>('/catalog/store');
  }

  serviceability(pincode: string) {
    return this.get<Serviceability>(`/catalog/serviceability/${pincode}`);
  }

  contact(payload: { name: string; phone: string; email?: string | null; message: string }) {
    return this.http.post<{ message: string }>(this.base + '/catalog/contact', payload);
  }

  // ---------- Cart ----------
  cart(pincode?: string | null) {
    return this.get<Cart>('/cart', { pincode });
  }

  addCartItem(payload: { variantId?: number | null; comboId?: number | null; quantity: number }, pincode?: string | null) {
    return this.http.post<Cart>(this.base + '/cart/items', payload, { params: this.toParams({ pincode }) });
  }

  updateCartItem(itemId: number, quantity: number, pincode?: string | null) {
    return this.http.put<Cart>(`${this.base}/cart/items/${itemId}`, { quantity }, { params: this.toParams({ pincode }) });
  }

  removeCartItem(itemId: number, pincode?: string | null) {
    return this.http.delete<Cart>(`${this.base}/cart/items/${itemId}`, { params: this.toParams({ pincode }) });
  }

  applyCoupon(code: string | null, pincode?: string | null) {
    return this.http.post<Cart>(this.base + '/cart/coupon', { code }, { params: this.toParams({ pincode }) });
  }

  // ---------- Orders ----------
  createOrder(payload: {
    addressId?: number | null;
    newAddress?: AddressPayload | null;
    paymentMethod: string;
    couponCode?: string | null;
    notes?: string | null;
    idempotencyKey: string;
  }) {
    return this.http.post<OrderDetail>(this.base + '/orders', payload);
  }

  orders(params: { page?: number; pageSize?: number; status?: string }) {
    return this.get<Paged<OrderSummary>>('/orders', { ...params });
  }

  order(id: number) {
    return this.get<OrderDetail>(`/orders/${id}`);
  }

  cancelOrder(id: number, reason: string) {
    return this.http.post<OrderDetail>(`${this.base}/orders/${id}/cancel`, { reason });
  }

  invoiceBlob(id: number) {
    return this.http.get(`${this.base}/orders/${id}/invoice`, { responseType: 'blob' });
  }

  adminInvoiceBlob(id: number) {
    return this.http.get(`${this.base}/admin/orders/${id}/invoice`, { responseType: 'blob' });
  }

  initiateUpi(orderId: number) {
    return this.http.post<PaymentInitiation>(`${this.base}/payments/orders/${orderId}/upi`, {});
  }

  simulateUpi(gatewayOrderId: string, outcome = 'success') {
    return this.http.post<{ status: string; orderId?: number }>(
      `${this.base}/payments/upi/simulate`,
      {},
      { params: this.toParams({ gatewayOrderId, outcome }) },
    );
  }

  // ---------- Account ----------
  dashboard() {
    return this.get<Dashboard>('/account/dashboard');
  }

  addresses() {
    return this.get<Address[]>('/account/addresses');
  }

  createAddress(payload: AddressPayload) {
    return this.http.post<Address>(this.base + '/account/addresses', payload);
  }

  updateAddress(id: number, payload: AddressPayload) {
    return this.http.put<Address>(`${this.base}/account/addresses/${id}`, payload);
  }

  deleteAddress(id: number) {
    return this.http.delete<void>(`${this.base}/account/addresses/${id}`);
  }

  wishlist() {
    return this.get<WishlistItem[]>('/account/wishlist');
  }

  addWishlist(productId: number) {
    return this.http.post<void>(`${this.base}/account/wishlist/${productId}`, {});
  }

  removeWishlist(productId: number) {
    return this.http.delete<void>(`${this.base}/account/wishlist/${productId}`);
  }

  // ---------- Admin: dashboard ----------
  adminDashboard(from?: string, to?: string) {
    return this.get<AdminDashboard>('/admin/dashboard', { from, to });
  }

  // ---------- Admin: catalogue ----------
  adminCategories() {
    return this.get<Category[]>('/admin/categories');
  }

  createCategory(payload: Record<string, unknown>) {
    return this.http.post<Category>(this.base + '/admin/categories', payload);
  }

  updateCategory(id: number, payload: Record<string, unknown>) {
    return this.http.put<Category>(`${this.base}/admin/categories/${id}`, payload);
  }

  deleteCategory(id: number) {
    return this.http.delete<void>(`${this.base}/admin/categories/${id}`);
  }

  adminProducts(params: { search?: string; categoryId?: number | null; active?: boolean | null; page?: number; pageSize?: number }) {
    return this.get<Paged<AdminProductRow>>('/admin/products', { ...params });
  }

  adminProduct(id: number) {
    return this.get<AdminProduct>(`/admin/products/${id}`);
  }

  createProduct(payload: ProductPayload) {
    return this.http.post<AdminProduct>(this.base + '/admin/products', payload);
  }

  updateProduct(id: number, payload: ProductPayload) {
    return this.http.put<AdminProduct>(`${this.base}/admin/products/${id}`, payload);
  }

  deactivateProduct(id: number) {
    return this.http.delete<void>(`${this.base}/admin/products/${id}`);
  }

  // ---------- Admin: inventory ----------
  inventory(params: { search?: string; lowStock?: boolean | null; page?: number; pageSize?: number }) {
    return this.get<InventoryResponse>('/admin/inventory', { ...params });
  }

  adjustStock(payload: { variantId: number; movementType: string; quantity: number; reason?: string | null; reference?: string | null }) {
    return this.http.post<StockRow>(this.base + '/admin/inventory/adjust', payload);
  }

  stockHistory(variantId?: number | null) {
    return this.get<StockMovement[]>('/admin/inventory/history', { variantId });
  }

  // ---------- Admin: orders ----------
  adminOrders(params: { search?: string; status?: string; paymentStatus?: string; from?: string; to?: string; page?: number; pageSize?: number }) {
    return this.get<{ items: AdminOrderRow[]; total: number; page: number; pageSize: number }>('/admin/orders', { ...params });
  }

  adminOrder(id: number) {
    return this.get<AdminOrderDetail>(`/admin/orders/${id}`);
  }

  changeOrderStatus(id: number, payload: { status: string; note?: string | null; trackingReference?: string | null; assigneeName?: string | null; assigneePhone?: string | null }) {
    return this.http.post<OrderDetail>(`${this.base}/admin/orders/${id}/status`, payload);
  }

  adminCancelOrder(id: number, reason: string) {
    return this.http.post<OrderDetail>(`${this.base}/admin/orders/${id}/cancel`, { reason });
  }

  // ---------- Admin: customers ----------
  customers(params: { search?: string; page?: number; pageSize?: number }) {
    return this.get<{ items: CustomerRow[]; total: number; page: number; pageSize: number }>('/admin/customers', { ...params });
  }

  customer(id: number) {
    return this.get<CustomerDetail>(`/admin/customers/${id}`);
  }

  updateCustomerStatus(id: number, payload: { isActive: boolean; internalNotes?: string | null }) {
    return this.http.put<void>(`${this.base}/admin/customers/${id}/status`, payload);
  }

  // ---------- Admin: offers ----------
  coupons() {
    return this.get<Coupon[]>('/admin/coupons');
  }

  createCoupon(payload: CouponPayload) {
    return this.http.post<Coupon>(this.base + '/admin/coupons', payload);
  }

  updateCoupon(id: number, payload: CouponPayload) {
    return this.http.put<Coupon>(`${this.base}/admin/coupons/${id}`, payload);
  }

  deactivateCoupon(id: number) {
    return this.http.delete<void>(`${this.base}/admin/coupons/${id}`);
  }

  adminCombos() {
    return this.get<Combo[]>('/admin/combos');
  }

  createCombo(payload: Record<string, unknown>) {
    return this.http.post<{ id: number }>(this.base + '/admin/combos', payload);
  }

  updateCombo(id: number, payload: Record<string, unknown>) {
    return this.http.put<void>(`${this.base}/admin/combos/${id}`, payload);
  }

  deactivateCombo(id: number) {
    return this.http.delete<void>(`${this.base}/admin/combos/${id}`);
  }

  // ---------- Admin: content ----------
  adminBanners() {
    return this.get<Banner[]>('/admin/banners');
  }

  createBanner(payload: Record<string, unknown>) {
    return this.http.post<{ id: number }>(this.base + '/admin/banners', payload);
  }

  updateBanner(id: number, payload: Record<string, unknown>) {
    return this.http.put<void>(`${this.base}/admin/banners/${id}`, payload);
  }

  deleteBanner(id: number) {
    return this.http.delete<void>(`${this.base}/admin/banners/${id}`);
  }

  adminPages() {
    return this.get<PageContent[]>('/admin/pages');
  }

  adminPage(id: number) {
    return this.get<PageContent>(`/admin/pages/${id}`);
  }

  createPage(payload: { slug?: string; title: string; bodyHtml: string; isPublished: boolean }) {
    return this.http.post<{ id: number }>(this.base + '/admin/pages', payload);
  }

  updatePage(id: number, payload: { slug?: string; title: string; bodyHtml: string; isPublished: boolean }) {
    return this.http.put<void>(`${this.base}/admin/pages/${id}`, payload);
  }

  deletePage(id: number) {
    return this.http.delete<void>(`${this.base}/admin/pages/${id}`);
  }

  adminReviews(status?: string) {
    return this.get<AdminReview[]>('/admin/reviews', { status });
  }

  moderateReview(id: number, status: string) {
    return this.http.post<void>(`${this.base}/admin/reviews/${id}/moderate`, { status });
  }

  enquiries(status?: string) {
    return this.get<Enquiry[]>('/admin/enquiries', { status });
  }

  updateEnquiry(id: number, status: string) {
    return this.http.put<void>(`${this.base}/admin/enquiries/${id}`, { status });
  }

  // ---------- Admin: delivery ----------
  zones() {
    return this.get<DeliveryZone[]>('/admin/delivery/zones');
  }

  createZone(payload: Record<string, unknown>) {
    return this.http.post<{ id: number }>(this.base + '/admin/delivery/zones', payload);
  }

  updateZone(id: number, payload: Record<string, unknown>) {
    return this.http.put<void>(`${this.base}/admin/delivery/zones/${id}`, payload);
  }

  deleteZone(id: number) {
    return this.http.delete<void>(`${this.base}/admin/delivery/zones/${id}`);
  }

  dispatch() {
    return this.get<DispatchItem[]>('/admin/delivery/dispatch');
  }

  assignDelivery(payload: { orderId: number; assigneeName?: string | null; assigneePhone?: string | null; trackingReference?: string | null; deliveryStatus: string }) {
    return this.http.post<void>(this.base + '/admin/delivery/dispatch/assign', payload);
  }

  // ---------- Admin: reports ----------
  reports(from?: string, to?: string) {
    return this.get<Report>('/admin/reports', { from, to });
  }

  reportExport(from?: string, to?: string) {
    return this.http.get(`${this.base}/admin/reports/export`, {
      params: this.toParams({ from, to }),
      responseType: 'blob',
    });
  }

  // ---------- Admin: users and settings ----------
  adminUsers() {
    return this.get<AdminUser[]>('/admin/users');
  }

  createUser(payload: Record<string, unknown>) {
    return this.http.post<{ id: number }>(this.base + '/admin/users', payload);
  }

  updateUser(id: number, payload: Record<string, unknown>) {
    return this.http.put<void>(`${this.base}/admin/users/${id}`, payload);
  }

  deactivateUser(id: number) {
    return this.http.delete<void>(`${this.base}/admin/users/${id}`);
  }

  roles() {
    return this.get<Role[]>('/admin/roles');
  }

  createRole(payload: { name: string; description?: string | null; permissions: string[] }) {
    return this.http.post<{ id: number }>(this.base + '/admin/roles', payload);
  }

  updateRole(id: number, payload: { name: string; description?: string | null; permissions: string[] }) {
    return this.http.put<void>(`${this.base}/admin/roles/${id}`, payload);
  }

  permissions() {
    return this.get<Permission[]>('/admin/permissions');
  }

  settings() {
    return this.get<{ values: Record<string, string> }>('/admin/settings');
  }

  saveSettings(values: Record<string, string>) {
    return this.http.put<{ values: Record<string, string> }>(this.base + '/admin/settings', { values });
  }

  auditLogs(params: { page?: number; pageSize?: number }) {
    return this.get<{ items: AuditLog[]; total: number; page: number; pageSize: number }>('/admin/audit-logs', { ...params });
  }
}
