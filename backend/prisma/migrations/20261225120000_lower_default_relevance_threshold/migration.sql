-- Similarity between a short topic list and a full article rarely gets near 0.8 with
-- text-embedding-3-small, so a default of 80 would filter out almost everything.
ALTER TABLE "user_preferences" ALTER COLUMN "relevance_threshold" SET DEFAULT 25;
