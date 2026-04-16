/**
 * Upgrade purchase flow to v2:
 * - richer statuses
 * - budget, tax, payment, logistics fields
 * - status history table
 * - supplier VAT registration support
 */

exports.up = async (knex) => {
  const hasPurchaseRequests = await knex.schema.hasTable('purchase_requests');
  if (!hasPurchaseRequests) return;

  const hasSuppliers = await knex.schema.hasTable('suppliers');

  // Expand purchase_requests status enum for the new lifecycle
  await knex.raw(`
    ALTER TABLE purchase_requests
    MODIFY COLUMN status ENUM(
      'pending',
      'verified',
      'approved',
      'negotiating',
      'po_created',
      'advance_paid',
      'awaiting_delivery',
      'delivered',
      'inspected',
      'reconciled',
      'final_payment',
      'purchasing',
      'ready_to_receive',
      'received',
      'closed',
      'denied',
      'cancelled'
    ) NOT NULL DEFAULT 'pending'
  `).catch(() => null);

  // Expand tax type enum to include EXEMPT
  await knex.raw(`
    ALTER TABLE purchase_requests
    MODIFY COLUMN tax_type ENUM('VAT','TOT','EXEMPT','NONE') DEFAULT 'NONE'
  `).catch(() => null);

  const addColumnIfMissing = async (table, column, alterFn) => {
    const exists = await knex.schema.hasColumn(table, column);
    if (!exists) {
      await knex.schema.alterTable(table, alterFn);
    }
  };

  await addColumnIfMissing('purchase_requests', 'approved_budget', (table) => {
    table.decimal('approved_budget', 15, 2).defaultTo(0);
  });
  await addColumnIfMissing('purchase_requests', 'negotiated_price', (table) => {
    table.decimal('negotiated_price', 15, 2).defaultTo(0);
  });
  await addColumnIfMissing('purchase_requests', 'variance_amount', (table) => {
    table.decimal('variance_amount', 15, 2).defaultTo(0);
  });
  await addColumnIfMissing('purchase_requests', 'tax_rate', (table) => {
    table.decimal('tax_rate', 8, 4).defaultTo(0);
  });
  await addColumnIfMissing('purchase_requests', 'withholding_tax', (table) => {
    table.decimal('withholding_tax', 15, 2).defaultTo(0);
  });
  await addColumnIfMissing('purchase_requests', 'transport_cost', (table) => {
    table.decimal('transport_cost', 15, 2).defaultTo(0);
  });
  await addColumnIfMissing('purchase_requests', 'loading_cost', (table) => {
    table.decimal('loading_cost', 15, 2).defaultTo(0);
  });
  await addColumnIfMissing('purchase_requests', 'other_cost', (table) => {
    table.decimal('other_cost', 15, 2).defaultTo(0);
  });
  await addColumnIfMissing('purchase_requests', 'advance_amount', (table) => {
    table.decimal('advance_amount', 15, 2).defaultTo(0);
  });
  await addColumnIfMissing('purchase_requests', 'remaining_balance', (table) => {
    table.decimal('remaining_balance', 15, 2).defaultTo(0);
  });
  await addColumnIfMissing('purchase_requests', 'po_number', (table) => {
    table.string('po_number', 60).nullable();
  });
  await addColumnIfMissing('purchase_requests', 'pay_number', (table) => {
    table.string('pay_number', 60).nullable();
  });
  await addColumnIfMissing('purchase_requests', 'grn_number', (table) => {
    table.string('grn_number', 60).nullable();
  });
  await addColumnIfMissing('purchase_requests', 'payment_reference_1', (table) => {
    table.string('payment_reference_1', 100).nullable();
  });
  await addColumnIfMissing('purchase_requests', 'payment_reference_2', (table) => {
    table.string('payment_reference_2', 100).nullable();
  });
  await addColumnIfMissing('purchase_requests', 'proforma_invoice_number', (table) => {
    table.string('proforma_invoice_number', 100).nullable();
  });
  await addColumnIfMissing('purchase_requests', 'proforma_invoice_date', (table) => {
    table.date('proforma_invoice_date').nullable();
  });
  await addColumnIfMissing('purchase_requests', 'final_invoice_number', (table) => {
    table.string('final_invoice_number', 100).nullable();
  });
  await addColumnIfMissing('purchase_requests', 'final_invoice_date', (table) => {
    table.date('final_invoice_date').nullable();
  });
  await addColumnIfMissing('purchase_requests', 'delivery_date', (table) => {
    table.dateTime('delivery_date').nullable();
  });
  await addColumnIfMissing('purchase_requests', 'delivery_note', (table) => {
    table.text('delivery_note').nullable();
  });
  await addColumnIfMissing('purchase_requests', 'closed_at', (table) => {
    table.timestamp('closed_at').nullable();
  });
  await addColumnIfMissing('purchase_requests', 'closed_by', (table) => {
    table.integer('closed_by').unsigned().nullable();
  });

  if (hasSuppliers) {
    const hasVatReg = await knex.schema.hasColumn('suppliers', 'vat_registration_number');
    if (!hasVatReg) {
      await knex.schema.alterTable('suppliers', (table) => {
        table.string('vat_registration_number', 100).nullable();
      });
    }
  }

  const hasHistory = await knex.schema.hasTable('purchase_request_status_history');
  if (!hasHistory) {
    await knex.schema.createTable('purchase_request_status_history', (table) => {
      table.increments('history_id').primary();
      table.integer('purchase_request_id').notNullable();
      table.string('from_status', 50).nullable();
      table.string('to_status', 50).notNullable();
      table.integer('changed_by').nullable();
      table.text('note').nullable();
      table.timestamp('changed_at').defaultTo(knex.fn.now());
    });
  }
};

exports.down = async () => {
  // Intentionally no-op to avoid destructive rollback in active environments.
};
