import nodemailer from 'nodemailer';

let transporter;
function getTransporter() {
  if (transporter) return transporter;
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) return null;
  transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT || 587),
    secure: String(process.env.SMTP_SECURE || 'false') === 'true',
    auth: { user: SMTP_USER, pass: SMTP_PASS }
  });
  return transporter;
}

export async function sendOrderConfirmation(order) {
  const mailer = getTransporter();
  if (!mailer) return { sent: false, reason: 'Email is not configured' };

  const from = process.env.MAIL_FROM || process.env.SMTP_USER;
  const itemRows = order.items.map(item =>
    `<tr><td style="padding:8px;border-bottom:1px solid #eee">${escapeHtml(item.name)}</td>` +
    `<td style="padding:8px;text-align:center;border-bottom:1px solid #eee">${item.quantity}</td>` +
    `<td style="padding:8px;text-align:right;border-bottom:1px solid #eee">₹${(item.unitPrice * item.quantity).toFixed(2)}</td></tr>`
  ).join('');
  const html = `<!doctype html><html><body style="font-family:Arial,sans-serif;color:#243328">
    <h2 style="color:#28643d">Thanks for shopping with FreshCart!</h2>
    <p>Hello ${escapeHtml(order.customer_name)}, your order <strong>#${order.id}</strong> has been placed.</p>
    <table style="border-collapse:collapse;width:100%;max-width:560px"><thead><tr><th align="left">Product</th><th>Qty</th><th align="right">Amount</th></tr></thead><tbody>${itemRows}</tbody></table>
    <h3>Total: ₹${Number(order.total).toFixed(2)}</h3>
    <p>Payment is simulated for this academic demo. No real payment was collected.</p>
    <p>FreshCart Team</p></body></html>`;
  await mailer.sendMail({
    from, to: order.customer_email,
    subject: `FreshCart order confirmation #${order.id}`,
    text: `Hello ${order.customer_name}, your FreshCart order #${order.id} has been placed. Total: ₹${Number(order.total).toFixed(2)}. Payment is simulated for this demo.`,
    html
  });
  return { sent: true };
}

export async function sendAdminOrderNotification(order) {
  const mailer = getTransporter();
  if (!mailer) return { sent: false, reason: 'Email is not configured' };

  const adminEmail = process.env.SMTP_USER;
  const from = process.env.MAIL_FROM || adminEmail;

  const itemRows = order.items.map(item =>
    `<tr>
      <td style="padding:8px;border-bottom:1px solid #eee">${escapeHtml(item.name)}</td>
      <td style="padding:8px;text-align:center;border-bottom:1px solid #eee">${item.quantity}</td>
      <td style="padding:8px;text-align:right;border-bottom:1px solid #eee">₹${(item.unitPrice * item.quantity).toFixed(2)}</td>
    </tr>`
  ).join('');

  const html = `<!doctype html>
  <html>
  <body style="font-family:Arial,sans-serif;color:#243328">
    <h2 style="color:#28643d">New FreshCart Order Received!</h2>
    <h3>Order #${order.id}</h3>
    <p><strong>Customer:</strong> ${escapeHtml(order.customer_name)}</p>
    <p><strong>Email:</strong> ${escapeHtml(order.customer_email)}</p>
    <table style="border-collapse:collapse;width:100%">
      <thead>
        <tr><th align="left">Product</th><th>Qty</th><th align="right">Amount</th></tr>
      </thead>
      <tbody>${itemRows}</tbody>
    </table>
    <h3>Total: ₹${Number(order.total).toFixed(2)}</h3>
    <p>Payment is simulated for this academic demo.</p>
  </body>
  </html>`;

  await mailer.sendMail({
    from,
    to: adminEmail,
    subject: `New FreshCart Order #${order.id}`,
    text: `New order #${order.id}\nCustomer: ${order.customer_name}\nEmail: ${order.customer_email}\nTotal: ₹${Number(order.total).toFixed(2)}`,
    html
  });

  return { sent: true };
}


function escapeHtml(value = '') {
  return String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
}
