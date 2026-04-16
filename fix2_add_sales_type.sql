-- Fix 2: Add sales_type field to products table
-- This enables retail-only, wholesale-only, or both sales types
-- Run this SQL in your MySQL database (phpMyAdmin or MySQL Workbench)

-- Add sales_type column to products table
ALTER TABLE products 
ADD COLUMN sales_type ENUM('retail', 'wholesale', 'both') DEFAULT 'both' AFTER wholesale_price;
