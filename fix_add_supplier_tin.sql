-- Add tin_number column to suppliers table for Tax Invoice System
ALTER TABLE suppliers 
ADD COLUMN tin_number VARCHAR(50) NULL AFTER tax_type;
