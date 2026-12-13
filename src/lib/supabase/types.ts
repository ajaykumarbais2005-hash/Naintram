export type UserRole = "customer" | "admin";
export type ProductCategory = "clothing" | "cosmetics";
export type OrderStatus =
  | "Placed"
  | "Packed"
  | "Shipped"
  | "Delivered"
  | "Cancelled"
  | "Refunded";

export interface ProfileRow {
  id: string;
  name: string;
  phone: string | null;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

export interface ProductRow {
  id: string;
  name: string;
  category: ProductCategory;
  description: string;
  price: number;
  sizes_or_shades: string[];
  stock: number;
  image_url: string | null;
  created_at: string;
  reviews?: Array<{ rating: number }>;
}

export interface ReviewRow {
  id: string;
  product_id: string;
  user_id: string;
  rating: number;
  comment: string;
  created_at: string;
}

export interface OrderRow {
  id: string;
  user_id: string;
  total: number;
  status: OrderStatus;
  razorpay_order_id: string | null;
  razorpay_payment_id: string | null;
  address: Record<string, string>;
  courier_name: string | null;
  tracking_url: string | null;
  created_at: string;
}

export interface OrderItemRow {
  id: string;
  order_id: string;
  product_id: string;
  qty: number;
  size_or_shade: string | null;
  price: number;
}

export interface AdminOrderItemRow extends OrderItemRow {
  products: {
    name: string;
    image_url: string | null;
    category: ProductCategory;
  } | null;
}

export interface AdminOrderRow extends OrderRow {
  order_items: AdminOrderItemRow[];
}

export interface CouponRow {
  code: string;
  type: "percent" | "flat";
  value: number;
  min_order: number;
  max_uses: number;
  used_count: number;
  expires_at: string | null;
  active: boolean;
}

export interface OrderStatusHistoryRow {
  id: string;
  order_id: string;
  status: OrderStatus;
  changed_by: string | null;
  created_at: string;
}
