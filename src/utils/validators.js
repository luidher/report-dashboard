export function validateRequired(value, fieldName) {
  if (!value || (typeof value === 'string' && !value.trim())) {
    return `${fieldName} es requerido`;
  }
  return null;
}

export function validateHours(hours) {
  const num = Number(hours);
  if (isNaN(num) || num < 0) return 'Las horas no pueden ser negativas';
  if (num > 24) return 'Las horas no pueden exceder 24 por registro';
  if (num === 0) return 'Las horas deben ser mayores a 0';
  return null;
}

export function validateQuantity(quantity) {
  const num = Number(quantity);
  if (isNaN(num) || num <= 0) return 'La cantidad debe ser mayor a 0';
  return null;
}

export function validateDates(startDate, endDate) {
  if (!startDate) return 'La fecha de inicio es requerida';
  if (!endDate) return 'La fecha de fin es requerida';
  if (new Date(startDate) > new Date(endDate)) {
    return 'La fecha de inicio no puede ser posterior a la fecha de fin';
  }
  return null;
}

export function validateEmail(email) {
  if (!email || !email.trim()) return 'El email es requerido';
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!re.test(email)) return 'El email no es válido';
  return null;
}

export function validatePassword(password) {
  if (!password) return 'La contraseña es requerida';
  if (password.length < 6) return 'La contraseña debe tener al menos 6 caracteres';
  return null;
}

export function validateForm(fields) {
  const errors = {};
  let hasErrors = false;

  for (const [key, { value, validators }] of Object.entries(fields)) {
    for (const validator of validators) {
      const error = validator(value);
      if (error) {
        errors[key] = error;
        hasErrors = true;
        break;
      }
    }
  }

  return { errors, hasErrors };
}
