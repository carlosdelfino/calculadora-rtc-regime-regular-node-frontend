/**
 * Descreve os formulários dos exemplos de bases de cálculo.
 * Mantém apenas metadados de apresentação, sem duplicar fórmulas fiscais.
 * Author: Carlos Delfino
 * Email: consultoria@carlosdelfino.eti.br
 * WhatsApp: +55 (85) 98520-5490
 */
import type { CalculationKind } from '../../api/client.ts';

const commonAdd = ['valorBem', 'ajusteAcrescimos', 'juros', 'multas', 'encargos', 'outrosTributos', 'demaisImportancias'];
const commonSubtract = ['cosip', 'ipi', 'descontoIncondicional', 'icms', 'iss'];

export const examples: { kind: CalculationKind; label: string; year: number; additions: string[]; deductions: string[] }[] = [
  { kind: 'cbs-ibs-mercadorias', label: 'CBS / IBS', year: 2026, additions: [...commonAdd, 'frete', 'impostoSeletivo'], deductions: [...commonSubtract, 'pis', 'pisImportacao', 'cofins', 'cofinsImportacao'] },
  { kind: 'is-mercadorias', label: 'Imposto Seletivo', year: 2027, additions: [...commonAdd, 'freteCobrado'], deductions: [...commonSubtract, 'bonificacao', 'devolucaoVendas'] },
];

export const fieldLabels: Record<string, string> = {
  valorBem: 'Valor do bem', ajusteAcrescimos: 'Acréscimos', juros: 'Juros', multas: 'Multas', encargos: 'Encargos', outrosTributos: 'Outros tributos', demaisImportancias: 'Demais importâncias', frete: 'Frete', freteCobrado: 'Frete cobrado', impostoSeletivo: 'Imposto Seletivo', cosip: 'COSIP', ipi: 'IPI', descontoIncondicional: 'Desconto incondicional', icms: 'ICMS', iss: 'ISS', pis: 'PIS', pisImportacao: 'PIS Importação', cofins: 'COFINS', cofinsImportacao: 'COFINS Importação', bonificacao: 'Bonificação', devolucaoVendas: 'Devolução de vendas',
};
