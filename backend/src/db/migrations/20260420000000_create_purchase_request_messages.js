/**
 * Purchase Request Internal Chatter/Messages
 * Global discussion thread that follows PR through all stages
 */

exports.up = async function(knex) {
  // Check if table already exists
  const hasTable = await knex.schema.hasTable('purchase_request_messages');
  if (hasTable) return;

  await knex.schema.createTable('purchase_request_messages', (table) => {
    table.increments('message_id').primary();
    table.integer('purchase_request_id').notNullable();
    table.integer('user_id').notNullable();
    table.text('message').notNullable();
    table.string('attachment_url', 500).nullable();
    table.boolean('is_system_message').default(false);
    table.integer('parent_message_id').nullable().unsigned();
    table.string('message_type', 50).default('comment'); // comment, system_note, budget_change, status_change
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());
  });

  // Create indexes
  await knex.raw('CREATE INDEX idx_pr_messages_pr_id ON purchase_request_messages(purchase_request_id)').catch(() => null);
  await knex.raw('CREATE INDEX idx_pr_messages_user_id ON purchase_request_messages(user_id)').catch(() => null);
  await knex.raw('CREATE INDEX idx_pr_messages_created_at ON purchase_request_messages(created_at)').catch(() => null);
  
  // Add foreign key for self-reference (replies)
  await knex.raw(`
    ALTER TABLE purchase_request_messages 
    ADD CONSTRAINT fk_pr_messages_parent 
    FOREIGN KEY (parent_message_id) 
    REFERENCES purchase_request_messages(message_id) 
    ON DELETE SET NULL
  `).catch(() => null);
};

exports.down = async function(knex) {
  const hasTable = await knex.schema.hasTable('purchase_request_messages');
  if (!hasTable) return;
  
  await knex.schema.dropTable('purchase_request_messages');
};
