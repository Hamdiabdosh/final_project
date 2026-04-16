
const isAdmin = (req, res, next) => {
  console.log('isAdmin check:', req.user);
  if (req.user && req.user.role === 'admin') {
    next();
  } else {
    res.status(403).json({ message: 'Access forbidden. requires admin role.' });
  }
};

module.exports = {
  isAdmin,
};
