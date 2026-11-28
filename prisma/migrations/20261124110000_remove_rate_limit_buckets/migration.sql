-- Remove the discontinued rate-limiting table.
DROP TABLE IF EXISTS "rate_limit_buckets";

-- Remove the rate-limiting scope enum.
DROP TYPE IF EXISTS "RateLimitScope";