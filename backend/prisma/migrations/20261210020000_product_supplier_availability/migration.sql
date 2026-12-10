-- Supplier availability code from supplier price lists (A stock item, B limited, C low, D order on request).
-- Adds a nullable column and fills it for already-imported products from their "Supplier stock: ..." note.
-- No product is deleted and no other column changes.
ALTER TABLE "products"
  ADD COLUMN IF NOT EXISTS "supplierAvailability" TEXT;

UPDATE "products" p
SET "supplierAvailability" = CASE
    WHEN s.st ~ '^(availability\s*)?a\M' OR s.st ~ 'stock item' THEN 'A'
    WHEN s.st ~ '^(availability\s*)?b\M' OR s.st ~ 'limited' THEN 'B'
    WHEN s.st ~ '^(availability\s*)?c\M' OR s.st ~ 'low stock|account manager' THEN 'C'
    WHEN s.st ~ '^(availability\s*)?d\M' OR s.st ~ 'on request|call for' THEN 'D'
  END
FROM (
  SELECT id, btrim(substring(lower("additionalInfo") FROM 'supplier stock:\s*([^\r\n]+)')) AS st
  FROM "products"
  WHERE "additionalInfo" ILIKE '%supplier stock:%'
) s
WHERE p.id = s.id
  AND p."supplierAvailability" IS NULL;
