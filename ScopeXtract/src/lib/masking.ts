export interface MaskResult {
  maskedText: string;
  replacements: Array<{ type: string; count: number }>;
}

const RULES: Array<{ type: string; re: RegExp; placeholder: string }> = [
  { type: "email", re: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, placeholder: "[EMAIL_REDACTED]" },
  { type: "phone", re: /(?:\+?\d{1,3}[\s-]?)?(?:\(?\d{3,5}\)?[\s-]?)?\d{3,5}[\s-]?\d{4}\b/g, placeholder: "[PHONE_REDACTED]" },
  { type: "api_key", re: /\b(?:sk-|gsk_|AIza)[A-Za-z0-9_\-]{16,}\b/g, placeholder: "[API_KEY_REDACTED]" },
  { type: "url_token", re: /([?&](?:token|key|secret|auth)=)[^&\s]+/gi, placeholder: "$1[SECRET_REDACTED]" },
];

export function maskSensitiveData(input: string): MaskResult {
  let maskedText = input;
  const replacements: Array<{ type: string; count: number }> = [];

  for (const { type, re, placeholder } of RULES) {
    const matches = maskedText.match(re);
    if (matches?.length) {
      replacements.push({ type, count: matches.length });
      maskedText = maskedText.replace(re, placeholder);
    }
  }

  return { maskedText, replacements };
}