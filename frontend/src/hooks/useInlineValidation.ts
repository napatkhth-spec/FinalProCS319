import { useCallback, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { getInlineValidationError } from '../lib/form-validation';

type ValidatableControl = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
type ValidationErrors = Record<string, string>;

function errorId(field: string) {
  return `field-error-${field.replace(/[^a-zA-Z0-9_-]/g, '-')}`;
}

export function useInlineValidation() {
  const [errors, setErrors] = useState<ValidationErrors>({});
  const attemptedRef = useRef(false);

  const fieldProps = useCallback(
    (field: string, label: string) => ({
      name: field,
      'data-validation-field': field,
      'data-validation-label': label,
      'aria-invalid': Boolean(errors[field]),
      'aria-describedby': errors[field] ? errorId(field) : undefined,
    }),
    [errors],
  );

  const validateControl = useCallback((control: ValidatableControl) => {
    const field = control.dataset.validationField;
    const label = control.dataset.validationLabel;
    if (!field || !label) return;
    const message = getInlineValidationError(control, label);
    setErrors((current) => {
      if (current[field] === message) return current;
      const next = { ...current };
      if (message) next[field] = message;
      else delete next[field];
      return next;
    });
  }, []);

  const handleChange = useCallback(
    (event: ChangeEvent<ValidatableControl>) => {
      const field = event.currentTarget.dataset.validationField;
      if (attemptedRef.current || (field && errors[field])) validateControl(event.currentTarget);
    },
    [errors, validateControl],
  );

  const validateForm = useCallback(
    (form: HTMLFormElement) => {
      attemptedRef.current = true;
      const controls = Array.from(
        form.querySelectorAll<ValidatableControl>('[data-validation-field][data-validation-label]'),
      );
      const nextErrors: ValidationErrors = {};
      let firstInvalid: ValidatableControl | undefined;

      for (const control of controls) {
        const field = control.dataset.validationField;
        const label = control.dataset.validationLabel;
        if (!field || !label) continue;
        const message = getInlineValidationError(control, label);
        if (message) {
          nextErrors[field] = message;
          firstInvalid ??= control;
        }
      }

      setErrors(nextErrors);
      if (firstInvalid) {
        firstInvalid.focus();
        return false;
      }
      return true;
    },
    [],
  );

  const clearValidation = useCallback(() => {
    attemptedRef.current = false;
    setErrors({});
  }, []);

  return { errors, fieldProps, handleChange, validateForm, clearValidation, errorId };
}
