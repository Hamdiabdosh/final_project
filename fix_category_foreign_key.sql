-- Fix: category_id foreign key issue
-- The products table references 'product_categories' but the table is named 'categories'
-- Run this SQL in your MySQL database (phpMyAdmin or MySQL Workbench)

-- Option 1: If you want to keep using 'categories' table (recommended)
-- Drop the incorrect foreign key and re-add it pointing to 'categories'

-- First, check what foreign keys exist
-- SHOW FOREIGN KEYS FROM products;

-- Drop the incorrect foreign key (if it exists)
ALTER TABLE products DROP FOREIGN KEY products_ibfk_2;

-- Add the correct foreign key pointing to 'categories' table
ALTER TABLE products 
ADD CONSTRAINT fk_products_category 
FOREIGN KEY (category_id) REFERENCES categories(category_id) ON DELETE SET NULL;

-- Option 2: If you want to rename 'categories' to 'product_categories'
-- RENAME TABLE categories TO product_categories;
