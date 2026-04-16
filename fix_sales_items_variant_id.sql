-- Add variant_id to sales_items table
-- This tracks which specific variant was sold (e.g., Metal Rod 10mm vs 12mm)

ALTER TABLE sales_items 
ADD COLUMN variant_id INT UNSIGNED NULL,
ADD FOREIGN KEY (variant_id) REFERENCES product_variants(variant_id) ON DELETE SET NULL;

-- Add index for faster queries
CREATE INDEX idx_sales_items_variant_id ON sales_items(variant_id);
