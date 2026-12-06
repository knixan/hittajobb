/** Vad användaren har som AI-funktionerna kräver. Läses på servern. */
export type AiReadiness = {
  hasGeminiKey: boolean;
  hasUserProfile: boolean;
};

export type AiRequirement = {
  /** Kort förklaring som visas vid den avstängda knappen. */
  reason: string;
  /** Var användaren fixar det. */
  href: "/settings" | "/profile";
  linkLabel: string;
};

const NEEDS_KEY: AiRequirement = {
  reason: "Kräver en Gemini-nyckel",
  href: "/settings",
  linkLabel: "Lägg till Gemini-nyckel",
};

const NEEDS_PROFILE: AiRequirement = {
  reason: "Kräver att Min profil är ifylld",
  href: "/profile",
  linkLabel: "Fyll i Min profil",
};

/**
 * Det som saknas för AI-ranka och Personligt brev, eller null om funktionen
 * går att använda. Servern kontrollerar samma sak igen vid anropet.
 */
export function aiRequirements({ hasGeminiKey, hasUserProfile }: AiReadiness) {
  return {
    classify: hasGeminiKey ? null : NEEDS_KEY,
    coverLetter: !hasGeminiKey
      ? NEEDS_KEY
      : hasUserProfile
        ? null
        : NEEDS_PROFILE,
  };
}
