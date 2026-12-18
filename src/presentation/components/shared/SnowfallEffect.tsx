'use client';

/**
 * Legacy DOM SnowfallEffect is superseded by BackgroundStudioRoot + AmbientBackgroundCanvas
 * (which renders 12-month 3-depth-tier particles including winter snow on 1 unified 2D Canvas
 * and syncs with the existing `linguacore_snowfall_enabled` localStorage key).
 * Returning null prevents any accidental duplicate snowflake rendering.
 */
export function SnowfallEffect() {
  return null;
}
