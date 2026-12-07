import { z } from "zod";

/**
 * En annonslänk från en källa. Bara http och https godkänns, så att t.ex.
 * javascript:-länkar aldrig sparas och hamnar i en href. React blockerar dem
 * också, men det här är ett extra skydd redan vid inläsningen.
 */
export const httpUrlSchema = z.url({ protocol: /^https?$/ });
