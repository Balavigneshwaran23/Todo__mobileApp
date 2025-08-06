export const validateEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

export const validatePassword = (password) => {
  // At least 6 characters, 1 uppercase, 1 lowercase, 1 number
  const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{6,}$/;
  return passwordRegex.test(password);
};

export const validateName = (name) => {
  return name && name.trim().length >= 2 && name.trim().length <= 50;
};

export const validateTodoTitle = (title) => {
  return title && title.trim().length >= 1 && title.trim().length <= 200;
};

export const validateTodoDescription = (description) => {
  return !description || description.length <= 1000;
};

export const getPasswordStrength = (password) => {
  let strength = 0;
  const checks = {
    length: password.length >= 8,
    lowercase: /[a-z]/.test(password),
    uppercase: /[A-Z]/.test(password),
    numbers: /\d/.test(password),
    symbols: /[^A-Za-z0-9]/.test(password),
  };

  strength = Object.values(checks).filter(Boolean).length;

  if (strength <= 2) return { score: strength, label: 'Weak', color: '#F44336' };
  if (strength <= 3) return { score: strength, label: 'Fair', color: '#FF9800' };
  if (strength <= 4) return { score: strength, label: 'Good', color: '#2196F3' };
  return { score: strength, label: 'Strong', color: '#4CAF50' };
};

export const getValidationErrors = (data) => {
  const errors = {};

  if (data.email !== undefined && !validateEmail(data.email)) {
    errors.email = 'Please enter a valid email address';
  }

  if (data.password !== undefined && !validatePassword(data.password)) {
    errors.password = 'Password must be at least 6 characters with uppercase, lowercase, and number';
  }

  if (data.name !== undefined && !validateName(data.name)) {
    errors.name = 'Name must be between 2 and 50 characters';
  }

  if (data.title !== undefined && !validateTodoTitle(data.title)) {
    errors.title = 'Title is required and must be less than 200 characters';
  }

  if (data.description !== undefined && !validateTodoDescription(data.description)) {
    errors.description = 'Description must be less than 1000 characters';
  }

  return errors;
};
