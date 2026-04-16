-- Fix 3: Make retail_price and wholesale_price nullable in products table
-- This allows products to have only retail OR only wholesale pricing
-- Run this SQL in your MySQL database (phpMyAdmin or MySQL Workbench)

ALTER TABLE products 
MODIFY retail_price DECIMAL(10, 2) NULL;

ALTER TABLE products 
MODIFY wholesale_price DECIMAL(10, 2) NULL;
