/**
 * Validation Middleware
 * Provides request validation without external dependencies
 */

const validateFields = (obj, rules) => {
  const errors = [];
  
  for (const [field, rule] of Object.entries(rules)) {
    const value = obj[field];
    
    // Required check
    if (rule.required && (value === undefined || value === null || value === '')) {
      errors.push(`${field} is required`);
      continue;
    }
    
    // Skip other checks if value is empty and not required
    if (value === undefined || value === null || value === '') continue;
    
    // Type checks
    if (rule.type === 'number') {
      if (typeof value !== 'number' || isNaN(value)) {
        errors.push(`${field} must be a number`);
      }
    }
    
    if (rule.type === 'string') {
      if (typeof value !== 'string') {
        errors.push(`${field} must be a string`);
      } else if (rule.minLength && value.length < rule.minLength) {
        errors.push(`${field} must be at least ${rule.minLength} characters`);
      } else if (rule.maxLength && value.length > rule.maxLength) {
        errors.push(`${field} must be at most ${rule.maxLength} characters`);
      }
    }
    
    if (rule.type === 'array') {
      if (!Array.isArray(value)) {
        errors.push(`${field} must be an array`);
      } else if (rule.minLength && value.length < rule.minLength) {
        errors.push(`${field} must have at least ${rule.minLength} items`);
      }
    }
    
    if (rule.type === 'email' && rule.validateEmail) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(value)) {
        errors.push(`${field} must be a valid email`);
      }
    }
    
    if (rule.type === 'phone' && rule.validatePhone) {
      const phoneRegex = /^\+?[\d\s-]{10,}$/;
      if (!phoneRegex.test(value)) {
        errors.push(`${field} must be a valid phone number`);
      }
    }
    
    if (rule.enum && rule.enum.length > 0) {
      if (!rule.enum.includes(value)) {
        errors.push(`${field} must be one of: ${rule.enum.join(', ')}`);
      }
    }
  }
  
  return errors;
};

const validate = (rules) => {
  return (req, res, next) => {
    const errors = validateFields(req.body, rules);
    
    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors
      });
    }
    
    next();
  };
};

const validateQuery = (rules) => {
  return (req, res, next) => {
    const errors = validateFields(req.query, rules);
    
    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors
      });
    }
    
    next();
  };
};

// Common validation rules
const rules = {
  purchaseRequest: {
    supplier_id: { required: true, type: 'number' },
    branch_id: { required: true, type: 'number' },
    items: { required: true, type: 'array', minLength: 1 }
  },
  transfer: {
    source_branch_id: { required: true, type: 'number' },
    destination_branch_id: { required: true, type: 'number' },
    items: { required: true, type: 'array', minLength: 1 }
  },
  supplier: {
    name: { required: true, type: 'string', minLength: 2, maxLength: 255 },
    email: { validateEmail: true },
    phone: { validatePhone: true }
  }
};

module.exports = {
  validate,
  validateQuery,
  validateFields,
  rules
};
