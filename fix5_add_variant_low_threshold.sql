-- Fix 5: Add low_threshold to product_variants table for variant-specific thresholds
-- This allows setting different low stock alerts for each variant (e.g., metal rod 10mm vs 12mm)
-- Run this SQL in your MySQL database (phpMyAdmin or MySQL Workbench)

-- Add low_threshold column to product_variants table
ALTER TABLE product_variants 
ADD COLUMN low_threshold INT NOT NULL DEFAULT 0 AFTER wholesale_price;

-- Add retail_max_quantity and wholesale_max_quantity for variant-level quantity limits
ALTER TABLE product_variants 
ADD COLUMN retail_max_quantity INT NOT NULL DEFAULT 0 AFTER low_threshold;

ALTER TABLE product_variants 
ADD COLUMN wholesale_max_quantity INT NOT NULL DEFAULT 0 AFTER retail_max_quantity;
