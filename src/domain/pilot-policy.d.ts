/** Limites iniciais da especificação C05. */
export declare const PILOT_LIMITS: {
    readonly fileBytes: number;
    readonly pages: 5;
    readonly lines: 100;
    readonly descriptionLength: 1000;
    readonly codeLength: 120;
    readonly unitLength: 12;
    readonly xml: {
        readonly depth: 32;
        readonly nodes: 100000;
        readonly textBytesPerNode: number;
    };
    readonly image: {
        readonly megapixelsPerPage: 20;
        readonly megapixelsPerDocument: 60;
        readonly dpi: 200;
    };
    readonly childProcess: {
        readonly memoryBytes: number;
        readonly stdoutBytes: number;
        readonly stderrBytes: number;
    };
    readonly processingTimeoutMs: 120000;
    readonly parserTimeoutMs: 15000;
    readonly ocrTimeoutMs: 60000;
    readonly modelCallTimeoutMs: 30000;
    readonly openReceiptsPerStock: 5;
    readonly storageBytesPerDemoSession: number;
    readonly storageBytesPerInstance: number;
};
/** Política de identidade C07: a confiança declarada pelo modelo nunca autoriza uma decisão. */
export declare const STATIONERY_V1_POLICY: {
    readonly id: "stationery-v1";
    readonly aiAutomationCategories: readonly ["BALLPOINT_PEN"];
    readonly requiredIdentityAttributes: {
        readonly BALLPOINT_PEN: readonly ["brand", "manufacturerModel", "inkColor", "tipDiameterMm", "packCount", "commercialUnit"];
    };
};
export type PriceApplicability = 'APPLICABLE' | 'UNSUPPORTED_COST_PRECISION' | 'UNSUPPORTED_FISCAL_CASE';
export declare function normalizeCommercialUnit(unit: string): string;
/** Não converte embalagens: CX nunca equivale a UN (C06). */
export declare function areCommercialUnitsEquivalent(left: string, right: string): boolean;
/** Avalia o preço extraído sem arredondá-lo nem alterá-lo (C06). */
export declare function checkUnitPriceForApplication(unitPrice: string): PriceApplicability;
//# sourceMappingURL=pilot-policy.d.ts.map