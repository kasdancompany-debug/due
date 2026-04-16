export type AuthActionResult =
  | { ok: true }
  | { ok: false; error: string }
  | { ok: true; needsEmailConfirmation: true };

export function isEmailConfirmation(
  s: AuthActionResult | undefined,
): s is { ok: true; needsEmailConfirmation: true } {
  return Boolean(
    s &&
      "needsEmailConfirmation" in s &&
      s.needsEmailConfirmation === true,
  );
}
