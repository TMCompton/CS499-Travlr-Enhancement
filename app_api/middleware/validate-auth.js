const AppError = require('../utils/app-error');

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateString(value, name, minLength, maxLength) {
  if (typeof value !== 'string') {
    throw new AppError(`${name} is required`, 400, 'VALIDATION_ERROR');
  }
  const trimmed = value.trim();
  if (trimmed.length < minLength || trimmed.length > maxLength) {
    throw new AppError(
      `${name} must be between ${minLength} and ${maxLength} characters`,
      400,
      'VALIDATION_ERROR'
    );
  }
  return trimmed;
}

const validateLogin = (req, res, next) => {
  try {
    const email = validateString(req.body?.email, 'Email', 3, 254).toLowerCase();
    const password = validateString(req.body?.password, 'Password', 1, 128);
    if (!emailPattern.test(email)) {
      throw new AppError('A valid email is required', 400, 'VALIDATION_ERROR');
    }
    req.body.email = email;
    req.body.password = password;
    next();
  } catch (error) {
    next(error);
  }
};

const validateRegister = (req, res, next) => {
  try {
    const name = validateString(req.body?.name, 'Name', 2, 100);
    const email = validateString(req.body?.email, 'Email', 3, 254).toLowerCase();
    const password = validateString(req.body?.password, 'Password', 12, 128);
    if (!emailPattern.test(email)) {
      throw new AppError('A valid email is required', 400, 'VALIDATION_ERROR');
    }
    req.body = { name, email, password };
    next();
  } catch (error) {
    next(error);
  }
};

module.exports = { validateLogin, validateRegister };
