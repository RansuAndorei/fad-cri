export function bookingServiceHref(path: string, service?: string | null) {
  if (!service) return path;

  const params = new URLSearchParams({ service });
  return `${path}${path.includes("?") ? "&" : "?"}${params}`;
}
