import "server-only";

interface InvoiceItem {
  qty: number;
  size_or_shade: string | null;
  price: number;
  products: { name: string } | null;
}

export interface InvoiceOrder {
  id: string;
  user_id: string;
  total: number;
  discount: number;
  shipping: number;
  address: Record<string, string>;
  created_at: string;
  order_items: InvoiceItem[];
}

function sanitizePdfText(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[^\x20-\x7E]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function escapePdfText(value: string): string {
  return sanitizePdfText(value)
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

function wrapText(value: string, maxChars: number): string[] {
  const words = sanitizePdfText(value).split(" ");
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (next.length > maxChars && current) {
      lines.push(current);
      current = word;
    } else {
      current = next;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function formatMoney(value: number): string {
  return `Rs ${Number(value).toFixed(2)}`;
}

function textCommand(
  x: number,
  y: number,
  value: string,
  font = "F1",
  size = 10
): string {
  return `BT /${font} ${size} Tf 1 0 0 1 ${x} ${y} Tm (${escapePdfText(value)}) Tj ET\n`;
}

export function createInvoicePdf(
  order: InvoiceOrder,
  seller: {
    name: string;
    address: string;
    gstin: string;
    email: string;
  }
): Buffer {
  let y = 748;
  let content = "BT 0 0 0 rg ET\n";
  content += textCommand(72, y, "NAINTRAM INVOICE", "F2", 20);
  y -= 34;
  content += textCommand(
    72,
    y,
    `Invoice number: INV-${order.id.slice(0, 8).toUpperCase()}`,
    "F2",
    11
  );
  y -= 18;
  content += textCommand(
    72,
    y,
    `Order: ${order.id}`,
    "F1",
    9
  );
  y -= 18;
  content += textCommand(
    72,
    y,
    `Date: ${new Date(order.created_at).toLocaleDateString("en-IN")}`,
    "F1",
    9
  );

  y -= 32;
  content += textCommand(72, y, "SELLER", "F2", 11);
  y -= 18;
  for (const line of wrapText(seller.name, 72)) {
    content += textCommand(72, y, line);
    y -= 14;
  }
  for (const line of wrapText(seller.address, 72)) {
    content += textCommand(72, y, line);
    y -= 14;
  }
  content += textCommand(72, y, `GSTIN: ${seller.gstin}`);
  y -= 14;
  content += textCommand(72, y, `Email: ${seller.email}`);

  y -= 28;
  content += textCommand(72, y, "BILL TO", "F2", 11);
  y -= 18;
  const billingLines = [
    order.address.fullName,
    order.address.line,
    `${order.address.city}, ${order.address.state} ${order.address.pin}`,
    order.address.phone,
  ];
  for (const line of billingLines) {
    if (!line) continue;
    content += textCommand(72, y, line);
    y -= 14;
  }

  y -= 24;
  content += textCommand(72, y, "ITEMS", "F2", 11);
  y -= 18;
  for (const item of order.order_items) {
    const name = item.products?.name ?? "Product";
    const variant = item.size_or_shade ? ` (${item.size_or_shade})` : "";
    const line = `${name}${variant} x ${item.qty} — ${formatMoney(
      Number(item.price) * item.qty
    )}`;
    for (const wrapped of wrapText(line, 78)) {
      content += textCommand(72, y, wrapped);
      y -= 14;
    }
  }

  y -= 18;
  content += textCommand(
    72,
    y,
    `Shipping: ${formatMoney(Number(order.shipping))}`
  );
  y -= 14;
  content += textCommand(
    72,
    y,
    `Discount: ${formatMoney(Number(order.discount))}`
  );
  y -= 14;
  content += textCommand(
    72,
    y,
    "GST: Inclusive of GST (GST line shown as inclusive)"
  );
  y -= 22;
  content += textCommand(
    72,
    y,
    `TOTAL: ${formatMoney(Number(order.total))}`,
    "F2",
    14
  );

  const streamLength = Buffer.byteLength(content, "latin1");
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>",
    `<< /Length ${streamLength} >>\nstream\n${content}endstream`,
  ];

  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  objects.forEach((object, index) => {
    offsets[index + 1] = Buffer.byteLength(pdf, "latin1");
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });

  const xrefOffset = Buffer.byteLength(pdf, "latin1");
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += "0000000000 65535 f \n";
  for (let index = 1; index < offsets.length; index++) {
    pdf += `${String(offsets[index]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\n`;
  pdf += `startxref\n${xrefOffset}\n%%EOF`;

  return Buffer.from(pdf, "latin1");
}
