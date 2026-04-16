-- Fix 4: Add variant_id to product_stock table for variant-level stock tracking
-- This allows tracking stock per variant (e.g., metal rod 10mm, 12mm, 14mm)
-- Run this SQL in your MySQL database (phpMyAdmin or MySQL Workbench)

-- Add variant_id column to product_stock table
ALTER TABLE product_stock 
ADD COLUMN variant_id INT UNSIGNED NULL AFTER product_id;

-- Add foreign key constraint
ALTER TABLE product_stock 
ADD CONSTRAINT fk_product_stock_variant 
FOREIGN KEY (variant_id) REFERENCES product_variants(variant_id) ON DELETE CASCADE;

-- Create index for faster queries
ALTER TABLE product_stock 
ADD INDEX idx_variant_id (variant_id);

-- Add unique constraint to prevent duplicate product+variant+branch combinations
-- Note: This will fail if you have existing duplicates - you may need to clean those first
ALTER TABLE product_stock 
ADD UNIQUE INDEX unique_product_variant_branch (product_id, variant_id, branch_id);
