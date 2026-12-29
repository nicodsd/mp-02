/**
 * Normaliza un texto a un slug seguro para URLs y búsquedas por query.
 * Ejemplo: "La Españolita" -> "la-espanolita"
 *          "Café & Bar, S.A." -> "cafe-bar-s-a"
 */
export function slugify(text?: string | null): string {
  if (!text) return "";
  return String(text)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
