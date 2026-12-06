-- Normalize existing post tags into canonical lowercase hyphenated slugs
-- and merge known synonym aliases while preserving first-seen order.

WITH RECURSIVE
  raw_split(post_id, ord, token, rest) AS (
    SELECT
      id,
      0,
      '',
      TRIM(tags) || ','
    FROM posts
    WHERE tags IS NOT NULL AND TRIM(tags) != ''
    UNION ALL
    SELECT
      post_id,
      ord + 1,
      TRIM(SUBSTR(rest, 1, INSTR(rest, ',') - 1)),
      SUBSTR(rest, INSTR(rest, ',') + 1)
    FROM raw_split
    WHERE rest != ''
  ),
  cleaned AS (
    SELECT
      post_id,
      ord,
      TRIM(
        REPLACE(
          REPLACE(
            REPLACE(
              REPLACE(
                REPLACE(
                  LOWER(
                    CASE
                      WHEN SUBSTR(token, 1, 1) = '#' THEN SUBSTR(token, 2)
                      ELSE token
                    END
                  ),
                  '&', ' and '
                ),
                ' ', '-'
              ),
              '_', '-'
            ),
            '---', '-'
          ),
          '--', '-'
        ),
        '-'
      ) AS base_slug
    FROM raw_split
    WHERE ord > 0 AND TRIM(token) != ''
  ),
  aliased AS (
    SELECT
      post_id,
      ord,
      SUBSTR(
        CASE base_slug
          WHEN 'multi-agent' THEN 'multi-agent-systems'
          WHEN 'llms' THEN 'llm'
          WHEN 'agent-sandboxes' THEN 'sandboxing'
          ELSE base_slug
        END,
        1,
        40
      ) AS slug
    FROM cleaned
    WHERE base_slug != ''
  ),
  deduped AS (
    SELECT
      post_id,
      slug,
      MIN(ord) AS first_ord
    FROM aliased
    GROUP BY post_id, slug
  ),
  rejoined AS (
    SELECT
      post_id,
      GROUP_CONCAT(slug, ', ') AS normalized_tags
    FROM (
      SELECT post_id, slug
      FROM deduped
      ORDER BY post_id, first_ord
    )
    GROUP BY post_id
  )
UPDATE posts
SET tags = (
  SELECT normalized_tags
  FROM rejoined
  WHERE rejoined.post_id = posts.id
)
WHERE id IN (SELECT post_id FROM rejoined);
