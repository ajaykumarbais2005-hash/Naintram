import "server-only";

import { createServiceClient } from "@/lib/supabase/service";
import type { OrderStatus } from "@/lib/supabase/types";

const EMAIL_THEME = {
  ink: "#381A27",
  deepRose: "#6E2D40",
  blush: "#F7E4E9",
} as const;

interface EmailOrder {
  id: string;
  user_id: string;
  total: number;
  status: OrderStatus;
  courier_name: string | null;
  tracking_url: string | null;
  created_at: string;
  order_items: Array<{
    id: string;
    qty: number;
    size_or_shade: string | null;
    price: number;
    products: { name: string } | null;
  }>;
}

interface EmailResult {
  ok: boolean;
  error?: string;
}

export async function sendContactEmail({
  name,
  email,
  message,
}: {
  name: string;
  email: string;
  message: string;
}): Promise<EmailResult> {
  return sendResendEmail({
    to: "hello@naintram.in",
    subject: `Website contact — ${name}`,
    html: `
      <div style="font-family:Arial,sans-serif;color:${EMAIL_THEME.ink};background-color:${EMAIL_THEME.blush};padding:24px">
        <h1 style="font-family:Georgia,serif;color:${EMAIL_THEME.deepRose}">New NAINTRAM contact message</h1>
        <p><strong>Name:</strong> ${escapeHtml(name)}</p>
        <p><strong>Email:</strong> ${escapeHtml(email)}</p>
        <p><strong>Message:</strong></p>
        <p>${escapeHtml(message).replace(/\n/g, "<br />")}</p>
      </div>
    `,
  });
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;",
    };
    return entities[character];
  });
}

function formatINR(value: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);
}

async function sendResendEmail({
  to,
  subject,
  html,
}: {
  to: string;
  subject: string;
  html: string;
}): Promise<EmailResult> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return { ok: false, error: "RESEND_API_KEY is not configured." };
  }

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: "NAINTRAM Orders <orders@naintram.in>",
        to: [to],
        subject,
        html,
      }),
    });

    if (!response.ok) {
      const body = await response.text();
      return {
        ok: false,
        error: `Resend returned ${response.status}: ${body}`,
      };
    }

    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Unknown email error",
    };
  }
}

async function getEmailOrder(orderId: string): Promise<{
  order: EmailOrder | null;
  email: string | null;
  error?: string;
}> {
  try {
    const supabase = createServiceClient();
    const { data: order, error: orderError } = await supabase
      .from("orders")
      .select("*, order_items(*, products(name))")
      .eq("id", orderId)
      .maybeSingle<EmailOrder>();

    if (orderError || !order) {
      return {
        order: null,
        email: null,
        error: orderError?.message ?? "Order not found.",
      };
    }

    const { data: authUser, error: userError } =
      await supabase.auth.admin.getUserById(order.user_id);
    if (userError || !authUser.user?.email) {
      return {
        order,
        email: null,
        error: userError?.message ?? "Customer email not found.",
      };
    }

    return { order, email: authUser.user.email };
  } catch (error) {
    return {
      order: null,
      email: null,
      error: error instanceof Error ? error.message : "Unknown order lookup error",
    };
  }
}

export async function sendOrderConfirmationEmail(
  orderId: string
): Promise<EmailResult> {
  const { order, email, error } = await getEmailOrder(orderId);
  if (!order || !email) {
    return { ok: false, error: error ?? "Unable to load email recipient." };
  }

  const items = order.order_items
    .map((item) => {
      const name = escapeHtml(item.products?.name ?? "Product");
      const variant = item.size_or_shade
        ? ` (${escapeHtml(item.size_or_shade)})`
        : "";
      return `<li>${name}${variant} × ${item.qty} — ${formatINR(Number(item.price) * item.qty)}</li>`;
    })
    .join("");

  return sendResendEmail({
    to: email,
    subject: `Order confirmed — ${order.id}`,
    html: `
      <div style="font-family:Arial,sans-serif;color:${EMAIL_THEME.ink};background-color:${EMAIL_THEME.blush};padding:24px">
        <h1 style="font-family:Georgia,serif;color:${EMAIL_THEME.deepRose}">Thank you for your NAINTRAM order</h1>
        <p>Your payment has been verified and order <strong>${escapeHtml(order.id)}</strong> is confirmed.</p>
        <ul>${items}</ul>
        <p><strong>Total: ${formatINR(Number(order.total))}</strong></p>
        <p>We will email you again when your order status changes.</p>
        <p>Need help? hello@naintram.in</p>
      </div>
    `,
  });
}

export async function sendOrderStatusEmail(
  orderId: string,
  status: OrderStatus
): Promise<EmailResult> {
  const { order, email, error } = await getEmailOrder(orderId);
  if (!order || !email) {
    return { ok: false, error: error ?? "Unable to load email recipient." };
  }

  const tracking =
    status === "Shipped" && order.tracking_url
      ? `<p><strong>${escapeHtml(order.courier_name ?? "Courier")}:</strong> <a href="${escapeHtml(order.tracking_url)}">Track your order</a></p>`
      : "";

  return sendResendEmail({
    to: email,
    subject: `Order ${order.id} is now ${status}`,
    html: `
      <div style="font-family:Arial,sans-serif;color:${EMAIL_THEME.ink};background-color:${EMAIL_THEME.blush};padding:24px">
        <h1 style="font-family:Georgia,serif;color:${EMAIL_THEME.deepRose}">Your order is ${escapeHtml(status)}</h1>
        <p>Order <strong>${escapeHtml(order.id)}</strong> has been updated to <strong>${escapeHtml(status)}</strong>.</p>
        ${tracking}
        <p>Track it from your NAINTRAM account at /orders.</p>
        <p>Need help? hello@naintram.in</p>
      </div>
    `,
  });
}
