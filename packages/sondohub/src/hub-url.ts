/** O "iss" do token não tem barra no fim: um HUB_URL com "/" no fim seria recusado em todo login. */
export function normalizeHubUrl(url: string): string {
  return url.trim().replace(/\/+$/, "");
}
