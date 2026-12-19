CREATE OR REPLACE FUNCTION public.get_reviews(p_member_id INTEGER)
RETURNS TABLE (
    id INTEGER,
    product_name VARCHAR,
    rating SMALLINT,
    review_text TEXT,
    updated_at TEXT
)
LANGUAGE sql AS $$
    SELECT r.id, p.name, r.rating, r.review_text,
           TO_CHAR(r.updated_at AT TIME ZONE 'Asia/Singapore', 'DD Mon YYYY HH24:MI')
    FROM public.review AS r
    JOIN public.product AS p ON p.id = r.product_id
    WHERE r.member_id = p_member_id
    ORDER BY r.updated_at DESC, r.id DESC;
$$;

CREATE OR REPLACE FUNCTION public.update_review(
    p_member_id INTEGER, p_review_id INTEGER, p_rating INTEGER, p_review_text TEXT
)
RETURNS INTEGER
LANGUAGE plpgsql AS $$
BEGIN
    IF p_rating IS NULL OR p_rating NOT BETWEEN 1 AND 5 THEN
        RAISE EXCEPTION 'Rating must be between 1 and 5.';
    END IF;

    IF p_review_text IS NULL OR p_review_text !~ '[^[:space:]]' THEN
        RAISE EXCEPTION 'Review text cannot be blank.';
    END IF;

    UPDATE public.review
    SET rating = p_rating,
        review_text = BTRIM(p_review_text),
        updated_at = CURRENT_TIMESTAMP
    WHERE id = p_review_id AND member_id = p_member_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Review not found for this member.' USING ERRCODE = 'P0002';
    END IF;

    RETURN p_review_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.delete_review(p_member_id INTEGER, p_review_id INTEGER)
RETURNS INTEGER
LANGUAGE plpgsql AS $$
BEGIN
    DELETE FROM public.review
    WHERE id = p_review_id AND member_id = p_member_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Review not found for this member.' USING ERRCODE = 'P0002';
    END IF;

    RETURN p_review_id;
END;
$$;