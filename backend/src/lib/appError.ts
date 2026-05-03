export type HttpErrorCode = 400 | 404 | 409 | 413 | 415;

export class AppError extends Error {
  readonly statusCode: HttpErrorCode;
  constructor(message: string, statusCode: HttpErrorCode) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
  }
}

export function isAppError(e: unknown): e is AppError {
  return e instanceof AppError;
}
