/**
 * Global Search Controller
 * Provides unified search across all ERP entities
 */

const db = require('../config/database');

const searchEntities = async (req, res) => {
  try {
    const { q, type, limit = 20 } = req.query;
    const searchQuery = q?.toString().trim();
    
    if (!searchQuery || searchQuery.length < 2) {
      return res.json({ 
        success: true, 
        data: [],
        message: 'Search query must be at least 2 characters'
      });
    }

    const searchTerm = `%${searchQuery}%`;
    const results = {
      purchase_requests: [],
      suppliers: [],
      products: [],
      customers: [],
      employees: [],
    };

    // Search Purchase Requests
    if (!type || type === 'purchase_requests') {
      const prs = await db('purchase_requests as pr')
        .select(
          'pr.purchase_request_id',
          'pr.request_number',
          'pr.status',
          'pr.total_amount',
          'pr.created_at',
          'pr.supplier_name',
          'b.name as branch_name'
        )
        .leftJoin('branches as b', 'pr.branch_id', 'b.branch_id')
        .where(function() {
          this.where('pr.request_number', 'like', searchTerm)
            .orWhere('pr.supplier_name', 'like', searchTerm)
            .orWhere('pr.notes', 'like', searchTerm)
        })
        .limit(parseInt(limit));
      results.purchase_requests = prs;
    }

    // Search Suppliers
    if (!type || type === 'suppliers') {
      const suppliers = await db('suppliers')
        .select('supplier_id', 'name', 'email', 'phone', 'tin_number', 'is_active')
        .where(function() {
          this.where('name', 'like', searchTerm)
            .orWhere('email', 'like', searchTerm)
            .orWhere('phone', 'like', searchTerm)
            .orWhere('tin_number', 'like', searchTerm)
        })
        .limit(parseInt(limit));
      results.suppliers = suppliers.map(s => ({ ...s, status: s.is_active ? 'active' : 'inactive' }));
    }

    // Search Products
    if (!type || type === 'products') {
      const products = await db('products')
        .select('product_id', 'name', 'sku', 'category', 'unit_price', 'is_active')
        .where(function() {
          this.where('name', 'like', searchTerm)
            .orWhere('sku', 'like', searchTerm)
            .orWhere('category', 'like', searchTerm)
        })
        .limit(parseInt(limit));
      results.products = products.map(p => ({ ...p, status: p.is_active ? 'active' : 'inactive' }));
    }

    // Search Customers
    if (!type || type === 'customers') {
      const customers = await db('customers')
        .select('customer_id', 'name', 'email', 'phone', 'customer_type', 'created_at')
        .where(function() {
          this.where('name', 'like', searchTerm)
            .orWhere('email', 'like', searchTerm)
            .orWhere('phone', 'like', searchTerm)
        })
        .limit(parseInt(limit));
      results.customers = customers;
    }

    // Search Employees (Users)
    if (!type || type === 'employees') {
      const employees = await db('users')
        .select('users_id', 'username', 'email', 'role', 'status')
        .where('role', '!=', 'admin')
        .where(function() {
          this.where('username', 'like', searchTerm)
            .orWhere('email', 'like', searchTerm)
        })
        .limit(parseInt(limit));
      results.employees = employees;
    }

    // Calculate total results
    const totalResults = 
      results.purchase_requests.length +
      results.suppliers.length +
      results.products.length +
      results.customers.length +
      results.employees.length;

    return res.json({
      success: true,
      data: results,
      summary: {
        total: totalResults,
        purchase_requests: results.purchase_requests.length,
        suppliers: results.suppliers.length,
        products: results.products.length,
        customers: results.customers.length,
        employees: results.employees.length,
      },
      query: searchQuery,
    });
  } catch (error) {
    console.error('Search error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

// Quick search for autocomplete
const quickSearch = async (req, res) => {
  try {
    const { q, limit = 5 } = req.query;
    const searchQuery = q?.toString().trim();
    
    if (!searchQuery || searchQuery.length < 1) {
      return res.json({ success: true, data: [] });
    }

    const searchTerm = `%${searchQuery}%`;
    const results = [];

    // Search purchase requests (most relevant)
    const prs = await db('purchase_requests')
      .select('purchase_request_id', 'request_number', 'status', 'total_amount')
      .where('request_number', 'like', searchTerm)
      .limit(parseInt(limit));
    
    prs.forEach(pr => {
      results.push({
        type: 'purchase_request',
        id: pr.purchase_request_id,
        label: pr.request_number,
        sublabel: `ETB ${Number(pr.total_amount || 0).toLocaleString()}`,
        status: pr.status,
      });
    });

    // Search suppliers
    const suppliers = await db('suppliers')
      .select('supplier_id', 'name', 'phone')
      .where('name', 'like', searchTerm)
      .limit(parseInt(limit));
    
    suppliers.forEach(s => {
      results.push({
        type: 'supplier',
        id: s.supplier_id,
        label: s.name,
        sublabel: s.phone || '',
      });
    });

    // Search products
    const products = await db('products')
      .select('product_id', 'name', 'sku')
      .where('name', 'like', searchTerm)
      .limit(parseInt(limit));
    
    products.forEach(p => {
      results.push({
        type: 'product',
        id: p.product_id,
        label: p.name,
        sublabel: p.sku || '',
      });
    });

    return res.json({
      success: true,
      data: results.slice(0, 10),
    });
  } catch (error) {
    console.error('Quick search error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

module.exports = {
  searchEntities,
  quickSearch,
};