import type { ApiResponse } from '../../types';

export const duplicateEmailMessage = 'อีเมลนี้ถูกใช้งานแล้ว กรุณาใช้อีเมลอื่น';
const genericRegistrationErrorMessage = 'สมัครสมาชิกไม่สำเร็จ กรุณาตรวจสอบข้อมูลแล้วลองอีกครั้ง';

export function getRegistrationSuccessMessage(response: ApiResponse<unknown>): string {
  if (!response.success) throw new Error(response.message || 'สมัครสมาชิกไม่สำเร็จ');
  return response.message || 'ระบบได้รับคำขอสมัครสมาชิกแล้ว';
}

export function getRegistrationErrorMessage(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'response' in error) {
    const response = error.response;
    if (typeof response === 'object' && response !== null && 'data' in response) {
      const data = response.data;
      if (typeof data === 'object' && data !== null) {
        if ('code' in data && data.code === 'EMAIL_ALREADY_EXISTS') return duplicateEmailMessage;
      }
    }
  }
  return genericRegistrationErrorMessage;
}
