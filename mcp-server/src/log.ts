export function log(message: string, detail?: unknown): void {
  const line =
    detail === undefined
      ? `[cherrypick-mcp] ${message}`
      : `[cherrypick-mcp] ${message} ${JSON.stringify(detail)}`;
  console.error(line);
}