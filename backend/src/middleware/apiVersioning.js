/**
 * API Versioning Middleware
 * Handles /api/v1/ prefix and API version negotiation
 */

const API_VERSIONS = ['v1'];
const DEFAULT_VERSION = 'v1';

const apiVersioning = (req, res, next) => {
  // Extract version from URL: /api/v1/purchase-requests
  const path = req.path;
  const match = path.match(/^\/v(\d+)/);
  
  if (match) {
    req.apiVersion = `v${match[1]}`;
    req.versionNum = parseInt(match[1]);
  } else {
    req.apiVersion = DEFAULT_VERSION;
    req.versionNum = 1;
  }
  
  // Add version to response headers
  res.setHeader('X-API-Version', req.apiVersion);
  res.setHeader('X-API-Deprecated', 'false');
  
  next();
};

// Response wrapper for consistent API responses
const responseWrapper = (data, meta = {}) => {
  return {
    success: true,
    data,
    meta: {
      version: 'v1',
      timestamp: new Date().toISOString(),
      ...meta
    }
  };
};

const errorResponse = (message, code = 'ERROR', details = null) => {
  return {
    success: false,
    error: {
      code,
      message,
      ...(details && { details })
    },
    version: 'v1',
    timestamp: new Date().toISOString()
  };
};

module.exports = {
  apiVersioning,
  API_VERSIONS,
  DEFAULT_VERSION,
  responseWrapper,
  errorResponse
};
