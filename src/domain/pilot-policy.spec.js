import { describe, expect, it } from 'vitest';
import { PILOT_LIMITS, STATIONERY_V1_POLICY, areCommercialUnitsEquivalent, checkUnitPriceForApplication, normalizeCommercialUnit, } from './pilot-policy.js';
describe('política stationery-v1 (T-002)', () => {
    it.each(['UN', 'UND', 'UNIDADE', ' un ', 'und'])('normaliza %j para UN', (unit) => {
        expect(normalizeCommercialUnit(unit)).toBe('UN');
    });
    it('mantém CX como CX e não a equipara a UN', () => {
        expect(normalizeCommercialUnit('cx')).toBe('CX');
        expect(areCommercialUnitsEquivalent('CX', 'UN')).toBe(false);
        expect(areCommercialUnitsEquivalent('UND', 'UN')).toBe(true);
    });
    it('não equipara unidades vazias', () => {
        expect(areCommercialUnitsEquivalent('', ' ')).toBe(false);
    });
    it.each(['1.23', '1.2300', '2', '0.01'])('aceita aplicar o preço %s', (price) => {
        expect(checkUnitPriceForApplication(price)).toBe('APPLICABLE');
    });
    it('recusa aplicar preço com mais de duas casas significativas', () => {
        expect(checkUnitPriceForApplication('1.2345')).toBe('UNSUPPORTED_COST_PRECISION');
    });
    it.each(['0', '0.00', '-1.00'])('mantém o preço %s fora do recorte fiscal', (price) => {
        expect(checkUnitPriceForApplication(price)).toBe('UNSUPPORTED_FISCAL_CASE');
    });
    it('exige todos os atributos de identidade da caneta e só automatiza essa categoria por IA', () => {
        expect(STATIONERY_V1_POLICY.id).toBe('stationery-v1');
        expect(STATIONERY_V1_POLICY.aiAutomationCategories).toEqual(['BALLPOINT_PEN']);
        expect(STATIONERY_V1_POLICY.requiredIdentityAttributes.BALLPOINT_PEN).toEqual([
            'brand', 'manufacturerModel', 'inkColor', 'tipDiameterMm', 'packCount', 'commercialUnit',
        ]);
    });
    it('não define limiar de confiança do modelo', () => {
        expect(JSON.stringify(STATIONERY_V1_POLICY)).not.toMatch(/confidence|threshold/i);
    });
    it('fixa os limites iniciais da C05', () => {
        expect(PILOT_LIMITS).toMatchObject({
            fileBytes: 10_485_760, pages: 5, lines: 100, processingTimeoutMs: 120_000,
            xml: { depth: 32, nodes: 100_000, textBytesPerNode: 65_536 },
            image: { megapixelsPerPage: 20, megapixelsPerDocument: 60 },
        });
    });
});
//# sourceMappingURL=pilot-policy.spec.js.map