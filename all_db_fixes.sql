-- ============================================================
-- COMPLETE DATABASE FIXES - Run ALL at once in MySQL
-- ============================================================

-- FIX 1: Fix stock_id AUTO_INCREMENT (fixes your error)
ALTER TABLE product_stock MODIFY stock_id INT NOT NULL AUTO_INCREMENT;

-- FIX 2: Add sales_type column for retail-only, wholesale-only, or both
ALTER TABLE products ADD COLUMN sales_type ENUM('retail', 'wholesale', 'both') DEFAULT 'both' AFTER wholesale_price;

-- FIX 3: Add variant_id to product_stock for variant-level tracking
ALTER TABLE product_stock ADD COLUMN variant_id INT UNSIGNED NULL AFTER product_id;
ALTER TABLE product_stock ADD CONSTRAINT fk_product_stock_variant FOREIGN KEY (variant_id) REFERENCES product_variants(variant_id) ON DELETE CASCADE;
ALTER TABLE product_stock ADD INDEX idx_variant_id (variant_id);
ALTER TABLE product_stock ADD UNIQUE INDEX unique_product_variant_branch (product_id, variant_id, branch_id);

-- FIX 4: Add low_threshold to product_variants for variant-specific thresholds
ALTER TABLE product_variants ADD COLUMN low_threshold INT NOT NULL DEFAULT 0 AFTER wholesale_price;
ALTER TABLE product_variants ADD COLUMN retail_max_quantity INT NOT NULL DEFAULT 0 AFTER low_threshold;
ALTER TABLE product_variants ADD COLUMN wholesale_max_quantity INT NOT NULL DEFAULT 0 AFTER retail_max_quantity;

-- Verify all changes
SHOW CREATE TABLE product_stock;
SHOW CREATE TABLE products;
SHOW CREATE TABLE product_variants;
