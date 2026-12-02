export interface ValidationStateLike {
  valueMissing: boolean;
  typeMismatch: boolean;
  patternMismatch: boolean;
  tooShort: boolean;
  tooLong: boolean;
  rangeUnderflow: boolean;
  rangeOverflow: boolean;
  stepMismatch: boolean;
  customError: boolean;
}

export interface ValidationControlLike {
  value: string;
  type?: string;
  required?: boolean;
  checked?: boolean;
  minLength?: number;
  maxLength?: number;
  min?: string;
  max?: string;
  validity: ValidationStateLike;
  validationMessage?: string;
  dataset?: { errorPattern?: string };
}

export function getInlineValidationError(
  control: ValidationControlLike,
  label: string,
): string | undefined {
  const value = control.value.trim();
  const isCheckbox = control.type === 'checkbox';

  if (control.required && (isCheckbox ? !control.checked : !value)) {
    const verb = ['select-one', 'select-multiple', 'checkbox'].includes(control.type ?? '') ? 'เลือก' : 'กรอก';
    return `กรุณา${verb}${label}`;
  }

  if (control.validity.customError) return control.validationMessage || `กรุณาตรวจสอบ${label}`;
  if (control.validity.typeMismatch && control.type === 'email') return 'กรุณากรอกอีเมลให้ถูกต้อง';
  if (control.validity.typeMismatch && control.type === 'url') return `กรุณากรอก${label}ให้ถูกต้อง`;
  if (control.validity.patternMismatch) {
    return control.dataset?.errorPattern || `กรุณากรอก${label}ให้ถูกต้อง`;
  }
  if (control.validity.tooShort && (control.minLength ?? 0) > 0) {
    return `กรุณากรอก${label}อย่างน้อย ${control.minLength} ตัวอักษร`;
  }
  if (control.validity.tooLong && (control.maxLength ?? 0) > 0) {
    return `กรุณากรอก${label}ไม่เกิน ${control.maxLength} ตัวอักษร`;
  }
  if (control.validity.rangeUnderflow && control.min) {
    return `กรุณากรอก${label}ไม่น้อยกว่า ${control.min}`;
  }
  if (control.validity.rangeOverflow && control.max) {
    return `กรุณากรอก${label}ไม่เกิน ${control.max}`;
  }
  if (control.validity.stepMismatch) return `กรุณากรอก${label}ให้ถูกต้อง`;
  return undefined;
}
