ALTER TABLE "Guest" ADD COLUMN "groupTotal" INTEGER;
ALTER TABLE "Guest" ADD COLUMN "checkInGroupId" TEXT;

UPDATE "Guest"
SET "checkInGroupId" = MD5("eventId" || ':' || "cardGroupId" || ':' || COALESCE("cardNumber", "id"))
WHERE "cardGroupId" IS NOT NULL;

UPDATE "Guest"
SET "groupTotal" = COALESCE(
  "guestCount",
  NULLIF(SUBSTRING("cardGroupId" FROM '([0-9]+)$'), '')::INTEGER
)
WHERE "groupTotal" IS NULL
  AND ("guestCount" IS NOT NULL OR "cardGroupId" ~ '([0-9]+)$')
  AND COALESCE("guestCount", NULLIF(SUBSTRING("cardGroupId" FROM '([0-9]+)$'), '')::INTEGER) > 0;

UPDATE "Guest"
SET "guestType" = 'GROUP'
WHERE COALESCE("groupTotal", 0) > 1
  AND UPPER(COALESCE("guestType", 'SINGLE')) IN ('SINGLE', 'FAMILIA', 'WAKWE');

CREATE INDEX "Guest_eventId_checkInGroupId_idx" ON "Guest"("eventId", "checkInGroupId");
