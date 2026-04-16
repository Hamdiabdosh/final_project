-- Add tax and discount columns to sales table
-- Tax: 15% VAT
-- Discount: Default 10%, above this requires manager approval

ALTER TABLE sales 
ADD COLUMN subtotal DECIMAL(12,2) DEFAULT 0 AFTER total_amount,
ADD COLUMN tax_percentage DECIMAL(5,2) DEFAULT 15.00 AFTER subtotal,
ADD COLUMN tax_amount DECIMAL(12,2) DEFAULT 0 AFTER tax_percentage,
ADD COLUMN discount_percentage DECIMAL(5,2) DEFAULT 0 AFTER tax_amount,
ADD COLUMN discount_amount DECIMAL(12,2) DEFAULT 0 AFTER discount_percentage,
ADD COLUMN discount_approved_by INT UNSIGNED NULL AFTER discount_amount,
ADD COLUMN discount_approved_at DATETIME NULL AFTER discount_approved_by,
ADD COLUMN discount_requested INT UNSIGNED NULL AFTER discount_approved_at,
ADD COLUMN discount_requested_at DATETIME NULL AFTER discount_requested,
ADD COLUMN discount_status ENUM('none', 'pending', 'approved', 'rejected') DEFAULT 'none' AFTER discount_requested_at,
ADD COLUMN branch_id INT UNSIGNED NULL AFTER discount_status;

-- Add foreign keys
ALTER TABLE sales 
ADD FOREIGN KEY (discount_approved_by) REFERENCES users(user_id) ON DELETE SET NULL,
ADD FOREIGN KEY (discount_requested) REFERENCES users(user_id) ON DELETE SET NULL,
ADD FOREIGN KEY (branch_id) REFERENCES branches(branch_id) ON DELETE SET NULL;

-- Add indexes for faster queries
CREATE INDEX idx_sales_discount_status ON sales(discount_status);
CREATE INDEX idx_sales_branch_id ON sales(branch_id);
