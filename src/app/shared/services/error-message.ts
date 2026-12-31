import { HttpErrorResponse } from '@angular/common/http';

/** The text to show to the user for a failed API request. */
export function errorMessage(error: HttpErrorResponse): string {
  const body = error.error;

  if (typeof body === 'string' && body.trim()) {
    return body;
  }

  if (body && typeof body === 'object') {
    for (const key of ['detail', 'message', 'title']) {
      if (typeof body[key] === 'string' && body[key]) {
        return body[key];
      }
    }
  }

  if (error.status === 0) {
    return "Langfella can't be reached. Check your connection and try again.";
  }

  return error.message || 'An unknown error occurred.';
}
