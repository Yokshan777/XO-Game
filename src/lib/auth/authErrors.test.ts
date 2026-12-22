import test from "node:test";
import assert from "node:assert/strict";
import { formatAuthError, parseRetryAfterSeconds } from "./authErrors";

test("extracts the remaining seconds from Supabase's email rate-limit error", () => {
  assert.equal(
    parseRetryAfterSeconds(
      "For security purposes, you can only request this after 47 seconds."
    ),
    47
  );
});

test("returns null for unrelated errors", () => {
  assert.equal(parseRetryAfterSeconds("Invalid login credentials"), null);
});

test("turns the email rate-limit error into an actionable message", () => {
  assert.deepEqual(
    formatAuthError(
      "For security purposes, you can only request this after 47 seconds."
    ),
    {
      message:
        "Too many email requests. Please wait 47 seconds before trying again.",
      retryAfterSeconds: 47,
    }
  );
});

test("explains that an unconfirmed email must be verified first", () => {
  const result = formatAuthError("Email not confirmed");
  assert.equal(result.retryAfterSeconds, null);
  assert.match(result.message, /Check your inbox/);
});

test("preserves unknown error messages", () => {
  assert.deepEqual(formatAuthError("Something unexpected happened"), {
    message: "Something unexpected happened",
    retryAfterSeconds: null,
  });
});
