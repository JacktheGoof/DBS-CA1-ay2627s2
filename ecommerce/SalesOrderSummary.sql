CREATE OR REPLACE FUNCTION public.get_sale_order_summary(
    p_start_date DATE DEFAULT NULL,
    p_end_date DATE DEFAULT NULL,
    p_category TEXT DEFAULT NULL,
    p_gender TEXT DEFAULT NULL,
    p_status TEXT DEFAULT NULL,
    p_sort TEXT DEFAULT 'order_date'
)
RETURNS JSONB
LANGUAGE plpgsql AS $$
BEGIN
    IF p_start_date > p_end_date THEN
        RAISE EXCEPTION 'Start date must be on or before end date.' USING ERRCODE = '22023';
    END IF;

    IF p_gender IS NOT NULL AND p_gender NOT IN ('M', 'F') THEN
        RAISE EXCEPTION 'Invalid gender filter.' USING ERRCODE = '22023';
    END IF;

    IF p_status IS NOT NULL AND p_status NOT IN ('COMPLETED', 'PACKING', 'CANCELLED') THEN
        RAISE EXCEPTION 'Invalid order status.' USING ERRCODE = '22023';
    END IF;

    IF p_sort IS NULL OR p_sort NOT IN ('order_date', 'total_amount', 'customer_name', 'status') THEN
        RAISE EXCEPTION 'Invalid sort option.' USING ERRCODE = '22023';
    END IF;

    RETURN (
        WITH sales_rows AS (
            SELECT so.id AS order_id, so.order_datetime AS order_date,
                   m.id AS customer_id, m.username AS customer_name, m.gender,
                   p.id AS product_id, p.name AS product_name, p.product_type AS category,
                   SUM(soi.quantity) AS quantity, p.unit_price,
                   SUM(soi.quantity * p.unit_price) AS total_amount, so.status
            FROM public.sale_order AS so
            JOIN public.member AS m ON m.id = so.member_id
            JOIN public.sale_order_item AS soi ON soi.sale_order_id = so.id
            JOIN public.product AS p ON p.id = soi.product_id
            WHERE (p_start_date IS NULL OR so.order_datetime >= p_start_date)
              AND (p_end_date IS NULL OR so.order_datetime < p_end_date + INTERVAL '1 day')
              AND (p_category IS NULL OR p.product_type = p_category)
              AND (p_gender IS NULL OR m.gender = p_gender)
              AND (p_status IS NULL OR so.status = p_status)
            GROUP BY so.id, so.order_datetime, m.id, m.username, m.gender,
                     p.id, p.name, p.product_type, p.unit_price, so.status
        ),
        order_totals AS (
            SELECT order_id, customer_id, status, SUM(total_amount) AS order_amount
            FROM sales_rows
            GROUP BY order_id, customer_id, status
        )
        SELECT jsonb_build_object(
            'rows', COALESCE((
                SELECT jsonb_agg(to_jsonb(s) - 'customer_id' - 'product_id' ORDER BY
                    CASE WHEN p_sort = 'total_amount' THEN s.total_amount END DESC,
                    CASE WHEN p_sort = 'customer_name' THEN LOWER(s.customer_name) END,
                    CASE WHEN p_sort = 'status' THEN s.status END,
                    s.order_date DESC, s.order_id DESC, s.product_id)
                FROM sales_rows AS s
            ), '[]'::JSONB),
            'stats', (
                SELECT jsonb_build_object(
                    'total_orders', COUNT(*),
                    'total_customers', COUNT(DISTINCT customer_id),
                    'total_revenue', COALESCE(SUM(CASE WHEN status = 'COMPLETED' THEN order_amount END), 0),
                    'avg_order_value', COALESCE(ROUND(AVG(CASE WHEN status = 'COMPLETED' THEN order_amount END), 2), 0)
                )
                FROM order_totals
            )
        )
    );
END;
$$;