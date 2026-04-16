-- Add tax fields to purchase_requests table
ALTER TABLE purchase_requests 
ADD COLUMN tax_type ENUM('VAT', 'TOT', 'NONE') DEFAULT 'NONE' AFTER total_amount,
ADD COLUMN tax_amount DECIMAL(15, 2) DEFAULT 0 AFTER tax_type,
ADD COLUMN grand_total DECIMAL(15, 2) DEFAULT 0 AFTER tax_amount;

-- Add tax_type to suppliers if not exists (it should already exist from Task 2)
-- ALTER TABLE suppliers ADD COLUMN tax_type ENUM('VAT', 'TOT', 'NONE') DEFAULT 'NONE' AFTER address;

-- Verify the columns were added
DESCRIBE purchase_requests;
