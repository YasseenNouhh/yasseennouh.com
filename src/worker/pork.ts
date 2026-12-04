/**
 * Pork exclusion.
 *
 * Spoonacular's own diet flags don't cover this, so we match on ingredient
 * names and titles ourselves. For a dietary restriction a false positive
 * (hiding a chicken sausage) is a much cheaper mistake than a false negative
 * (serving pork), so the list leans inclusive -- notably `sausage`, which is
 * pork far more often than not.
 *
 * Terms are matched on word boundaries: `ham` must not fire on "graham" or
 * "hamburger", and `lard` must not fire on "larder".
 */
export const PORK_TERMS = [
  "pork",
  "bacon",
  "ham",
  "hams",
  "gammon",
  "prosciutto",
  "pancetta",
  "guanciale",
  "speck",
  "lardon",
  "lardons",
  "lard",
  "chorizo",
  "salami",
  "pepperoni",
  "mortadella",
  "capicola",
  "coppa",
  "jamon",
  "serrano",
  "bratwurst",
  "andouille",
  "kielbasa",
  "sausage",
  "sausages",
  "hock",
  "trotter",
  "trotters",
  "chitterlings",
  "bologna",
  "spam",
] as const;

/* One pass, word-boundaried, case-insensitive. \b doesn't play well with
   hyphens in some sources, so treat any non-letter as a boundary. */
const PORK_RE = new RegExp(`(^|[^a-z])(${PORK_TERMS.join("|")})([^a-z]|$)`, "i");

/** True when the text mentions pork in any of its usual disguises. */
export function textHasPork(text: string | null | undefined): boolean {
  if (!text) return false;
  return PORK_RE.test(text);
}

interface NamedIngredient {
  name?: unknown;
  original?: unknown;
}

interface PorkCheckable {
  title?: string | null;
  /** Object lines, string lines, or a single string — JSON from clients varies. */
  ingredients?: unknown;
}

function namedIngredientHasPork(ing: NamedIngredient): boolean {
  return (
    (typeof ing.name === "string" && textHasPork(ing.name)) ||
    (typeof ing.original === "string" && textHasPork(ing.original))
  );
}

/** True when one ingredient value (object, string, or junk) mentions pork. */
function ingredientHasPork(ing: unknown): boolean {
  if (typeof ing === "string") return textHasPork(ing);
  if (ing && typeof ing === "object") return namedIngredientHasPork(ing as NamedIngredient);
  return false;
}

/** Checks a recipe's title and every ingredient line. */
export function hasPork(recipe: PorkCheckable): boolean {
  if (textHasPork(recipe.title)) return true;
  const ings = recipe.ingredients;
  if (ings == null) return false;
  // Strings are iterable by character; treat a lone string as one line.
  if (typeof ings === "string") return textHasPork(ings);
  if (Array.isArray(ings)) {
    for (const ing of ings) {
      if (ingredientHasPork(ing)) return true;
    }
    return false;
  }
  return ingredientHasPork(ings);
}

/** Comma-separated list for Spoonacular's excludeIngredients parameter. */
export const EXCLUDE_PARAM = PORK_TERMS.join(",");
