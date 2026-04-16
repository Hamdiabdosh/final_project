const db = require('../config/database');

const getAllBranches = async (req, res) => {
  try {
    const branches = await db('branches')
      .select(
        'branch_id',
        'name',
        'location',
        'phone',
        'status',
        'created_by',
        'updated_by',
        'created_at',
        'updated_at'
      )
      .orderBy('branch_id', 'desc');

    res.json({ success: true, data: branches });
  } catch (error) {
    console.error('Get branches error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

const createBranch = async (req, res) => {
  try {
    const { name, location, phone, status } = req.body;
    const userId = req.user?.users_id || req.user?.id || null;

    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: 'Branch name is required' });
    }

    const payload = {
      name: name.trim(),
      location: location ? String(location).trim() : null,
      phone: phone ? String(phone).trim() : null,
      status: status || 'active',
      created_by: userId,
      updated_by: userId,
      created_at: db.fn.now(),
      updated_at: db.fn.now(),
    };

    let insertedId;
    try {
      const insertResult = await db('branches').insert(payload);
      insertedId = Array.isArray(insertResult) ? insertResult[0] : insertResult;
    } catch (insertError) {
      // Backward-compatible fallback for schemas where branch_id is PK but not AUTO_INCREMENT.
      if (insertError.code === 'ER_NO_DEFAULT_FOR_FIELD') {
        const maxBranch = await db('branches').max('branch_id as maxId').first();
        const newBranchId = (maxBranch?.maxId || 0) + 1;
        const insertResult = await db('branches').insert({ branch_id: newBranchId, ...payload });
        insertedId = Array.isArray(insertResult) ? insertResult[0] : newBranchId;
      } else {
        throw insertError;
      }
    }

    const created = await db('branches')
      .where({ branch_id: insertedId })
      .first();

    res.status(201).json({ success: true, message: 'Branch created successfully', data: created });
  } catch (error) {
    console.error('Create branch error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

const updateBranch = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, location, phone, status } = req.body;
    const userId = req.user?.users_id || req.user?.id || null;

    const existing = await db('branches').where({ branch_id: id }).first();
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Branch not found' });
    }

    if (name !== undefined && !String(name).trim()) {
      return res.status(400).json({ success: false, message: 'Branch name cannot be empty' });
    }

    await db('branches')
      .where({ branch_id: id })
      .update({
        name: name !== undefined ? String(name).trim() : existing.name,
        location: location !== undefined ? (location ? String(location).trim() : null) : existing.location,
        phone: phone !== undefined ? (phone ? String(phone).trim() : null) : existing.phone,
        status: status || existing.status,
        updated_by: userId,
        updated_at: db.fn.now(),
      });

    const updated = await db('branches').where({ branch_id: id }).first();
    res.json({ success: true, message: 'Branch updated successfully', data: updated });
  } catch (error) {
    console.error('Update branch error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

const toggleBranchStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user?.users_id || req.user?.id || null;

    const existing = await db('branches').where({ branch_id: id }).first();
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Branch not found' });
    }

    const newStatus = existing.status === 'active' ? 'inactive' : 'active';
    await db('branches')
      .where({ branch_id: id })
      .update({
        status: newStatus,
        updated_by: userId,
        updated_at: db.fn.now(),
      });

    res.json({ success: true, message: 'Branch status updated successfully', status: newStatus });
  } catch (error) {
    console.error('Toggle branch status error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

const deleteBranch = async (req, res) => {
  try {
    const { id } = req.params;

    const existing = await db('branches').where({ branch_id: id }).first();
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Branch not found' });
    }

    const linkedUsers = await db('users').where({ branch_id: id }).count('* as total').first();
    const usersCount = Number(linkedUsers?.total || 0);

    if (usersCount > 0) {
      return res.status(409).json({
        success: false,
        message: `Cannot delete branch. ${usersCount} users are still assigned to it.`,
      });
    }

    await db('branches').where({ branch_id: id }).del();
    res.json({ success: true, message: 'Branch deleted successfully' });
  } catch (error) {
    console.error('Delete branch error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

module.exports = {
  getAllBranches,
  createBranch,
  updateBranch,
  toggleBranchStatus,
  deleteBranch,
};
