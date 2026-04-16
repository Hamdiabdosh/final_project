const mysql = require('mysql2/promise');

async function addSampleCategories() {
  const connection = await mysql.createConnection({
    host: '127.0.0.1',
    port: 3306,
    user: 'root',
    password: '1234',
    database: 'sami_general_trading',
    multipleStatements: true
  });

  try {
    // Get existing categories
    const [existing] = await connection.execute('SELECT category_id, name, parent_id FROM categories');
    console.log('Existing categories:', existing.length);

    // Check if we already have main categories
    const hasConstruction = existing.some(c => c.name === 'Construction Materials');
    const hasElectrical = existing.some(c => c.name === 'Electrical');
    const hasPlumbing = existing.some(c => c.name === 'Plumbing');

    if (hasConstruction && hasElectrical && hasPlumbing) {
      console.log('ℹ️  Main categories already exist');
    } else {
      // Insert main parent categories first (ignore duplicates)
      const mainCategories = [
        { name: 'Construction Materials', desc: 'Building and construction materials', order: 1 },
        { name: 'Electrical', desc: 'Electrical supplies', order: 2 },
        { name: 'Plumbing', desc: 'Plumbing supplies', order: 3 },
        { name: 'Tools', desc: 'Hand and power tools', order: 4 },
        { name: 'Safety Equipment', desc: 'Personal protective equipment', order: 5 }
      ];

      for (const cat of mainCategories) {
        try {
          await connection.execute(
            'INSERT IGNORE INTO categories (name, description, sort_order) VALUES (?, ?, ?)',
            [cat.name, cat.desc, cat.order]
          );
        } catch (e) {
          // Ignore duplicates
        }
      }
      console.log('✅ Main categories added');
    }

    // Get updated list with IDs
    const [allCats] = await connection.execute('SELECT category_id, name, parent_id FROM categories ORDER BY category_id');
    
    // Create name to ID map
    const nameToId = {};
    allCats.forEach(c => nameToId[c.name] = c.category_id);

    // Now add subcategories with proper parent IDs
    const subcategories = [
      // Metals under Construction
      { name: 'Steel Rods', parent: 'Metals', desc: 'Steel reinforcement rods', order: 1 },
      { name: 'Iron Sheets', parent: 'Metals', desc: 'Corrugated iron sheets', order: 2 },
      { name: 'Steel Pipes', parent: 'Metals', desc: 'Steel water and gas pipes', order: 3 },
      { name: 'Aluminum', parent: 'Metals', desc: 'Aluminum products', order: 4 },
      
      // Cement under Construction
      { name: 'Portland Cement', parent: 'Cement', desc: 'OPC cement', order: 1 },
      { name: 'White Cement', parent: 'Cement', desc: 'White Portland cement', order: 2 },
      
      // Sand & Gravel
      { name: 'River Sand', parent: 'Sand & Gravel', desc: 'Clean river sand', order: 1 },
      { name: 'Crushed Stone', parent: 'Sand & Gravel', desc: 'Crushed aggregate', order: 2 },
      
      // Electrical subcategories
      { name: 'Wiring', parent: 'Electrical', desc: 'Electrical wires and cables', order: 1 },
      { name: 'Switches', parent: 'Electrical', desc: 'Light switches and sockets', order: 2 },
      { name: 'Circuit Breakers', parent: 'Electrical', desc: 'MCB and fuse boxes', order: 3 },
      { name: 'LED Lights', parent: 'Electrical', desc: 'LED bulbs and tubes', order: 4 },
      
      // Plumbing subcategories
      { name: 'PVC Pipes', parent: 'Plumbing', desc: 'PVC water pipes', order: 1 },
      { name: 'Fittings', parent: 'Plumbing', desc: 'Pipe fittings', order: 2 },
      { name: 'Valves', parent: 'Plumbing', desc: 'Water valves', order: 3 },
      { name: 'Water Tanks', parent: 'Plumbing', desc: 'Storage tanks', order: 4 },
      
      // Tools subcategories
      { name: 'Hand Tools', parent: 'Tools', desc: 'Hammers, screwdrivers', order: 1 },
      { name: 'Power Tools', parent: 'Tools', desc: 'Drills, saws', order: 2 },
      { name: 'Measuring Tools', parent: 'Tools', desc: 'Tape measures', order: 3 },
      
      // Safety subcategories
      { name: 'Helmets', parent: 'Safety Equipment', desc: 'Safety helmets', order: 1 },
      { name: 'Gloves', parent: 'Safety Equipment', desc: 'Work gloves', order: 2 },
      { name: 'Safety Boots', parent: 'Safety Equipment', desc: 'Safety shoes', order: 3 },
      { name: 'Vests', parent: 'Safety Equipment', desc: 'Hi-vis vests', order: 4 }
    ];

    // Insert subcategories
    for (const sub of subcategories) {
      const parentId = nameToId[sub.parent];
      if (parentId) {
        try {
          await connection.execute(
            'INSERT IGNORE INTO categories (name, parent_id, description, sort_order) VALUES (?, ?, ?, ?)',
            [sub.name, parentId, sub.desc, sub.order]
          );
        } catch (e) {
          // Ignore duplicates
        }
      }
    }
    console.log('✅ Subcategories added');

    // Show final hierarchy
    const [final] = await connection.execute(`
      SELECT c1.name as parent_name, c2.name as child_name, c2.category_id, c2.parent_id
      FROM categories c2
      LEFT JOIN categories c1 ON c2.parent_id = c1.category_id
      ORDER BY c1.category_id, c2.sort_order
    `);

    console.log('\n📁 Category Hierarchy:');
    console.log('='.repeat(50));
    
    let lastParent = null;
    final.forEach(r => {
      if (r.parent_id === null) {
        if (lastParent !== null) console.log('');
        console.log(`📁 ${r.child_name}`);
        lastParent = r.category_id;
      } else {
        console.log(`  └─ ${r.child_name}`);
      }
    });

    console.log(`\n✅ Total categories: ${final.length + 1}`);
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await connection.end();
  }
}

addSampleCategories();
