const knex = require('../config/database');

const normalizeMovementQuantity = (movementType, quantity) => {
  const signMap = {
    purchase: 1,
    return: 1,
    adjustment_in: 1,
    transfer_in: 1,
    sale: -1,
    damage: -1,
    expired: -1,
    adjustment_out: -1,
    transfer_out: -1
  };
  const sign = signMap[movementType];
  const absQty = Math.abs(Number(quantity));
  if (!sign || !Number.isFinite(absQty) || absQty <= 0) return null;
  return absQty * sign;
};

// Get all inventory movements with joins
const getInventoryMovements = async (req, res) => {
  try {
    const { branch_id, movement_type, date_from, date_to, product_id, variant_id } = req.query;

    let query = knex('inventory_movements')
      .select(
        'inventory_movements.*',
        'branches.name as branch_name',
        'products.name as product_name',
        'product_variants.sku as variant_sku',
        'product_variants.sku as variant_name',
        'users.username as user_name'
      )
      .leftJoin('branches', 'inventory_movements.branch_id', 'branches.branch_id')
      .leftJoin('products', 'inventory_movements.product_id', 'products.product_id')
      .leftJoin('product_variants', 'inventory_movements.variant_id', 'product_variants.variant_id')
      .leftJoin('users', 'inventory_movements.created_by', 'users.users_id')
      .orderBy('inventory_movements.created_at', 'desc');

    // Apply filters
    if (branch_id) {
      query = query.where('inventory_movements.branch_id', branch_id);
    }
    if (movement_type) {
      query = query.where('inventory_movements.movement_type', movement_type);
    }
    if (product_id) {
      query = query.where('inventory_movements.product_id', product_id);
    }
    if (variant_id) {
      query = query.where('inventory_movements.variant_id', variant_id);
    }
    if (date_from) {
      query = query.where('inventory_movements.created_at', '>=', date_from);
    }
    if (date_to) {
      query = query.where('inventory_movements.created_at', '<=', date_to + ' 23:59:59');
    }

    const movements = await query;

    res.json({
      success: true,
      data: movements
    });
  } catch (error) {
    console.error('Error fetching inventory movements:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch inventory movements',
      error: error.message
    });
  }
};

// Get single movement
const getInventoryMovement = async (req, res) => {
  try {
    const { id } = req.params;

    const movement = await knex('inventory_movements')
      .select(
        'inventory_movements.*',
        'branches.name as branch_name',
        'products.name as product_name',
        'product_variants.sku as variant_name',
        'users.username as user_name'
      )
      .leftJoin('branches', 'inventory_movements.branch_id', 'branches.branch_id')
      .leftJoin('products', 'inventory_movements.product_id', 'products.product_id')
      .leftJoin('product_variants', 'inventory_movements.variant_id', 'product_variants.variant_id')
      .leftJoin('users', 'inventory_movements.created_by', 'users.users_id')
      .where('inventory_movements.movement_id', id)
      .first();

    if (!movement) {
      return res.status(404).json({
        success: false,
        message: 'Movement not found'
      });
    }

    res.json({
      success: true,
      data: movement
    });
  } catch (error) {
    console.error('Error fetching inventory movement:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch inventory movement',
      error: error.message
    });
  }
};

// Create inventory movement
const createInventoryMovement = async (req, res) => {
  try {
    const {
      product_id,
      variant_id,
      branch_id,
      movement_type,
      quantity,
      reference_type,
      reference_id,
      notes,
      unit_cost
    } = req.body;

    const user_id = req.user?.user_id || 1;

    const normalizedQuantity = normalizeMovementQuantity(movement_type, quantity);
    if (normalizedQuantity == null) {
      return res.status(400).json({
        success: false,
        message: 'Invalid movement type or quantity.'
      });
    }

    let normalizedUnitCost = null;
    if (unit_cost !== undefined && unit_cost !== null && unit_cost !== '') {
      const parsed = Number(unit_cost);
      if (!Number.isFinite(parsed) || parsed < 0) {
        return res.status(400).json({
          success: false,
          message: 'Invalid unit_cost.'
        });
      }
      normalizedUnitCost = parsed;
    }

    const [movementId] = await knex('inventory_movements').insert({
      product_id,
      variant_id,
      branch_id,
      movement_type,
      quantity: normalizedQuantity,
      reference_type,
      reference_id,
      notes,
      created_by: user_id,
      created_at: knex.fn.now(),
      unit_cost: normalizedUnitCost
    });

    const movement = await knex('inventory_movements')
      .where('movement_id', movementId)
      .first();

    res.status(201).json({
      success: true,
      data: movement,
      message: 'Inventory movement created successfully'
    });
  } catch (error) {
    console.error('Error creating inventory movement:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create inventory movement',
      error: error.message
    });
  }
};

// Get movement statistics
const getMovementStats = async (req, res) => {
  try {
    const { branch_id, date_from, date_to } = req.query;

    let query = knex('inventory_movements');
    let statsQuery = knex('inventory_movements')
      .select(
        knex.raw(`
          SUM(CASE 
            WHEN movement_type IN ('purchase', 'return', 'adjustment_in', 'transfer_in') 
            THEN quantity 
            ELSE 0 
          END) as total_stock_in
        `),
        knex.raw(`
          SUM(CASE 
            WHEN movement_type IN ('sale', 'adjustment_out', 'transfer_out', 'damage', 'expired') 
            THEN ABS(quantity) 
            ELSE 0 
          END) as total_stock_out
        `),
        knex.raw('COUNT(*) as total_movements')
      );

    if (branch_id) {
      query = query.where('branch_id', branch_id);
      statsQuery = statsQuery.where('branch_id', branch_id);
    }
    if (date_from) {
      query = query.where('created_at', '>=', date_from);
      statsQuery = statsQuery.where('created_at', '>=', date_from);
    }
    if (date_to) {
      query = query.where('created_at', '<=', date_to + ' 23:59:59');
      statsQuery = statsQuery.where('created_at', '<=', date_to + ' 23:59:59');
    }

    const stats = await statsQuery.first();

    res.json({
      success: true,
      data: {
        total_stock_in: parseInt(stats.total_stock_in) || 0,
        total_stock_out: parseInt(stats.total_stock_out) || 0,
        total_movements: parseInt(stats.total_movements) || 0,
        net_movement: (parseInt(stats.total_stock_in) || 0) - (parseInt(stats.total_stock_out) || 0)
      }
    });
  } catch (error) {
    console.error('Error fetching movement stats:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch movement statistics',
      error: error.message
    });
  }
};

module.exports = {
  getInventoryMovements,
  getInventoryMovement,
  createInventoryMovement,
  getMovementStats
};
