const EMAIL_PATTERN = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;
const SENSITIVE_FIELD_PATTERN =
  /(["']?(?:password|passwd|pwd|token|access[_-]?token|refresh[_-]?token|id[_-]?token|secret|api[_-]?key|authorization|cookie|set-cookie)["']?\s*[:=]\s*)(?:"[^"]*"|'[^']*'|[^\s,;&]+)/gi;
const AUTH_HEADER_PATTERN = /\b(authorization\s*:\s*)(?:(?:bearer|basic)\s+)?[^\s,;]+/gi;
const COOKIE_HEADER_PATTERN = /\b(set-cookie|cookie)\s*:\s*[^\r\n]*/gi;
const SENSITIVE_QUERY_PATTERN =
  /([?&](?:password|token|access[_-]?token|refresh[_-]?token|secret|api[_-]?key)=)[^&#\s]*/gi;
const MAX_LOG_LENGTH = 8_000;

export function redactSensitiveText(value: string): string {
  return value
    .replace(AUTH_HEADER_PATTERN, "$1[REDACTED]")
    .replace(COOKIE_HEADER_PATTERN, "$1: [REDACTED]")
    .replace(SENSITIVE_FIELD_PATTERN, "$1[REDACTED]")
    .replace(SENSITIVE_QUERY_PATTERN, "$1[REDACTED]")
    .replace(EMAIL_PATTERN, "[REDACTED_EMAIL]")
    .slice(0, MAX_LOG_LENGTH);
}

export function describeErrorForLog(error: unknown): string {
  const parts: string[] = [];
  let current: unknown = error;

  for (let depth = 0; depth < 5 && current != null; depth++) {
    if (!(current instanceof Error)) {
      parts.push(typeof current === "string" ? current : safeStringify(current));
      break;
    }

    const label = depth === 0 ? "" : "caused by: ";
    const status = describeStatus(current);
    parts.push(`${label}${current.stack ?? `${current.name}: ${current.message}`}${status}`);
    current = current.cause;
  }

  return redactSensitiveText(parts.join("\n"));
}

export function safeLogError(event: string, error: unknown, context?: unknown): void {
  const detail = describeErrorForLog(error);
  const safeContext =
    context === undefined ? "" : ` ${redactSensitiveText(safeStringify(context))}`;
  console.error(redactSensitiveText(`[${event}] ${detail}${safeContext}`));
}

export function safeLogArgument(value: unknown): unknown {
  if (value instanceof Error) return describeErrorForLog(value);
  if (typeof value === "string") return redactSensitiveText(value);
  return redactSensitiveText(safeStringify(value));
}

function describeStatus(error: Error): string {
  const { status, statusCode } = error as { status?: unknown; statusCode?: unknown };
  const value = status ?? statusCode;
  return typeof value === "number" ? ` (status ${value})` : "";
}

function safeStringify(value: unknown): string {
  try {
    return JSON.stringify(value) ?? String(value);
  } catch {
    return String(value);
  }
}
