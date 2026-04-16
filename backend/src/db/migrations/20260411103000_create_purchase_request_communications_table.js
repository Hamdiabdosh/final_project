/**
 * Supplier communication log for purchase requests.
 * Keeps proof of contact attempts and supplier responses across channels.
 */
exports.up = async function(knex) {
  const hasTable = await knex.schema.hasTable('purchase_request_communications');
  if (hasTable) return;

  await knex.schema.createTable('purchase_request_communications', (table) => {
    table.increments('communication_id').primary();
    table.integer('purchase_request_id').notNullable();
    table.string('channel', 30).notNullable(); // email | whatsapp | sms | telegram
    table.string('subject', 255).nullable();
    table.text('message').notNullable();
    table.string('supplier_contact', 255).nullable();
    table.integer('sent_by').nullable();
    table.timestamp('sent_at').defaultTo(knex.fn.now());
    table.string('status', 30).notNullable().defaultTo('sent');
    table.text('supplier_reply').nullable();
    table.timestamp('reply_at').nullable();
    table.text('metadata').nullable();
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());
  });

  await knex.raw('CREATE INDEX idx_pr_comms_pr_id ON purchase_request_communications(purchase_request_id)').catch(() => null);
  await knex.raw('CREATE INDEX idx_pr_comms_channel ON purchase_request_communications(channel)').catch(() => null);
  await knex.raw('CREATE INDEX idx_pr_comms_sent_at ON purchase_request_communications(sent_at)').catch(() => null);
};

exports.down = async function(knex) {
  const hasTable = await knex.schema.hasTable('purchase_request_communications');
  if (!hasTable) return;
  await knex.schema.dropTable('purchase_request_communications');
};
