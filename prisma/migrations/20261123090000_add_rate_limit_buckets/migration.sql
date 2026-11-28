-- Create the rate-limit scope enum.
CREATE TYPE "RateLimitScope" AS ENUM (
    'SIGN_IN',
    'REGISTER',
    'RESEND_VERIFICATION',
    'RESEND_VERIFICATION_IP'
);

-- Create the rate-limit buckets table.
CREATE TABLE "rate_limit_buckets" (
    "id" TEXT NOT NULL,
    "scope" "RateLimitScope" NOT NULL,
    "keyHash" TEXT NOT NULL,
    "count" INTEGER NOT NULL,
    "windowStart" TIMESTAMP(3) NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "rate_limit_buckets_pkey"
        PRIMARY KEY ("id"),

    CONSTRAINT "rate_limit_buckets_count_check"
        CHECK ("count" >= 1),

    CONSTRAINT "rate_limit_buckets_expiry_check"
        CHECK ("expiresAt" > "windowStart"),

    CONSTRAINT "rate_limit_buckets_key_hash_check"
        CHECK ("keyHash" ~ '^[0-9a-f]{64}$')
);

-- One bucket per scope and HMAC identifier.
CREATE UNIQUE INDEX "rate_limit_buckets_scope_keyHash_key"
    ON "rate_limit_buckets"("scope", "keyHash");

-- Supports cleanup queries for expired buckets.
CREATE INDEX "rate_limit_buckets_expiresAt_idx"
    ON "rate_limit_buckets"("expiresAt");