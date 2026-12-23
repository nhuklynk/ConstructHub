/** Which backend service owns an API path; each runs on its own port. */
export function serviceUrl(path: string): string {
  if (/^\/(auth|users|roles)(\/|$)/.test(path)) return `${process.env.AUTH_SERVICE_URL ?? "http://localhost:3100/api"}${path}`;
  if (/^\/(sandbox|drawings|checks)(\/|$)/.test(path) || /^\/projects\/[^/]+\/contracts\/[^/]+\/(dossier|documents)(\/|\.|$)/.test(path)) {
    return `${process.env.DOCUMENT_SERVICE_URL ?? "http://localhost:3300/api"}${path}`;
  }
  return `${process.env.CORE_SERVICE_URL ?? "http://localhost:3200/api"}${path}`;
}
