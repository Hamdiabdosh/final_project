exports.up = async function(knex) {
  try {
    const columns = await knex.raw('DESCRIBE purchase_requests');
    const columnNames = columns[0].map(col => col.Field);
    
    if (!columnNames.includes('budget_approved')) {
      console.log('Adding budget_approved column');
      await knex.raw('ALTER TABLE `purchase_requests` ADD COLUMN `budget_approved` TINYINT(1) DEFAULT NULL');
    } else {
      console.log('budget_approved already exists');
    }
    
    if (!columnNames.includes('budget_set_by')) {
      console.log('Adding budget_set_by column');
      await knex.raw('ALTER TABLE `purchase_requests` ADD COLUMN `budget_set_by` VARCHAR(50) DEFAULT NULL');
    } else {
      console.log('budget_set_by already exists');
    }
  } catch (error) {
    console.log('Error checking/adding columns:', error.message);
  }
};

exports.down = async function(knex) {
  try {
    await knex.raw('ALTER TABLE `purchase_requests` DROP COLUMN IF EXISTS `budget_approved`');
    await knex.raw('ALTER TABLE `purchase_requests` DROP COLUMN IF EXISTS `budget_set_by`');
    console.log('Dropped budget columns');
  } catch (error) {
    console.log('Could not drop columns:', error.message);
  }
};