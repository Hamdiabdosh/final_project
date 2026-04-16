const bcrypt = require('bcryptjs');

const saltRounds = 10;

/**
 * Hashes a plain text password.
 * @param {string} password The plain text password.
 * @returns {Promise<string>} The hashed password.
 */
const hashPassword = async (password) => {
  const salt = await bcrypt.genSalt(saltRounds);
  return bcrypt.hash(password, salt);
};

/**
 * Compares a plain text password with a hash.
 * @param {string} password The plain text password.
 * @param {string} hash The hashed password to compare against.
 * @returns {Promise<boolean>} True if the passwords match, false otherwise.
 */
const comparePassword = (password, hash) => {
  return bcrypt.compare(password, hash);
};

module.exports = {
  hashPassword,
  comparePassword,
};
