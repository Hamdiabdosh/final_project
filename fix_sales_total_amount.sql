-- Fix: Add total_amount column to sales table
ALTER TABLE sales ADD COLUMN total_amount DECIMAL(15, 2) DEFAULT 0 AFTER subtotal;

-- Update existing sales records to set total_amount = subtotal (where total_amount is 0)
UPDATE sales SET total_amount = subtotal WHERE total_amount = 0;

SELECT 'Sales table fixed: total_amount column added' AS result;
