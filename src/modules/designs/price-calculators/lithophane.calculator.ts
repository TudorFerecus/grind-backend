/**
 * Lithophane Price Calculator — Server-Side
 * Calculul se bazează pe dimensiunea principală și grosimea maximă.
 */

export interface LithophaneConfig {
  mainSize: number;        // cm — dimensiunea principală
  thickMax: number;        // mm — grosimea maximă (zone întunecate)
  thickMin: number;        // mm — grosimea minimă (zone luminoase)
  surfaceType?: 'flat' | 'curved' | 'cylinder' | 'dome';
}

const BASE_PRICE = 90; // RON
const MATERIAL_COST_PER_CM3 = 0.20; // RON per cm³ PLA Alb Mat

/**
 * Estimare volum litofanie (placă dreptunghiulară cu grosime medie)
 */
const estimateVolumeCm3 = (config: LithophaneConfig): number => {
  const avgThicknessCm = ((config.thickMax + config.thickMin) / 2) / 10;
  const area = config.mainSize * config.mainSize; // cm² (presupunem pătrat)
  return area * avgThicknessCm;
};

const surfacePriceFactor: Record<string, number> = {
  flat: 1.0,
  curved: 1.15,
  cylinder: 1.25,
  dome: 1.30,
};

export const calculateLithophanePrice = (config: LithophaneConfig): { price: number; weight: number; volume: number } => {
  const volume = estimateVolumeCm3(config);
  const PLA_DENSITY = 1.24; // g/cm³
  const weight = volume * PLA_DENSITY;

  const surfaceFactor = surfacePriceFactor[config.surfaceType ?? 'flat'] ?? 1.0;
  const materialCost = volume * MATERIAL_COST_PER_CM3 * surfaceFactor;
  const price = Math.ceil(BASE_PRICE + materialCost);

  return {
    price,
    weight: Math.round(weight),
    volume: Math.round(volume),
  };
};
