-- Add customer type columns to sales table for Tax Invoice System
ALTER TABLE sales 
ADD COLUMN customer_type VARCHAR(20) DEFAULT 'walkin' AFTER customer_id,
ADD COLUMN customer_name VARCHAR(255) NULL AFTER customer_type,
ADD COLUMN customer_tin VARCHAR(50) NULL AFTER customer_name;
