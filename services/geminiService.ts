
const FALLBACK_COMMENTARY = [
  "Impressive maneuver on the baulk.",
  "Calculated geometry. Clean execution.",
  "The table density is shifting. Standard procedure.",
  "Sublime potting. Neural patterns holding.",
  "Competitive friction detected. Optimal stroke.",
  "Standard elite rotation. Proceeding.",
  "Match tension rising. Protocols in effect."
];

const FALLBACK_TIPS = [
  "Focus on your follow-through.",
  "Check your bridge stability.",
  "Visualize the rebound path.",
  "Maintain consistent cue speed.",
  "Observe the natural roll.",
  "Neural sync required. Calm breath."
];

/**
 * Local-only commentary service (Gemini API disabled)
 */
export const getGameCommentary = async (event: string, score: [number, number]) => {
  // Simulating small delay for "neural processing" feel
  await new Promise(resolve => setTimeout(resolve, 500));
  return FALLBACK_COMMENTARY[Math.floor(Math.random() * FALLBACK_COMMENTARY.length)];
};

/**
 * Local-only pro tips service (Gemini API disabled)
 */
export const getProTips = async (ballCount: number) => {
  return FALLBACK_TIPS[Math.floor(Math.random() * FALLBACK_TIPS.length)];
};
