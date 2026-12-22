const RETRY_AFTER_PATTERN = /after (\d+)\s*seconds?/i;

export interface FormattedAuthError {
  message: string;
  retryAfterSeconds: number | null;
}

/**
 * Supabase Auth rate-limits email sends and returns messages such as
 * "For security purposes, you can only request this after 47 seconds."
 * Extract the remaining cooldown so the UI can count it down instead of
 * letting the user hammer the form and stay rate-limited.
 */
export function parseRetryAfterSeconds(message: string): number | null {
  const match = message.match(RETRY_AFTER_PATTERN);
  if (!match) {
    return null;
  }

  const seconds = Number(match[1]);
  return Number.isFinite(seconds) && seconds > 0 ? seconds : null;
}

export function formatAuthError(message: string): FormattedAuthError {
  const retryAfterSeconds = parseRetryAfterSeconds(message);

  if (retryAfterSeconds !== null) {
    return {
      message: `Too many email requests. Please wait ${retryAfterSeconds} seconds before trying again.`,
      retryAfterSeconds,
    };
  }

  if (/email not confirmed/i.test(message)) {
    return {
      message:
        "Your email is not confirmed yet. Check your inbox for the confirmation link.",
      retryAfterSeconds: null,
    };
  }

  if (/invalid login credentials/i.test(message)) {
    return {
      message:
        "Invalid email or password. If you just signed up, confirm your email first.",
      retryAfterSeconds: null,
    };
  }

  return { message, retryAfterSeconds: null };
}
