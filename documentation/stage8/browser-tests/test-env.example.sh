# Stage 8 test environment — throwaway PostgreSQL + Resend stand-in. Never Neon.
export BEEHILLS_TEST_DATABASE_URL=postgresql://bh_test:bh_test_only@127.0.0.1:55432/beehills_test
export DATABASE_URL=$BEEHILLS_TEST_DATABASE_URL
export DIRECT_URL=$BEEHILLS_TEST_DATABASE_URL
export RESEND_API_KEY=re_test_stand_in
export RESEND_BASE_URL=http://127.0.0.1:3990
export RESEND_FROM_EMAIL="BeeHills Test <test@example.test>"
export BEEHILLS_TEST_OUTBOX=G:/Freelance/BeeHills/stage8-work/outbox.jsonl
export NODE_OPTIONS="--import file:///G:/Freelance/BeeHills/beehills/main/tests/cart-pg/dev-server-preload.mjs --import file:///G:/Freelance/BeeHills/beehills/main/tests/auth-pg/resend-stand-in.mjs"
