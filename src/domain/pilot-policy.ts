import { Prisma } from '@prisma/client';

/** Limites iniciais da especificação C05. */
export const PILOT_LIMITS = {
  fileBytes: 10 * 1024 * 1024,
  pages: 5,
  lines: 100,
  descriptionLength: 1_000,
  codeLength: 120,
  unitLength: 12,
  xml: { depth: 32, nodes: 100_000, textBytesPerNode: 64 * 1024 },
  image: { megapixelsPerPage: 20, megapixelsPerDocument: 60, dpi: 200 },
  childProcess: { memoryBytes: 512 * 1024 * 1024, stdoutBytes: 8 * 1024 * 1024, stderrBytes: 16 * 1024 },
  processingTimeoutMs: 120_000,
  parserTimeoutMs: 15_000,
  ocrTimeoutMs: 60_000,
  modelCallTimeoutMs: 30_000,
  openReceiptsPerStock: 5,
  storageBytesPerDemoSession: 100 * 1024 * 1024,
  storageBytesPerInstance: 1024 * 1024 * 1024,
} as const;

/** Política de identidade C07: a confiança declarada pelo modelo nunca autoriza uma decisão. */
export const STATIONERY_V1_POLICY = {
  id: 'stationery-v1',
  aiAutomationCategories: ['BALLPOINT_PEN'],
  requiredIdentityAttributes: {
    BALLPOINT_PEN: ['brand', 'manufacturerModel', 'inkColor', 'tipDiameterMm', 'packCount', 'commercialUnit'],
  },
} as const;

export type PriceApplicability = 'APPLICABLE' | 'UNSUPPORTED_COST_PRECISION' | 'UNSUPPORTED_FISCAL_CASE';

const UNIT_SYNONYMS: ReadonlyMap<string, string> = new Map([
  ['UND', 'UN'],
  ['UNIDADE', 'UN'],
]);
const COST_DECIMAL_PLACES = 2;

export function normalizeCommercialUnit(unit: string): string {
  const normalized = unit.normalize('NFC').trim().replace(/\s+/g, ' ').toUpperCase();
  return UNIT_SYNONYMS.get(normalized) ?? normalized;
}

/** Não converte embalagens: CX nunca equivale a UN (C06). */
export function areCommercialUnitsEquivalent(left: string, right: string): boolean {
  const normalized = normalizeCommercialUnit(left);
  return normalized !== '' && normalized === normalizeCommercialUnit(right);
}

/** Avalia o preço extraído sem arredondá-lo nem alterá-lo (C06). */
export function checkUnitPriceForApplication(unitPrice: string): PriceApplicability {
  const price = new Prisma.Decimal(unitPrice);
  if (!price.gt(0)) return 'UNSUPPORTED_FISCAL_CASE';
  return price.decimalPlaces() > COST_DECIMAL_PLACES ? 'UNSUPPORTED_COST_PRECISION' : 'APPLICABLE';
}
