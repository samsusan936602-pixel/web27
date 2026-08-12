import { DatabaseSync } from 'node:sqlite';

const schema = `
CREATE TABLE IF NOT EXISTS stripe_events (
  stripe_event_id TEXT PRIMARY KEY,
  event_type TEXT NOT NULL,
  received_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY,
  public_id TEXT NOT NULL UNIQUE,
  stripe_session_id TEXT NOT NULL UNIQUE,
  stripe_payment_intent_id TEXT,
  payment_status TEXT NOT NULL,
  currency TEXT NOT NULL CHECK (currency = 'usd'),
  amount_subtotal INTEGER NOT NULL,
  amount_shipping INTEGER NOT NULL,
  amount_tax INTEGER NOT NULL,
  amount_total INTEGER NOT NULL,
  order_json TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  paid_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS notifications (
  id INTEGER PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id),
  kind TEXT NOT NULL CHECK (kind IN ('customer_confirmation', 'merchant_alert')),
  state TEXT NOT NULL CHECK (state IN ('pending', 'sent', 'failed')) DEFAULT 'pending',
  attempts INTEGER NOT NULL DEFAULT 0,
  last_error TEXT,
  sent_at TEXT,
  UNIQUE(order_id, kind)
);
`;

function toOrder(row) {
  if (!row) return null;
  return {
    id: Number(row.id),
    publicId: row.public_id,
    stripeSessionId: row.stripe_session_id,
    stripePaymentIntentId: row.stripe_payment_intent_id,
    paymentStatus: row.payment_status,
    currency: row.currency,
    amountSubtotal: Number(row.amount_subtotal),
    amountShipping: Number(row.amount_shipping),
    amountTax: Number(row.amount_tax),
    amountTotal: Number(row.amount_total),
    payload: JSON.parse(row.order_json),
    createdAt: row.created_at,
    paidAt: row.paid_at,
  };
}

function conciseError(value) {
  return String(value || 'Notification failed')
    .split(':', 1)[0]
    .replace(/[\r\n]/g, ' ')
    .trim()
    .slice(0, 160) || 'Notification failed';
}

export function createStore(databasePath) {
  const db = new DatabaseSync(databasePath, { enableForeignKeyConstraints: true });
  db.exec(schema);

  const getOrderBySession = db.prepare('SELECT * FROM orders WHERE stripe_session_id = ?');
  const getOrderByPublicId = db.prepare('SELECT * FROM orders WHERE public_id = ?');
  const claimEventStatement = db.prepare('INSERT OR IGNORE INTO stripe_events (stripe_event_id, event_type) VALUES (?, ?)');
  const insertOrder = db.prepare(`
    INSERT INTO orders (
      public_id, stripe_session_id, stripe_payment_intent_id, payment_status, currency,
      amount_subtotal, amount_shipping, amount_tax, amount_total, order_json, paid_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertNotification = db.prepare('INSERT INTO notifications (order_id, kind) VALUES (?, ?)');
  const pendingNotifications = db.prepare(`
    SELECT n.*, o.public_id, o.order_json
    FROM notifications n
    JOIN orders o ON o.id = n.order_id
    WHERE n.state IN ('pending', 'failed') AND n.attempts < 3
    ORDER BY n.id ASC
  `);
  const markSent = db.prepare(`
    UPDATE notifications
    SET state = 'sent', attempts = attempts + 1, sent_at = CURRENT_TIMESTAMP, last_error = NULL
    WHERE id = ?
  `);
  const markFailed = db.prepare(`
    UPDATE notifications
    SET state = 'failed', attempts = attempts + 1, last_error = ?
    WHERE id = ?
  `);

  return {
    claimEvent(stripeEventId, eventType) {
      return claimEventStatement.run(stripeEventId, eventType).changes === 1;
    },

    upsertPaidOrder(input) {
      const existing = toOrder(getOrderBySession.get(input.stripeSessionId));
      if (existing) return { created: false, order: existing };

      db.exec('BEGIN IMMEDIATE');
      try {
        const afterLock = toOrder(getOrderBySession.get(input.stripeSessionId));
        if (afterLock) {
          db.exec('COMMIT');
          return { created: false, order: afterLock };
        }
        const result = insertOrder.run(
          input.publicId,
          input.stripeSessionId,
          input.stripePaymentIntentId || null,
          input.paymentStatus,
          input.currency,
          input.amountSubtotal,
          input.amountShipping,
          input.amountTax,
          input.amountTotal,
          JSON.stringify(input.payload),
          new Date().toISOString(),
        );
        const orderId = Number(result.lastInsertRowid);
        insertNotification.run(orderId, 'customer_confirmation');
        insertNotification.run(orderId, 'merchant_alert');
        db.exec('COMMIT');
        return { created: true, order: toOrder(getOrderBySession.get(input.stripeSessionId)) };
      } catch (error) {
        db.exec('ROLLBACK');
        if (error?.code === 'ERR_SQLITE_CONSTRAINT_UNIQUE') {
          return { created: false, order: toOrder(getOrderBySession.get(input.stripeSessionId)) };
        }
        throw error;
      }
    },

    getOrderBySession(stripeSessionId) {
      return toOrder(getOrderBySession.get(stripeSessionId));
    },

    getOrderByPublicId(publicId) {
      return toOrder(getOrderByPublicId.get(publicId));
    },

    listOrders() {
      return db.prepare('SELECT * FROM orders ORDER BY id ASC').all().map(toOrder);
    },

    listPendingNotifications() {
      return pendingNotifications.all().map(row => ({
        id: Number(row.id),
        orderId: Number(row.order_id),
        kind: row.kind,
        state: row.state,
        attempts: Number(row.attempts),
        lastError: row.last_error,
        publicId: row.public_id,
        payload: JSON.parse(row.order_json),
      }));
    },

    markNotificationSent(notificationId) {
      return markSent.run(notificationId).changes === 1;
    },

    markNotificationFailure(notificationId, error) {
      return markFailed.run(conciseError(error), notificationId).changes === 1;
    },

    close() {
      db.close();
    },
  };
}
