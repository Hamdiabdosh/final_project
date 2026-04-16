const jwt = require('jsonwebtoken');

const verifyToken = (req, res, next) => {
  console.log('verifyToken called');
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Access denied. No token provided.' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded; // Attach user payload (id, role) to the request
    console.log('Token verified:', decoded);
    next();
  } catch (ex) {
    console.log('Token verification failed:', ex.message);
    res.status(400).json({ message: 'Invalid token.' });
  }
};

module.exports = {
  verifyToken,
};
