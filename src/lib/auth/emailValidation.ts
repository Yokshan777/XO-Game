const EMAIL_REGEX = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;

const DISPOSABLE_OR_INVALID_DOMAINS = new Set([
  "example.com",
  "example.org",
  "example.net",
  "test.com",
  "invalid.com",
  "localhost",
  "mailinator.com",
  "guerrillamail.com",
  "tempmail.com",
  "temp-mail.org",
  "10minutemail.com",
  "throwawaymail.com",
  "yopmail.com",
  "trashmail.com",
  "sharklasers.com",
  "getnada.com",
  "fakeinbox.com",
  "dispostable.com",
]);

export interface EmailValidationResult {
  valid: boolean;
  normalized: string;
  error: string | null;
}

export function validateEmailAddress(rawEmail: string): EmailValidationResult {
  const normalized = rawEmail.trim().toLowerCase();

  if (!normalized) {
    return {
      valid: false,
      normalized,
      error: "Email address is required.",
    };
  }

  if (normalized.length > 254 || !EMAIL_REGEX.test(normalized)) {
    return {
      valid: false,
      normalized,
      error: "Please enter a valid email address.",
    };
  }

  const atIndex = normalized.lastIndexOf("@");
  const domain = normalized.slice(atIndex + 1);
  const tld = domain.split(".").pop() ?? "";

  if (!domain || tld.length < 2 || DISPOSABLE_OR_INVALID_DOMAINS.has(domain)) {
    return {
      valid: false,
      normalized,
      error: "Please use a valid, non-disposable email domain.",
    };
  }

  return {
    valid: true,
    normalized,
    error: null,
  };
}
