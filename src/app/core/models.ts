export interface UserProfile {
  id: number;
  fullName: string;
  mobile: string;
  email?: string | null;
  role: string;
  permissions: string[];
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  expiresAt: string;
  user: UserProfile;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  imageUrl?: string | null;
  displayOrder: number;
  isActive: boolean;
  productCount: number;
}

export interface ProductVariant {
  id: number;
  sku: string;
  size: string;
  volume: number;
  unit: string;
  mrp: number;
  salePrice: number;
  stockQuantity: number;
  reservedQuantity: number;
  availableStock: number;
  reorderLevel: number;
  isActive: boolean;
}

export interface ProductImage {
  id: number;
  url: string;
  altText?: string | null;
  displayOrder: number;
  isPrimary: boolean;
}

export interface ProductCard {
  id: number;
  name: string;
  slug: string;
  categoryName: string;
  categorySlug: string;
  imageUrl?: string | null;
  price: number;
  mrp: number;
  availableStock: number;
  defaultSize: string;
  defaultVariantId: number;
  sizes: string[];
  rating?: number | null;
  reviewCount: number;
  isFeatured: boolean;
}

export interface Review {
  id?: number;
  customerName?: string;
  rating: number;
  comment: string;
  createdAt?: string;
  status?: string;
}

export interface ProductDetail {
  id: number;
  name: string;
  slug: string;
  categoryName: string;
  categorySlug: string;
  shortDescription: string;
  description: string;
  ingredients?: string | null;
  usageStorage?: string | null;
  images: ProductImage[];
  variants: ProductVariant[];
  rating?: number | null;
  reviewCount: number;
  isActive: boolean;
  isFeatured: boolean;
  reviews: Review[];
  isWishlisted: boolean;
}

export interface Banner {
  id: number;
  title: string;
  subtitle?: string | null;
  desktopImageUrl?: string | null;
  mobileImageUrl?: string | null;
  ctaLabel?: string | null;
  ctaUrl?: string | null;
  displayOrder?: number;
  isActive?: boolean;
  startsAt?: string | null;
  endsAt?: string | null;
}

export interface ComboLine {
  variantId: number;
  productName: string;
  size: string;
  quantity: number;
}

export interface Combo {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  imageUrl?: string | null;
  comboPrice: number;
  regularPrice: number;
  savings: number;
  isAvailable: boolean;
  items: ComboLine[];
}

export interface CartLine {
  id: number;
  type: 'variant' | 'combo';
  variantId?: number | null;
  comboId?: number | null;
  name: string;
  size: string;
  imageUrl?: string | null;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  availableStock: number;
  note?: string | null;
}

export interface Cart {
  cartKey: string;
  items: CartLine[];
  subTotal: number;
  discountTotal: number;
  deliveryFee: number;
  taxTotal: number;
  grandTotal: number;
  couponCode?: string | null;
  couponMessage?: string | null;
  itemCount: number;
  freeDeliveryThreshold: number;
  amountForFreeDelivery?: number | null;
}

export interface Address {
  id: number;
  recipientName: string;
  phone: string;
  line1: string;
  line2?: string | null;
  landmark?: string | null;
  city: string;
  state: string;
  pincode: string;
  isDefault: boolean;
}

export interface AddressPayload {
  recipientName: string;
  phone: string;
  line1: string;
  line2?: string | null;
  landmark?: string | null;
  city: string;
  state: string;
  pincode: string;
  isDefault: boolean;
}

export interface Serviceability {
  isServiceable: boolean;
  deliveryFee: number;
  freeDeliveryThreshold: number;
  estimatedDays: number;
  zoneName?: string | null;
}

export interface OrderLine {
  id: number;
  productName: string;
  variantSize: string;
  sku: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  imageUrl?: string | null;
  comboComponents?: string | null;
}

export interface OrderTimeline {
  status: string;
  note?: string | null;
  changedAt: string;
}

export interface OrderPayment {
  id: number;
  method: string;
  status: string;
  amount: number;
  gatewayOrderId?: string | null;
  createdAt: string;
  paidAt?: string | null;
}

export interface OrderSummary {
  id: number;
  orderNumber: string;
  placedAt: string;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  grandTotal: number;
  itemCount: number;
  firstItemImage?: string | null;
}

export interface OrderDetail {
  id: number;
  orderNumber: string;
  placedAt: string;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  subTotal: number;
  discountTotal: number;
  deliveryFee: number;
  taxTotal: number;
  grandTotal: number;
  couponCode?: string | null;
  items: OrderLine[];
  shippingAddress: Address;
  timeline: OrderTimeline[];
  payments: OrderPayment[];
  cancellationReason?: string | null;
}

export interface Dashboard {
  customerName: string;
  totalOrders: number;
  activeOrders: number;
  deliveredOrders: number;
  wishlistCount: number;
  recentOrders: OrderSummary[];
  defaultAddress?: Address | null;
}

export interface WishlistItem {
  productId: number;
  name: string;
  slug: string;
  imageUrl?: string | null;
  price: number;
  inStock: boolean;
}

export interface Paged<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface PaymentInitiation {
  paymentId: number;
  gatewayOrderId: string;
  amount: number;
  upiIntent: string;
  sandboxConfirmUrl: string;
}

export interface ChartPoint {
  label: string;
  value: number;
}

export interface StatusCount {
  status: string;
  count: number;
}

export interface LowStock {
  variantId: number;
  productName: string;
  sku: string;
  availableStock: number;
  reorderLevel: number;
}

export interface AdminDashboard {
  sales: number;
  orders: number;
  pendingOrders: number;
  customers: number;
  lowStockCount: number;
  averageOrderValue: number;
  salesTrend: ChartPoint[];
  statusBreakdown: StatusCount[];
  recentOrders: OrderSummary[];
  lowStock: LowStock[];
}

export interface StockRow {
  variantId: number;
  productId: number;
  productName: string;
  categoryName: string;
  sku: string;
  size: string;
  stockQuantity: number;
  reservedQuantity: number;
  availableStock: number;
  reorderLevel: number;
  isActive: boolean;
}

export interface InventoryResponse {
  summary: { totalSkus: number; lowStock: number; outOfStock: number; onHand: number; reserved: number };
  items: StockRow[];
  total: number;
  page: number;
  pageSize: number;
}

export interface StockMovement {
  date: string;
  sku: string;
  productName: string;
  type: string;
  quantity: number;
  balanceAfter: number;
  reference?: string | null;
}

export interface AdminOrderRow {
  id: number;
  orderNumber: string;
  placedAt: string;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  grandTotal: number;
  itemCount: number;
  customerName: string;
  customerMobile: string;
  pincode: string;
}

export interface AdminOrderDetail {
  order: OrderDetail;
  customer: { id: number; fullName: string; mobile: string; email?: string | null };
  delivery?: {
    id: number;
    status: string;
    assigneeName?: string | null;
    assigneePhone?: string | null;
    trackingReference?: string | null;
    zone?: string | null;
    dispatchedAt?: string | null;
    deliveredAt?: string | null;
  } | null;
}

export interface AdminProductRow {
  id: number;
  name: string;
  slug: string;
  categoryName: string;
  imageUrl?: string | null;
  variantCount: number;
  minPrice: number;
  totalStock: number;
  isActive: boolean;
  isFeatured: boolean;
}

export interface AdminProduct {
  id: number;
  name: string;
  slug: string;
  categoryId: number;
  categoryName: string;
  shortDescription: string;
  description: string;
  ingredients?: string | null;
  usageStorage?: string | null;
  isActive: boolean;
  isFeatured: boolean;
  createdAt: string;
  variants: ProductVariant[];
  images: ProductImage[];
  rating?: number | null;
  reviewCount: number;
}

export interface VariantPayload {
  id?: number | null;
  sku: string;
  size: string;
  volume: number;
  unit: string;
  mrp: number;
  salePrice: number;
  stockQuantity: number;
  reorderLevel: number;
  isActive: boolean;
}

export interface ProductPayload {
  name: string;
  slug?: string | null;
  categoryId: number;
  shortDescription: string;
  description: string;
  ingredients?: string | null;
  usageStorage?: string | null;
  isActive: boolean;
  isFeatured: boolean;
  variants: VariantPayload[];
  images: { url: string; altText?: string | null; displayOrder: number; isPrimary: boolean }[];
}

export interface CustomerRow {
  id: number;
  fullName: string;
  mobile: string;
  email?: string | null;
  createdAt: string;
  isActive: boolean;
  orderCount: number;
  totalSpent: number;
}

export interface CustomerDetail {
  id: number;
  fullName: string;
  mobile: string;
  email?: string | null;
  createdAt: string;
  isActive: boolean;
  role: string;
  internalNotes?: string | null;
  addresses: Address[];
  orders: OrderSummary[];
  totalOrders: number;
  totalSpent: number;
}

export interface Coupon {
  id: number;
  code: string;
  description?: string | null;
  type: string;
  value: number;
  minimumOrderAmount: number;
  maxDiscountAmount?: number | null;
  startsAt: string;
  endsAt?: string | null;
  usageLimit?: number | null;
  perCustomerLimit?: number | null;
  isActive: boolean;
  usageCount: number;
}

export interface CouponPayload {
  code: string;
  description?: string | null;
  type: string;
  value: number;
  minimumOrderAmount: number;
  maxDiscountAmount?: number | null;
  startsAt: string;
  endsAt?: string | null;
  usageLimit?: number | null;
  perCustomerLimit?: number | null;
  isActive: boolean;
}

export interface DeliveryZone {
  id: number;
  name: string;
  deliveryFee: number;
  freeDeliveryThreshold: number;
  estimatedDays: number;
  isActive: boolean;
  pincodes: string[];
}

export interface DispatchItem {
  orderId: number;
  orderNumber: string;
  customerName: string;
  pincode: string;
  orderStatus: string;
  placedAt: string;
  grandTotal: number;
  deliveryId?: number | null;
  assigneeName?: string | null;
  trackingReference?: string | null;
  deliveryStatus: string;
}

export interface Report {
  grossSales: number;
  netSales: number;
  orders: number;
  averageOrderValue: number;
  refunds: number;
  salesTrend: ChartPoint[];
  topProducts: { name: string; size: string; quantity: number; revenue: number }[];
  payments: { method: string; count: number; amount: number }[];
  stockMovements: StockMovement[];
}

export interface AdminUser {
  id: number;
  fullName: string;
  mobile: string;
  email?: string | null;
  role: string;
  roleId: number;
  isActive: boolean;
  createdAt: string;
  lastLoginAt?: string | null;
}

export interface Role {
  id: number;
  name: string;
  description?: string | null;
  isSystem: boolean;
  permissions: string[];
  userCount: number;
}

export interface Permission {
  key: string;
  module: string;
  description: string;
}

export interface AuditLog {
  id: number;
  userName?: string | null;
  action: string;
  entity: string;
  entityId?: string | null;
  details?: string | null;
  createdAt: string;
}

export interface PageContent {
  id: number;
  slug: string;
  title: string;
  bodyHtml?: string;
  isPublished: boolean;
  updatedAt?: string;
}

export interface StaticPage {
  slug: string;
  title: string;
  bodyHtml: string;
}

export interface AdminReview {
  id: number;
  product: string;
  productSlug: string;
  customer: string;
  rating: number;
  comment: string;
  createdAt: string;
  status: string;
}

export interface Enquiry {
  id: number;
  name: string;
  phone: string;
  email?: string | null;
  message: string;
  status: string;
  createdAt: string;
}
