
const ALLERGEN_ALIASES: Record<string, string> = {
  peanut: "peanut",
  peanuts: "peanut",

  egg: "egg",
  eggs: "egg",

  dairy: "dairy",
  milk: "dairy",

  gluten: "gluten",

  soy: "soy",
  soya: "soy",
  soybean: "soy",
  soybeans: "soy",

  shellfish: "shellfish",

  tree_nut: "tree_nut",
  tree_nuts: "tree_nut",
  treenut: "tree_nut",
  treenuts: "tree_nut",

  sesame: "sesame",
};

export function normalizeAllergen(
  allergen: string
): string {
  const normalized = allergen
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");

  return ALLERGEN_ALIASES[normalized] ?? normalized;
}

export function normalizeAllergens(
  allergens: string[]
): string[] {
  return [
    ...new Set(
      allergens
        .map(normalizeAllergen)
        .filter(Boolean)
    ),
  ];
}

export function getRestrictedAllergens(
  dishAllergens: string[],
  userAllergens: string[]
): string[] {
  const blocked = new Set(
    normalizeAllergens(userAllergens)
  );

  return normalizeAllergens(dishAllergens).filter(
    (allergen) => blocked.has(allergen)
  );
}

export function hasRestrictedAllergens(
  dishAllergens: string[],
  userAllergens: string[]
): boolean {
  return getRestrictedAllergens(
    dishAllergens,
    userAllergens
  ).length > 0;
}
export const SUPPORTED_ALLERGENS = new Set([
  "dairy",
  "egg",
  "gluten",
  "peanut",
  "shellfish",
  "soy",
  "tree_nut",
]);

export function getUnsupportedAllergens(
  allergens: string[]
): string[] {
  return normalizeAllergens(allergens).filter(
    (allergen) => !SUPPORTED_ALLERGENS.has(allergen)
  );
}