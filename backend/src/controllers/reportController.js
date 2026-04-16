const knex = require('../config/database');

/**
 * GET /api/reports/summary?from=YYYY-MM-DD&to=YYYY-MM-DD
 * Aggregates revenue (sales) and expenses for the dashboard.
 */
const getSummary = async (req, res) => {
  try {
    const { from, to } = req.query;
    if (!from || !to) {
      return res.status(400).json({
        success: false,
        message: 'Query params "from" and "to" are required (YYYY-MM-DD).',
      });
    }

    const fromStart = `${from} 00:00:00`;
    const toEnd = `${to} 23:59:59`;

    const salesRow = await knex('sales')
      .whereNull('deleted_at')
      .whereBetween('sale_date', [fromStart, toEnd])
      .select(knex.raw('SUM(COALESCE(total_amount, 0)) as total'))
      .first();

    const revenue = Number(salesRow?.total ?? 0) || 0;

    const expenseRow = await knex('expenses')
      .where({ is_active: true })
      .whereBetween('date', [from, to])
      .select(knex.raw('SUM(COALESCE(amount, 0)) as total'))
      .first();

    const expenses = Number(expenseRow?.total ?? 0) || 0;
    const profit = revenue - expenses;

    return res.json({
      success: true,
      revenue,
      expenses,
      profit,
      from,
      to,
    });
  } catch (error) {
    console.error('Report summary error:', error);
    return res.status(500).json({ success: false, message: 'Failed to build report summary.' });
  }
};

module.exports = {
  getSummary,
};
