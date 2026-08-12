const BREVO_ENDPOINT = 'https://api.brevo.com/v3/smtp/email';

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[character]));
}

function money(cents) {
  return `$${(Number(cents || 0) / 100).toFixed(2)}`;
}

function addressLines(address = {}) {
  return [
    address.line1,
    address.line2,
    [address.city, address.state, address.postal_code].filter(Boolean).join(', '),
    address.country,
  ].filter(Boolean);
}

function orderRows(order) {
  return order.items.map(item => `
    <tr>
      <td style="padding:8px 0;border-bottom:1px solid #e8e2d8"><strong>${escapeHtml(item.title)}</strong><br><span style="color:#625b51">${escapeHtml(item.variant)} · Qty ${escapeHtml(item.quantity)}</span></td>
      <td style="padding:8px 0;border-bottom:1px solid #e8e2d8;text-align:right">${money(item.amount * item.quantity)}</td>
    </tr>`).join('');
}

function totalsRows(order) {
  const { totals } = order;
  return `
    <tr><td>Subtotal</td><td style="text-align:right">${money(totals.subtotal)}</td></tr>
    <tr><td>Shipping</td><td style="text-align:right">${money(totals.shipping)}</td></tr>
    <tr><td>Tax</td><td style="text-align:right">${money(totals.tax)}</td></tr>
    <tr><td style="padding-top:10px"><strong>Total</strong></td><td style="padding-top:10px;text-align:right"><strong>${money(totals.total)}</strong></td></tr>`;
}

function customerContent(order) {
  return `
    <main style="font-family:Arial,sans-serif;max-width:640px;margin:auto;color:#27231e">
      <h1>Thank you for your order</h1>
      <p>We received order <strong>${escapeHtml(order.publicId)}</strong> and will email you when it ships.</p>
      <table style="width:100%;border-collapse:collapse">${orderRows(order)}${totalsRows(order)}</table>
      <p><strong>Shipping:</strong> ${escapeHtml(order.shippingService)}</p>
      <p>Questions? Reply to this email or contact support@nelgunnar.com.</p>
    </main>`;
}

function merchantContent(order) {
  const address = addressLines(order.shippingAddress).map(escapeHtml).join('<br>');
  return `
    <main style="font-family:Arial,sans-serif;max-width:640px;margin:auto;color:#27231e">
      <h1>New paid order ${escapeHtml(order.publicId)}</h1>
      <p><strong>Customer:</strong> ${escapeHtml(order.customerName || 'Not provided')} · ${escapeHtml(order.customerEmail)}</p>
      <p><strong>Shipping address:</strong><br>${address}</p>
      <p><strong>Shipping service:</strong> ${escapeHtml(order.shippingService)}</p>
      <table style="width:100%;border-collapse:collapse">${orderRows(order)}${totalsRows(order)}</table>
    </main>`;
}

export function createMailer({ apiKey, sender, merchantEmail, fetchImpl = fetch }) {
  async function send({ to, subject, htmlContent }) {
    const response = await fetchImpl(BREVO_ENDPOINT, {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'content-type': 'application/json',
        'api-key': apiKey,
      },
      body: JSON.stringify({ sender, to: [{ email: to }], subject, htmlContent }),
    });
    if (!response.ok) throw new Error(`Brevo request failed with status ${response.status}`);
  }

  return {
    customerConfirmation(order) {
      return send({
        to: order.customerEmail,
        subject: `Order confirmation ${order.publicId}`,
        htmlContent: customerContent(order),
      });
    },

    merchantAlert(order) {
      return send({
        to: merchantEmail,
        subject: `New paid order ${order.publicId}`,
        htmlContent: merchantContent(order),
      });
    },
  };
}

export async function drainPendingNotifications(store, mailer) {
  for (const notification of store.listPendingNotifications()) {
    try {
      if (notification.kind === 'customer_confirmation') {
        await mailer.customerConfirmation(notification.payload);
      } else {
        await mailer.merchantAlert(notification.payload);
      }
      store.markNotificationSent(notification.id);
    } catch (error) {
      store.markNotificationFailure(notification.id, error);
    }
  }
}
