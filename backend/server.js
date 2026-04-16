// Load environment variables
require('dotenv').config();

// Import dependencies
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const path = require('path');
const multer = require('multer');
const apiLimiter = require('./src/middleware/rateLimiter');
const { xssProtection, securityHeaders } = require('./src/middleware/securityMiddleware');

// Import routes
const authRoutes = require('./src/routes/auth');
const userRoutes = require('./src/routes/users');
const productRoutes = require('./src/routes/products');
const expenseRoutes = require('./src/routes/expenses');
const salesRoutes = require('./src/routes/sales');
const ideaRoutes = require('./src/routes/ideas');
const ideaCategoryRoutes = require('./src/routes/ideaCategories');
const purchaseRequestRoutes = require('./src/routes/purchaseRequests');
const stockReceiptRoutes = require('./src/routes/stockReceipts');
const notificationRoutes = require('./src/routes/notifications');
const supplierRoutes = require('./src/routes/suppliers');
const branchRoutes = require('./src/routes/branches');
const permissionRoutes = require('./src/routes/permissions');
const productAttributeRoutes = require('./src/routes/productAttributes');
const variantRoutes = require('./src/routes/variants');
const inventoryRoutes = require('./src/routes/inventory');
const customerRoutes = require('./src/routes/customers');
const auditRoutes = require('./src/routes/audit');
const searchRoutes = require('./src/routes/search');
const reportRoutes = require('./src/routes/reports');

// Import database
const db = require('./src/config/database');

// Initialize Express app
const app = express();
const http = require('http');
const { Server } = require('socket.io');

// Create HTTP server
const server = http.createServer(app);

// Initialize Socket.io
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

// Socket.io connection handling
io.on('connection', (socket) => {
  console.log('🔌 Client connected:', socket.id);

  // Join room based on user role
  socket.on('join_role', (role) => {
    socket.join(`role_${role}`);
    console.log(`Socket ${socket.id} joined role room: role_${role}`);
  });

  // Join room based on user ID for personal notifications
  socket.on('join_user', (userId) => {
    socket.join(`user_${userId}`);
    console.log(`Socket ${socket.id} joined user room: user_${userId}`);
  });

  // Handle disconnect
  socket.on('disconnect', () => {
    console.log('🔌 Client disconnected:', socket.id);
  });
});

// Make io accessible to routes
app.set('io', io);

// Apply middleware
app.use(
  helmet({
    // Allow frontend (different origin during dev) to load /uploads images
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
); // Helps secure your apps by setting various HTTP headers
app.use(cors()); // Enable Cross-Origin Resource Sharing
app.use(express.json({ limit: '10mb' })); // To parse JSON bodies with increased limit for images
app.use(express.urlencoded({ extended: true, limit: '10mb' })); // To parse URL-encoded bodies with increased limit

// Serve uploaded files
app.use(
  '/uploads',
  express.static(path.join(__dirname, 'uploads'), {
    setHeaders: (res) => {
      res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
      res.setHeader('Access-Control-Allow-Origin', '*');
    },
  })
);

// Apply the rate limiting middleware to all API requests
app.use('/api/', apiLimiter);

// Apply security headers
app.use(securityHeaders);

// Apply XSS protection
app.use(xssProtection);

// Test database connection
const testConnection = async () => {
  try {
    await db.raw('SELECT 1');
    console.log('✅ Database connected successfully');
  } catch (error) {
    console.error('❌ Database connection failed:', error.message);
    process.exit(1);
  }
};

// Define API routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/products', productRoutes);
app.use('/api/expenses', expenseRoutes);
app.use('/api/sales', salesRoutes);
app.use('/api/ideas', ideaRoutes);
app.use('/api/idea-categories', ideaCategoryRoutes);
app.use('/api/purchase-requests', purchaseRequestRoutes);
app.use('/api/stock-receipts', stockReceiptRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/suppliers', supplierRoutes);
app.use('/api/branches', branchRoutes);
app.use('/api/permissions', permissionRoutes);
app.use('/api/product-attributes', productAttributeRoutes);
app.use('/api/variants', variantRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/audit', auditRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/reports', reportRoutes);

// Multer-specific error handler to avoid generic 500 responses
app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    return res.status(400).json({
      success: false,
      message: `Upload error: ${err.message}`,
      field: err.field || null,
      code: err.code || null,
    });
  }
  if (err && err.message && err.message.includes('Only image files are allowed')) {
    return res.status(400).json({
      success: false,
      message: err.message,
    });
  }
  return next(err);
});

// Simple route for testing
app.get('/', (req, res) => {
  res.send('BizHub Backend is running!');
});

// Define the port
const PORT = process.env.PORT || 5000;

// Start the server
const startServer = async () => {
  await testConnection();
  server.listen(PORT, () => {
    console.log(`🚀 Server is running on port ${PORT}`);
    console.log(`🔌 Socket.io is ready for connections`);
  });
};

startServer();

// Set the main entry point in package.json
const fs = require('fs');
const packageJsonPath = './package.json';
const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
packageJson.main = 'server.js';
fs.writeFileSync(packageJsonPath, JSON.stringify(packageJson, null, 2));
