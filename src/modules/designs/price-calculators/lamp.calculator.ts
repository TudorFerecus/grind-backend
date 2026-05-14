/**
 * Lamp Price Calculator — Server-Side
 * Replică logica din lampEngine.js, dar pe server, unde este de încredere.
 * 
 * Prețul se calculează pe baza:
 * - Prețul de bază (200 RON)
 * - Volum aproximat (height × baseRadius)
 * - Complexitate: număr de straturi ridgeLayers și bulges
 */

export interface LampConfig {
  height: number;
  baseRadius: number;
  topRadius: number;
  bulges?: Array<{ bulge: number; bulgeCenter: number }>;
  ridgeLayers?: Array<{ count: number; depth: number; sharpness: number; twist: number }>;
  lightOn?: boolean;
  lightType?: 'bulb' | 'puck';
}

const BASE_PRICE = 200; // RON
const MATERIAL_COST_PER_CM3 = 0.18; // RON per cm³ PETG
const PETG_DENSITY = 1.27; // g/cm³

/**
 * Estimare volum cilindru trunchiat (fără capac) în cm³
 * V = (π × h / 3) × (r1² + r1×r2 + r2²)
 */
const estimateVolumeCm3 = (height: number, baseRadius: number, topRadius: number): number => {
  return (Math.PI * height / 3) * (
    baseRadius ** 2 + baseRadius * topRadius + topRadius ** 2
  );
};

/**
 * Factor de complexitate bazat pe numărul de modificatori activi.
 * Fiecare strat de ridges sau bulge adaugă timp de printare.
 */
const complexityFactor = (config: LampConfig): number => {
  let factor = 1.0;
  const ridgeLayers = config.ridgeLayers ?? [];
  const bulges = config.bulges ?? [];

  factor += ridgeLayers.length * 0.05; // +5% per strat de striații
  factor += bulges.length * 0.03;       // +3% per umflătură

  // Twist-ul crește timpul de printare
  const hasTwist = ridgeLayers.some((r) => Math.abs(r.twist) > 30);
  if (hasTwist) factor += 0.10;

  return Math.min(factor, 1.35); // max +35% din complexitate
};

export const calculateLampPrice = (config: LampConfig): { price: number; weight: number; volume: number } => {
  const volume = estimateVolumeCm3(config.height, config.baseRadius, config.topRadius);
  const wallFactor = 0.20; // Presupunem pereți de ~20% din volum total (shell + infill)
  const printedVolume = volume * wallFactor;
  const weight = printedVolume * PETG_DENSITY; // grame

  const materialCost = printedVolume * MATERIAL_COST_PER_CM3;
  const complexity = complexityFactor(config);

  const price = Math.ceil(BASE_PRICE + materialCost * complexity);

  return {
    price,
    weight: Math.round(weight),
    volume: Math.round(volume),
  };
};
