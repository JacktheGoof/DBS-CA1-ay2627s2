CREATE TABLE public.review_comment (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    review_id INTEGER NOT NULL REFERENCES public.review(id) ON DELETE CASCADE,
    member_id INTEGER NOT NULL REFERENCES public.member(id),
    parent_id INTEGER,
    comment_text TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMPTZ,
    UNIQUE (id, review_id),
    FOREIGN KEY (parent_id, review_id) REFERENCES public.review_comment(id, review_id),
    CHECK (parent_id IS DISTINCT FROM id),
    CHECK (
        (deleted_at IS NULL AND comment_text IS NOT NULL AND comment_text ~ '[^[:space:]]')
        OR (deleted_at IS NOT NULL AND comment_text IS NULL)
    )
);

CREATE OR REPLACE FUNCTION public.create_comment(
    p_member_id INTEGER, p_review_id INTEGER, p_comment_text TEXT,
    p_parent_id INTEGER DEFAULT NULL
)
RETURNS INTEGER
LANGUAGE plpgsql AS $$
DECLARE
    review_author INTEGER;
    parent_author INTEGER;
    new_id INTEGER;
BEGIN
    IF p_comment_text IS NULL OR p_comment_text !~ '[^[:space:]]' THEN
        RAISE EXCEPTION 'Comment text cannot be blank.';
    END IF;

    SELECT r.member_id INTO review_author
    FROM public.review AS r
    WHERE r.id = p_review_id
    FOR KEY SHARE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Review not found.' USING ERRCODE = 'P0002';
    END IF;

    IF p_parent_id IS NULL THEN
        IF p_member_id = review_author THEN
            RAISE EXCEPTION 'You can only reply on your own review.';
        END IF;
    ELSE
        SELECT c.member_id INTO parent_author
        FROM public.review_comment AS c
        WHERE c.id = p_parent_id AND c.review_id = p_review_id
          AND c.deleted_at IS NULL
        FOR SHARE;

        IF NOT FOUND THEN
            RAISE EXCEPTION 'Choose an active comment on this review to reply to.';
        END IF;

        IF p_member_id = review_author AND parent_author = p_member_id THEN
            RAISE EXCEPTION 'On your review, reply to another member.';
        END IF;
    END IF;

    INSERT INTO public.review_comment (review_id, member_id, parent_id, comment_text)
    VALUES (p_review_id, p_member_id, p_parent_id, BTRIM(p_comment_text))
    RETURNING id INTO new_id;

    RETURN new_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_comments(p_review_id INTEGER)
RETURNS TABLE (
    id INTEGER, parent_id INTEGER, member_id INTEGER,
    username VARCHAR, comment_text TEXT, is_deleted BOOLEAN
)
LANGUAGE sql AS $$
    SELECT c.id, c.parent_id,
           CASE WHEN c.deleted_at IS NULL THEN c.member_id END,
           CASE WHEN c.deleted_at IS NULL THEN m.username END,
           c.comment_text, c.deleted_at IS NOT NULL
    FROM public.review_comment AS c
    JOIN public.member AS m ON m.id = c.member_id
    WHERE c.review_id = p_review_id
    ORDER BY c.id;
$$;

CREATE OR REPLACE PROCEDURE public.delete_comment(p_member_id INTEGER, p_comment_id INTEGER)
LANGUAGE plpgsql AS $$
BEGIN
    PERFORM 1
    FROM public.review_comment
    WHERE id = p_comment_id AND member_id = p_member_id AND deleted_at IS NULL
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Comment not found for this member.' USING ERRCODE = 'P0002';
    END IF;

    IF EXISTS (SELECT 1 FROM public.review_comment WHERE parent_id = p_comment_id) THEN
        UPDATE public.review_comment
        SET comment_text = NULL, deleted_at = CURRENT_TIMESTAMP
        WHERE id = p_comment_id;
    ELSE
        DELETE FROM public.review_comment WHERE id = p_comment_id;
    END IF;
END;
$$;