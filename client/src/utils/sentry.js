let clientSentryEnabled = false;

export function initClientSentry() {
  const dsn = import.meta.env.VITE_SENTRY_DSN?.trim();
  if (!dsn) {
    clientSentryEnabled = false;
    return false;
  }

  clientSentryEnabled = true;
  return true;
}

export function isClientSentryEnabled() {
  return clientSentryEnabled;
}
