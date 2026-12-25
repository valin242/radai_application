/**
 * Whether to use free local placeholders instead of OpenAI, controlled by AI_MODE.
 *
 * Real AI is the default, so a missing setting can never put placeholder news in front of
 * real users. For the same reason, mock mode refuses to run in production.
 */
export function isMockAI(): boolean {
  const mode = process.env.AI_MODE || 'openai';

  if (mode !== 'openai' && mode !== 'mock') {
    throw new Error(`AI_MODE must be "openai" or "mock", got "${mode}"`);
  }
  if (mode === 'mock' && process.env.NODE_ENV === 'production') {
    throw new Error('AI_MODE=mock cannot be used when NODE_ENV=production');
  }

  return mode === 'mock';
}
