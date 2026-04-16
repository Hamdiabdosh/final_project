-- Create missing tables for product variants

-- Create product_variant_attributes table
CREATE TABLE IF NOT EXISTS product_variant_attributes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  variant_id INT NOT NULL,
  attribute_id INT NOT NULL,
  value_id INT,
  custom_value VARCHAR(255),
  FOREIGN KEY (variant_id) REFERENCES product_variants(variant_id) ON DELETE CASCADE,
  FOREIGN KEY (attribute_id) REFERENCES product_attributes(attribute_id) ON DELETE CASCADE,
  FOREIGN KEY (value_id) REFERENCES product_attribute_values(value_id) ON DELETE SET NULL
);

-- Create product_attributes table if not exists
CREATE TABLE IF NOT EXISTS product_attributes (
  attribute_id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  display_name VARCHAR(100) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create product_attribute_values table if not exists
CREATE TABLE IF NOT EXISTS product_attribute_values (
  value_id INT AUTO_INCREMENT PRIMARY KEY,
  attribute_id INT NOT NULL,
  value VARCHAR(100) NOT NULL,
  FOREIGN KEY (attribute_id) REFERENCES product_attributes(attribute_id) ON DELETE CASCADE,
  UNIQUE KEY unique_attribute_value (attribute_id, value)
);

SELECT 'Tables created successfully!' as message;
