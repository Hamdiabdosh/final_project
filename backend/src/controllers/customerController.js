const knex = require('../config/database');

// Get all customers
const getAllCustomers = async (req, res) => {
  try {
    const { search, type, is_vip, page = 1, limit = 50 } = req.query;
    
    let query = knex('customers')
      .whereNull('deleted_at')
      .orderBy('created_at', 'desc');
    
    if (search) {
      query = query.where(function() {
        this.where('name', 'like', `%${search}%`)
          .orWhere('phone', 'like', `%${search}%`)
          .orWhere('email', 'like', `%${search}%`)
          .orWhere('tin_number', 'like', `%${search}%`);
      });
    }
    
    if (type) {
      query = query.where('type', type);
    }
    
    if (is_vip !== undefined) {
      query = query.where('is_vip', is_vip === 'true');
    }
    
    const offset = (page - 1) * limit;
    const customers = await query.clone().limit(limit).offset(offset);
    const [{ count }] = await query.clone().count('customer_id as count');
    
    res.json({
      customers,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: parseInt(count),
        pages: Math.ceil(count / limit)
      }
    });
  } catch (error) {
    console.error('Error fetching customers:', error);
    res.status(500).json({ error: 'Failed to fetch customers' });
  }
};

// Get single customer by ID
const getCustomerById = async (req, res) => {
  try {
    const { id } = req.params;
    const customer = await knex('customers')
      .where('customer_id', id)
      .whereNull('deleted_at')
      .first();
    
    if (!customer) {
      return res.status(404).json({ error: 'Customer not found' });
    }
    
    // Get sales history for this customer
    const sales = await knex('sales')
      .select('sales.*', 'users.username as user_name')
      .leftJoin('users', 'sales.user_id', 'users.users_id')
      .where('sales.customer_id', id)
      .whereNull('sales.deleted_at')
      .orderBy('sales.sale_date', 'desc')
      .limit(10);
    
    // Get total sales amount
    const [{ total }] = await knex('sales')
      .where('customer_id', id)
      .whereNull('deleted_at')
      .sum('total_amount as total');
    
    res.json({
      ...customer,
      sales_history: sales,
      total_purchases: total || 0
    });
  } catch (error) {
    console.error('Error fetching customer:', error);
    res.status(500).json({ error: 'Failed to fetch customer' });
  }
};

// Create new customer
const createCustomer = async (req, res) => {
  try {
    const { name, type, phone, email, address, tin_number, is_vip, notes } = req.body;
    
    if (!name) {
      return res.status(400).json({ error: 'Customer name is required' });
    }
    
    const [customerId] = await knex('customers').insert({
      name,
      type: type || 'individual',
      phone,
      email,
      address,
      tin_number,
      is_vip: is_vip || false,
      notes
    });
    
    const customer = await knex('customers')
      .where('customer_id', customerId)
      .first();
    
    res.status(201).json(customer);
  } catch (error) {
    console.error('Error creating customer:', error);
    res.status(500).json({ error: 'Failed to create customer' });
  }
};

// Update customer
const updateCustomer = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, type, phone, email, address, tin_number, is_vip, notes } = req.body;
    
    const existing = await knex('customers')
      .where('customer_id', id)
      .whereNull('deleted_at')
      .first();
    
    if (!existing) {
      return res.status(404).json({ error: 'Customer not found' });
    }
    
    await knex('customers')
      .where('customer_id', id)
      .update({
        name: name || existing.name,
        type: type || existing.type,
        phone: phone !== undefined ? phone : existing.phone,
        email: email !== undefined ? email : existing.email,
        address: address !== undefined ? address : existing.address,
        tin_number: tin_number !== undefined ? tin_number : existing.tin_number,
        is_vip: is_vip !== undefined ? is_vip : existing.is_vip,
        notes: notes !== undefined ? notes : existing.notes,
        updated_at: knex.fn.now()
      });
    
    const customer = await knex('customers')
      .where('customer_id', id)
      .first();
    
    res.json(customer);
  } catch (error) {
    console.error('Error updating customer:', error);
    res.status(500).json({ error: 'Failed to update customer' });
  }
};

// Delete customer (soft delete)
const deleteCustomer = async (req, res) => {
  try {
    const { id } = req.params;
    
    const existing = await knex('customers')
      .where('customer_id', id)
      .whereNull('deleted_at')
      .first();
    
    if (!existing) {
      return res.status(404).json({ error: 'Customer not found' });
    }
    
    await knex('customers')
      .where('customer_id', id)
      .update({
        deleted_at: knex.fn.now()
      });
    
    res.json({ message: 'Customer deleted successfully' });
  } catch (error) {
    console.error('Error deleting customer:', error);
    res.status(500).json({ error: 'Failed to delete customer' });
  }
};

// Get customer dropdown list (for sales page)
const getCustomerDropdown = async (req, res) => {
  try {
    const { search, is_vip } = req.query;
    
    let query = knex('customers')
      .select('customer_id', 'name', 'type', 'phone', 'tin_number', 'is_vip')
      .whereNull('deleted_at')
      .orderBy('is_vip', 'desc')
      .orderBy('name', 'asc')
      .limit(50);
    
    if (search) {
      query = query.where(function() {
        this.where('name', 'like', `%${search}%`)
          .orWhere('phone', 'like', `%${search}%`)
          .orWhere('tin_number', 'like', `%${search}%`);
      });
    }
    
    if (is_vip === 'true') {
      query = query.where('is_vip', true);
    }
    
    const customers = await query;
    res.json(customers);
  } catch (error) {
    console.error('Error fetching customer dropdown:', error);
    res.status(500).json({ error: 'Failed to fetch customers' });
  }
};

// Get VIP customers
const getVIPCustomers = async (req, res) => {
  try {
    const customers = await knex('customers')
      .select('customers.*')
      .select(knex.raw(`
        (SELECT SUM(sales.total_amount) 
         FROM sales 
         WHERE sales.customer_id = customers.customer_id 
         AND sales.deleted_at IS NULL) as total_purchases
      `))
      .where('customers.is_vip', true)
      .whereNull('customers.deleted_at')
      .orderBy('total_purchases', 'desc')
      .limit(20);
    
    res.json(customers);
  } catch (error) {
    console.error('Error fetching VIP customers:', error);
    res.status(500).json({ error: 'Failed to fetch VIP customers' });
  }
};

// Get government customers
const getGovernmentCustomers = async (req, res) => {
  try {
    const customers = await knex('customers')
      .select('customers.*')
      .select(knex.raw(`
        (SELECT SUM(sales.total_amount) 
         FROM sales 
         WHERE sales.customer_id = customers.customer_id 
         AND sales.deleted_at IS NULL) as total_purchases
      `))
      .where('customers.type', 'government')
      .whereNull('customers.deleted_at')
      .orderBy('total_purchases', 'desc');
    
    res.json(customers);
  } catch (error) {
    console.error('Error fetching government customers:', error);
    res.status(500).json({ error: 'Failed to fetch government customers' });
  }
};

// Get top buyers (by total purchase amount)
const getTopBuyers = async (req, res) => {
  try {
    const { limit = 10 } = req.query;
    const customers = await knex('customers')
      .select('customers.*')
      .select(knex.raw(`
        (SELECT SUM(sales.total_amount) 
         FROM sales 
         WHERE sales.customer_id = customers.customer_id 
         AND sales.deleted_at IS NULL) as total_purchases
      `))
      .whereNot('customers.customer_id', 1) // Exclude Walk-in customer
      .whereNull('customers.deleted_at')
      .whereNotNull(
        knex.raw(`
          (SELECT sales.sale_id 
           FROM sales 
           WHERE sales.customer_id = customers.customer_id 
           AND sales.deleted_at IS NULL LIMIT 1)
        `)
      )
      .orderBy('total_purchases', 'desc')
      .limit(parseInt(limit));
    
    res.json(customers);
  } catch (error) {
    console.error('Error fetching top buyers:', error);
    res.status(500).json({ error: 'Failed to fetch top buyers' });
  }
};

// Get customer statistics
const getCustomerStatistics = async (req, res) => {
  try {
    const totalCustomers = await knex('customers')
      .whereNull('deleted_at')
      .count('* as count')
      .first();

    const individualCount = await knex('customers')
      .where('type', 'individual')
      .whereNull('deleted_at')
      .count('* as count')
      .first();

    const companyCount = await knex('customers')
      .where('type', 'company')
      .whereNull('deleted_at')
      .count('* as count')
      .first();

    const governmentCount = await knex('customers')
      .where('type', 'government')
      .whereNull('deleted_at')
      .count('* as count')
      .first();

    const vipCount = await knex('customers')
      .where('is_vip', true)
      .whereNull('deleted_at')
      .count('* as count')
      .first();

    // Get total revenue from registered customers (excluding walk-in)
    const totalRevenue = await knex('sales')
      .whereNot('customer_id', 1)
      .whereNull('deleted_at')
      .sum('total_amount as total')
      .first();

    res.json({
      totalCustomers: totalCustomers?.count || 0,
      individual: individualCount?.count || 0,
      companies: companyCount?.count || 0,
      government: governmentCount?.count || 0,
      vip: vipCount?.count || 0,
      totalRevenue: totalRevenue?.total || 0
    });
  } catch (error) {
    console.error('Error fetching customer statistics:', error);
    res.status(500).json({ error: 'Failed to fetch customer statistics' });
  }
};

module.exports = {
  getAllCustomers,
  getCustomerById,
  createCustomer,
  updateCustomer,
  deleteCustomer,
  getCustomerDropdown,
  getVIPCustomers,
  getGovernmentCustomers,
  getTopBuyers,
  getCustomerStatistics
};
