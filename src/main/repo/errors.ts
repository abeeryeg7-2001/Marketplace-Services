import type { FieldErrorInfo } from '@shared/types'

/** Thrown by repositories for input the user can fix. `code` values are i18n keys. */
export class ValidationError extends Error {
  constructor(public fields: FieldErrorInfo[]) {
    super(fields.map((f) => `${f.field}: ${f.code}`).join('; '))
    this.name = 'ValidationError'
  }
}

/** Thrown for a known, user-facing failure with an i18n key. */
export class UserError extends Error {
  constructor(public code: string, message?: string) {
    super(message ?? code)
    this.name = 'UserError'
  }
}
