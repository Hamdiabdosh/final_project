-- ============================================================
-- STEP 1: Create variant_stock table
-- ============================================================
-- Database: sami_general_trading
-- This allows tracking stock per variant per branch
-- Example: Metal Rod 10mm has 50pcs, 12mm has 30pcs

USE sami_general_trading;

CREATE TABLE IF NOT EXISTS variant_stock (
  variant_stock_id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  variant_id INT UNSIGNED NOT NULL,
  branch_id INT UNSIGNED NOT NULL,
  stock_quantity INT NOT NULL DEFAULT 0,
  low_threshold INT NOT NULL DEFAULT 10,
  retail_max_quantity INT NOT NULL DEFAULT 0,
  wholesale_max_quantity INT NOT NULL DEFAULT 0,
  updated_at DATETIME DEFAULT NULL,
  
  FOREIGN KEY (variant_id) REFERENCES product_variants(variant_id) ON DELETE CASCADE,
  FOREIGN KEY (branch_id) REFERENCES branches(branch_id) ON DELETE CASCADE,
  
  INDEX idx_variant_id (variant_id),
  INDEX idx_branch_id (branch_id),
  UNIQUE KEY unique_variant_branch (variant_id, branch_id)
);

-- Verify the table was created
SHOW CREATE TABLE variant_stock;
