const db = require('../config/database');

const requirePermission = (permissionKey) => {
  return async (req, res, next) => {
    try {
      const userId = req.user?.users_id || req.user?.id;
      if (!userId) {
        return res.status(401).json({ message: 'Unauthorized' });
      }

      const row = await db('user_permissions as up')
        .join('permissions as p', 'up.permission_id', 'p.permission_id')
        .where('up.users_id', userId)
        .andWhere('p.permission_key', permissionKey)
        .first('up.user_permission_id');

      if (!row) {
        return res.status(403).json({ message: `Access forbidden. Missing permission: ${permissionKey}` });
      }

      return next();
    } catch (error) {
      console.error('Permission check error:', error);
      return res.status(500).json({ message: 'Internal server error.' });
    }
  };
};

module.exports = {
  requirePermission,
};
