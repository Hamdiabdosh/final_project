/**
 * Seed default product attributes for construction materials
 */
exports.seed = async function(knex) {
  // Clear existing data
  await knex('product_variant_attributes').del();
  await knex('product_variants').del();
  await knex('product_attribute_values').del();
  await knex('product_attributes').del();
  
  // Insert default attributes for construction materials
  const attributes = await knex('product_attributes').insert([
    // Unit Type - Most important for construction
    {
      name: 'unit_type',
      display_name: 'Unit Type',
      type: 'select',
      is_required: true,
      sort_order: 1,
      description: 'Unit of measurement (kg, meter, piece, etc.)'
    },
    // Size
    {
      name: 'size',
      display_name: 'Size',
      type: 'size',
      is_required: false,
      sort_order: 2,
      description: 'Size or dimension of the product'
    },
    // Color
    {
      name: 'color',
      display_name: 'Color',
      type: 'color',
      is_required: false,
      sort_order: 3,
      description: 'Color of the product'
    },
    // Brand
    {
      name: 'brand',
      display_name: 'Brand',
      type: 'select',
      is_required: false,
      sort_order: 4,
      description: 'Brand manufacturer'
    },
    // Grade/Quality
    {
      name: 'grade',
      display_name: 'Grade/Quality',
      type: 'select',
      is_required: false,
      sort_order: 5,
      description: 'Quality grade of the product'
    },
    // Material
    {
      name: 'material',
      display_name: 'Material',
      type: 'select',
      is_required: false,
      sort_order: 6,
      description: 'Material composition'
    },
    // Thickness
    {
      name: 'thickness',
      display_name: 'Thickness',
      type: 'size',
      is_required: false,
      sort_order: 7,
      description: 'Thickness of the product'
    },
    // Length
    {
      name: 'length',
      display_name: 'Length',
      type: 'size',
      is_required: false,
      sort_order: 8,
      description: 'Length of the product'
    },
    // Weight
    {
      name: 'weight',
      display_name: 'Weight',
      type: 'size',
      is_required: false,
      sort_order: 9,
      description: 'Weight of the product'
    }
  ]).returning('*');
  
  // Get attribute IDs
  const unitTypeAttr = attributes.find(a => a.name === 'unit_type');
  const colorAttr = attributes.find(a => a.name === 'color');
  const gradeAttr = attributes.find(a => a.name === 'grade');
  const brandAttr = attributes.find(a => a.name === 'brand');
  const materialAttr = attributes.find(a => a.name === 'material');
  
  // Insert default unit type values
  await knex('product_attribute_values').insert([
    // Unit Types - most common for construction
    { attribute_id: unitTypeAttr.attribute_id, value: 'piece', display_value: 'Piece (pcs)', sort_order: 1 },
    { attribute_id: unitTypeAttr.attribute_id, value: 'kg', display_value: 'Kilogram (kg)', sort_order: 2 },
    { attribute_id: unitTypeAttr.attribute_id, value: 'quintal', display_value: 'Quintal (100kg)', sort_order: 3 },
    { attribute_id: unitTypeAttr.attribute_id, value: 'ton', display_value: 'Ton', sort_order: 4 },
    { attribute_id: unitTypeAttr.attribute_id, value: 'meter', display_value: 'Meter (m)', sort_order: 5 },
    { attribute_id: unitTypeAttr.attribute_id, value: 'liter', display_value: 'Liter (L)', sort_order: 6 },
    { attribute_id: unitTypeAttr.attribute_id, value: 'box', display_value: 'Box', sort_order: 7 },
    { attribute_id: unitTypeAttr.attribute_id, value: 'carton', display_value: 'Carton', sort_order: 8 },
    { attribute_id: unitTypeAttr.attribute_id, value: 'pack', display_value: 'Pack', sort_order: 9 },
    { attribute_id: unitTypeAttr.attribute_id, value: 'roll', display_value: 'Roll', sort_order: 10 },
    { attribute_id: unitTypeAttr.attribute_id, value: 'bag', display_value: 'Bag', sort_order: 11 },
    { attribute_id: unitTypeAttr.attribute_id, value: 'sheet', display_value: 'Sheet', sort_order: 12 },
    { attribute_id: unitTypeAttr.attribute_id, value: 'set', display_value: 'Set', sort_order: 13 },
    { attribute_id: unitTypeAttr.attribute_id, value: 'pair', display_value: 'Pair', sort_order: 14 },
    { attribute_id: unitTypeAttr.attribute_id, value: 'bundle', display_value: 'Bundle', sort_order: 15 },
    
    // Color values
    { attribute_id: colorAttr.attribute_id, value: 'white', display_value: 'White', color_code: '#FFFFFF', sort_order: 1 },
    { attribute_id: colorAttr.attribute_id, value: 'black', display_value: 'Black', color_code: '#000000', sort_order: 2 },
    { attribute_id: colorAttr.attribute_id, value: 'gray', display_value: 'Gray', color_code: '#808080', sort_order: 3 },
    { attribute_id: colorAttr.attribute_id, value: 'red', display_value: 'Red', color_code: '#FF0000', sort_order: 4 },
    { attribute_id: colorAttr.attribute_id, value: 'blue', display_value: 'Blue', color_code: '#0000FF', sort_order: 5 },
    { attribute_id: colorAttr.attribute_id, value: 'green', display_value: 'Green', color_code: '#008000', sort_order: 6 },
    { attribute_id: colorAttr.attribute_id, value: 'yellow', display_value: 'Yellow', color_code: '#FFFF00', sort_order: 7 },
    { attribute_id: colorAttr.attribute_id, value: 'brown', display_value: 'Brown', color_code: '#A52A2A', sort_order: 8 },
    { attribute_id: colorAttr.attribute_id, value: 'orange', display_value: 'Orange', color_code: '#FFA500', sort_order: 9 },
    { attribute_id: colorAttr.attribute_id, value: 'beige', display_value: 'Beige', color_code: '#F5F5DC', sort_order: 10 },
    { attribute_id: colorAttr.attribute_id, value: 'silver', display_value: 'Silver', color_code: '#C0C0C0', sort_order: 11 },
    { attribute_id: colorAttr.attribute_id, value: 'gold', display_value: 'Gold', color_code: '#FFD700', sort_order: 12 },
    { attribute_id: colorAttr.attribute_id, value: 'navy', display_value: 'Navy', color_code: '#000080', sort_order: 13 },
    { attribute_id: colorAttr.attribute_id, value: 'maroon', display_value: 'Maroon', color_code: '#800000', sort_order: 14 },
    
    // Grade/Quality values
    { attribute_id: gradeAttr.attribute_id, value: 'premium', display_value: 'Premium', sort_order: 1 },
    { attribute_id: gradeAttr.attribute_id, value: 'grade_a', display_value: 'Grade A', sort_order: 2 },
    { attribute_id: gradeAttr.attribute_id, value: 'grade_b', display_value: 'Grade B', sort_order: 3 },
    { attribute_id: gradeAttr.attribute_id, value: 'standard', display_value: 'Standard', sort_order: 4 },
    { attribute_id: gradeAttr.attribute_id, value: 'economy', display_value: 'Economy', sort_order: 5 },
    { attribute_id: gradeAttr.attribute_id, value: 'commercial', display_value: 'Commercial', sort_order: 6 },
    
    // Material values (common construction materials)
    { attribute_id: materialAttr.attribute_id, value: 'steel', display_value: 'Steel', sort_order: 1 },
    { attribute_id: materialAttr.attribute_id, value: 'aluminum', display_value: 'Aluminum', sort_order: 2 },
    { attribute_id: materialAttr.attribute_id, value: 'copper', display_value: 'Copper', sort_order: 3 },
    { attribute_id: materialAttr.attribute_id, value: 'plastic', display_value: 'Plastic', sort_order: 4 },
    { attribute_id: materialAttr.attribute_id, value: 'pvc', display_value: 'PVC', sort_order: 5 },
    { attribute_id: materialAttr.attribute_id, value: 'wood', display_value: 'Wood', sort_order: 6 },
    { attribute_id: materialAttr.attribute_id, value: 'glass', display_value: 'Glass', sort_order: 7 },
    { attribute_id: materialAttr.attribute_id, value: 'concrete', display_value: 'Concrete', sort_order: 8 },
    { attribute_id: materialAttr.attribute_id, value: 'cement', display_value: 'Cement', sort_order: 9 },
    { attribute_id: materialAttr.attribute_id, value: 'ceramic', display_value: 'Ceramic', sort_order: 10 },
    { attribute_id: materialAttr.attribute_id, value: 'marble', display_value: 'Marble', sort_order: 11 },
    { attribute_id: materialAttr.attribute_id, value: 'granite', display_value: 'Granite', sort_order: 12 },
    { attribute_id: materialAttr.attribute_id, value: 'iron', display_value: 'Iron', sort_order: 13 },
    { attribute_id: materialAttr.attribute_id, value: 'rubber', display_value: 'Rubber', sort_order: 14 }
  ]);
  
  console.log('Product attributes seeded successfully!');
};
