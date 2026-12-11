-- SQLite: bind :as_of to an ISO date. Monetary values are integer pesewas.
-- Portfolio and product concentration, with a window ranking.
SELECT product, COUNT(*) AS orders, SUM(credit_cents) AS credit_cents,
       RANK() OVER (ORDER BY SUM(credit_cents) DESC) AS value_rank
FROM orders GROUP BY product ORDER BY value_rank;

-- Brand is inferred from product text. Unknown descriptions remain visible.
SELECT CASE
         WHEN UPPER(product) LIKE 'SAMSUNG%' THEN 'Samsung'
         WHEN UPPER(product) LIKE 'TECNO%' THEN 'Tecno'
         WHEN UPPER(product) LIKE 'ITEL%' THEN 'itel'
         WHEN UPPER(product) LIKE 'HMD%' THEN 'HMD'
         WHEN UPPER(product) LIKE 'INFINIX%' THEN 'Infinix'
         WHEN UPPER(product) LIKE 'NOVA%' THEN 'Nova'
         WHEN UPPER(product) LIKE 'LUMEN%' THEN 'Lumen'
         WHEN UPPER(product) LIKE 'ORBIT%' THEN 'Orbit'
         ELSE 'Unmapped'
       END AS brand, COUNT(*) AS orders, SUM(credit_cents) AS credit_cents
FROM orders GROUP BY brand ORDER BY orders DESC;

-- Strict overdue: date strictly before the boundary and source flag FALSE.
SELECT o.plan, COUNT(*) AS overdue_installments,
       COUNT(DISTINCT o.order_id) AS affected_orders,
       SUM(i.scheduled_cents) AS overdue_scheduled_cents,
       SUM(COALESCE(i.reported_paid_cents, 0)) AS reported_allocations_cents
FROM orders o JOIN installments i ON i.order_id = o.order_id
WHERE i.due_date < :as_of AND i.paid_flag = 'FALSE'
GROUP BY o.plan;

-- Completion of installments due through the reporting date, by plan.
SELECT o.plan, COUNT(*) AS due_through,
       SUM(CASE WHEN i.paid_flag = 'TRUE' THEN 1 ELSE 0 END) AS marked_paid,
       SUM(i.scheduled_cents) AS scheduled_cents,
       SUM(CASE WHEN i.paid_flag = 'TRUE' THEN i.scheduled_cents ELSE 0 END) AS paid_scheduled_cents
FROM orders o JOIN installments i ON i.order_id = o.order_id
WHERE i.due_date <= :as_of GROUP BY o.plan;

-- Future contractual schedule, not a cash forecast.
SELECT substr(due_date, 1, 7) AS due_month, COUNT(*) AS installments,
       SUM(scheduled_cents) AS scheduled_cents
FROM installments WHERE due_date > :as_of
GROUP BY due_month ORDER BY due_month;
