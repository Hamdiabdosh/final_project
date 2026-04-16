/**
 * Add missing branch index on purchase_requests for faster branch filtering.
 */
exports.up = async function(knex) {
  const hasTable = await knex.schema.hasTable('purchase_requests');
  if (!hasTable) return;
  await knex.raw('CREATE INDEX idx_purchase_requests_branch_id ON purchase_requests(branch_id)').catch(() => null);
};

exports.down = async function(knex) {
  const hasTable = await knex.schema.hasTable('purchase_requests');
  if (!hasTable) return;
  await knex.raw('DROP INDEX idx_purchase_requests_branch_id ON purchase_requests').catch(() => null);
};

