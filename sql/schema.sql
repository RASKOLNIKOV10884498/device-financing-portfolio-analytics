PRAGMA foreign_keys = ON;
CREATE TABLE orders (
  order_id TEXT PRIMARY KEY, product TEXT NOT NULL, plan TEXT NOT NULL,
  credit_cents INTEGER, upfront_cents INTEGER
);
CREATE TABLE installments (
  order_id TEXT NOT NULL REFERENCES orders(order_id), position INTEGER NOT NULL,
  due_date TEXT, scheduled_cents INTEGER NOT NULL CHECK(scheduled_cents > 0),
  reported_paid_cents INTEGER, paid_flag TEXT NOT NULL,
  PRIMARY KEY(order_id, position)
);
