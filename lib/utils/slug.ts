/** Produces a slug matching the `^[a-z0-9]+(-[a-z0-9]+)*$` constraint used
 * on organizations.slug and locations.slug. */
export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
