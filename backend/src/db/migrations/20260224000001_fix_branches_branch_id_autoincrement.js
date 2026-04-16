exports.up = async function (knex) {
  const hasBranches = await knex.schema.hasTable('branches');
  if (!hasBranches) return;

  // Ensure branch_id can auto-generate for inserts.
  try {
    await knex.raw(`
      ALTER TABLE branches
      MODIFY COLUMN branch_id INT NOT NULL AUTO_INCREMENT
    `);
  } catch (error) {
    const message = String(error?.sqlMessage || error?.message || '');
    // Legacy DBs may already have foreign keys that prevent this alter.
    // Skip instead of blocking all later migrations.
    if (message.includes('Cannot change column') || message.includes('foreign key constraint')) {
      return;
    }
    throw error;
  }
};

exports.down = async function (knex) {
  const hasBranches = await knex.schema.hasTable('branches');
  if (!hasBranches) return;

  try {
    await knex.raw(`
      ALTER TABLE branches
      MODIFY COLUMN branch_id INT NOT NULL
    `);
  } catch (error) {
    const message = String(error?.sqlMessage || error?.message || '');
    if (message.includes('Cannot change column') || message.includes('foreign key constraint')) {
      return;
    }
    throw error;
  }
};
