-- Read-only regression checks against the live storage policy expression.
-- Each result must have passed = true.
WITH cases(label, caller, file_owner, filename, bucket, published, referenced, expected) AS (
  VALUES
    ('Uploader reads private audio', '11111111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111/22222222-2222-4222-8222-222222222222/track.mp3', 'community-audio', false, true, true),
    ('Other user cannot read private audio', '33333333-3333-4333-8333-333333333333', '11111111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111/22222222-2222-4222-8222-222222222222/track.mp3', 'community-audio', false, true, false),
    ('Published track stays playable', '33333333-3333-4333-8333-333333333333', '11111111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111/22222222-2222-4222-8222-222222222222/track.mp3', 'community-audio', true, true, true),
    ('Unlisted file in published folder stays private', '33333333-3333-4333-8333-333333333333', '11111111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111/22222222-2222-4222-8222-222222222222/track.mp3', 'community-audio', true, false, false),
    ('Signed-out caller cannot read private audio', NULL, '11111111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111/22222222-2222-4222-8222-222222222222/track.mp3', 'community-audio', false, true, false),
    ('Folder name alone does not prove ownership', '11111111-1111-4111-8111-111111111111', '33333333-3333-4333-8333-333333333333', '11111111-1111-4111-8111-111111111111/22222222-2222-4222-8222-222222222222/track.mp3', 'community-audio', false, true, false),
    ('Other buckets remain outside this rule', '11111111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111/22222222-2222-4222-8222-222222222222/track.mp3', 'studio-audio', true, true, false)
), policy AS (
  SELECT qual FROM pg_policies
  WHERE schemaname = 'storage' AND tablename = 'objects'
    AND policyname = 'Users read community audio'
), evaluated AS (
  SELECT label, expected, query_to_xml(format(
    'WITH objects AS (SELECT %L::text AS owner_id, %L::text AS name, %L::text AS bucket_id),
     public_playlists AS (SELECT ''11111111-1111-4111-8111-111111111111''::uuid AS user_id,
       ''22222222-2222-4222-8222-222222222222''::uuid AS id,
       %L::boolean AS is_public, %L::jsonb AS chapters)
     SELECT coalesce((%s), false) AS allowed FROM objects',
    file_owner, filename, bucket, published,
    CASE WHEN referenced THEN jsonb_build_array(jsonb_build_object('path', filename)) ELSE '[]'::jsonb END,
    replace(qual, 'auth.uid()', format('%L::uuid', caller))
  ), false, false, '') AS result
  FROM cases CROSS JOIN policy
)
SELECT label, ((xpath('/table/row/allowed/text()', result))[1]::text::boolean = expected) AS passed
FROM evaluated;