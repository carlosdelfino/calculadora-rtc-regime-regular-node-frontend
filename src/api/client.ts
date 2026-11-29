/**
 * Define o cliente tipado da calculadora e sua Factory.
 * Permite trocar o transporte HTTP sem acoplar os formulários à infraestrutura.
 * Author: Carlos Delfino
 * Email: consultoria@carlosdelfino.eti.br
 * WhatsApp: +55 (85) 98520-5490
 */
export type CalculationKind = 'cbs-ibs-mercadorias' | 'is-mercadorias';
export type CalculationInput = { anoFatoGerador: number; [field: string]: string | number };
export type CalculationResult = { baseCalculo: string; nest_step: string };
export type UnifiedCalculationInput = { anoFatoGerador: number; tipoDocumento: 55 | 65; natureza: string; [field: string]: string | number | null };
export type UnifiedCalculationResult = { baseRG: string; baseIS: string; baseSN: string; avisos: string[]; nest_step: string };
export type NfseDocumento = { tpAjusteBC: string; vAjusteAplic: string | number; xTpAjusteBC?: string | null };
export type NfseLocacao = { pCopropriedade: string | number; vTotOper: string | number; vDescIncondTot: string | number; somaAjustesLocImoveis: string | number };
export type NfseCalculationInput = {
  anoFatoGerador: number; opSimpNac: number | string; situacao: string; regApIBSCBSSN?: number | string | null;
  documentos?: NfseDocumento[] | null; locacao?: NfseLocacao | null;
  [field: string]: unknown;
};
export type NfseBusinessError = { codigo: string; mensagem: string };
export type NfseCalculationResult = { baseRG: string | null; baseSN: string | null; avisos: string[]; erros: NfseBusinessError[]; nest_step: string };
export type PedagioTrechoInput = { numero: number; municipio: number; uf: string; extensao: string | number };
export type PedagioInput = { dataHoraEmissao: string; codigoMunicipioOrigem: number; ufMunicipioOrigem: string; cst: string; cClassTrib: string; baseCalculo: string | number; trechos: PedagioTrechoInput[] };
export type PedagioTributo = { aliquota: number; aliquotaEfetiva: number; tributoCalculado: number };
export type PedagioTrechoResult = { numero: number; municipio: number; uf: string; baseCalculo: number; extensaoTrecho: number; cbs: PedagioTributo; ibsEstadual: PedagioTributo; ibsMunicipal: PedagioTributo };
export type PedagioTotal = { baseCalculo: number; valorApurado: number; valorDevido: number; valorTributo: number };
export type PedagioResult = { dataHoraEmissao: string; municipioOrigem: number; ufMunicipioOrigem: string; cst: string; cClassTrib: string; baseCalculo: number; extensaoTotal: number; trechos: PedagioTrechoResult[]; total: { cbsTotal: PedagioTotal; ibsEstadualTotal: PedagioTotal; ibsMunicipalTotal: PedagioTotal }; dadosSimulados: number | null; nest_step: string };

export class ApiError extends Error {
  readonly code: string;
  readonly details: { field?: string }[];
  readonly nextStep: string;
  constructor(message: string, code: string, details: { field?: string }[], nextStep: string) {
    super(message);
    this.code = code;
    this.details = details;
    this.nextStep = nextStep;
  }
}

/**
 * Encapsula o contrato HTTP por meio de um transporte injetável.
 * Não armazena entrada fiscal; cada chamada controla seu próprio timeout.
 */
export class CalculatorClient {
  private readonly transport: typeof fetch;
  constructor(transport: typeof fetch = fetch) {
    this.transport = transport;
  }

  /**
   * Solicita uma base de cálculo pela mesma origem do frontend.
   * Delega validação fiscal ao backend e preserva strings decimais na serialização.
   * @param kind Identificador do endpoint de mercadorias.
   * @param input Ano e componentes monetários da operação.
   * @returns Base e orientação recebidas da API.
   * @throws {ApiError} Rejeição estruturada do backend.
   * @throws {Error} Timeout, falha de rede ou resposta incompatível.
   */
  async calculate(kind: CalculationKind, input: CalculationInput): Promise<CalculationResult> {
    const payload = await this.post(kind, input);
    if (typeof payload.baseCalculo !== 'string' || typeof payload.nest_step !== 'string') throw new Error('Resposta inesperada da API.');
    return { baseCalculo: payload.baseCalculo, nest_step: payload.nest_step };
  }

  /**
   * Solicita as três bases unificadas sem converter componentes em ponto flutuante.
   * Valida o formato da resposta antes de expor valores e avisos aos componentes.
   * @param input Contexto NF-e/NFC-e e componentes flat opcionais.
   * @returns Bases fiscais publicadas e avisos do backend.
   * @throws {ApiError} Rejeição do contexto ou dos componentes.
   * @throws {Error} Transporte indisponível ou resposta incompatível.
   */
  async calculateUnified(input: UnifiedCalculationInput): Promise<UnifiedCalculationResult> {
    const payload = await this.post('base-calculo-unificada', input);
    if (typeof payload.baseRG !== 'string' || typeof payload.baseIS !== 'string' || typeof payload.baseSN !== 'string' || typeof payload.nest_step !== 'string' || !Array.isArray(payload.avisos) || !payload.avisos.every(item => typeof item === 'string')) throw new Error('Resposta inesperada da API.');
    return { baseRG: payload.baseRG, baseIS: payload.baseIS, baseSN: payload.baseSN, avisos: payload.avisos, nest_step: payload.nest_step };
  }

  /**
   * Solicita as bases unificadas NFS-e sem converter componentes em ponto flutuante.
   * Distingue erros de negócio (HTTP 200 em `erros`) de rejeições estruturais (ApiError).
   * @param input Contexto NFS-e, documentos de ajuste e dados de locação opcionais.
   * @returns Bases RG/SN possivelmente nulas, avisos e erros de negócio do backend.
   * @throws {ApiError} Rejeição estrutural do contexto, enums ou grupos.
   * @throws {Error} Transporte indisponível ou resposta incompatível.
   */
  async calculateNfse(input: NfseCalculationInput): Promise<NfseCalculationResult> {
    const payload = await this.post('base-calculo-unificada-nfse', input);
    const baseOk = (value: unknown) => value === null || typeof value === 'string';
    const errosOk = Array.isArray(payload.erros) && payload.erros.every(item => item && typeof item === 'object' && typeof (item as NfseBusinessError).codigo === 'string' && typeof (item as NfseBusinessError).mensagem === 'string');
    if (!baseOk(payload.baseRG) || !baseOk(payload.baseSN) || !Array.isArray(payload.avisos) || !payload.avisos.every(item => typeof item === 'string') || !errosOk || typeof payload.nest_step !== 'string') throw new Error('Resposta inesperada da API.');
    return { baseRG: payload.baseRG as string | null, baseSN: payload.baseSN as string | null, avisos: payload.avisos, erros: payload.erros as NfseBusinessError[], nest_step: payload.nest_step };
  }

  /**
   * Solicita o rateio de CBS/IBS por trecho de pedágio.
   * Propaga o cabeçalho x-warning-dados-simulados como campo dadosSimulados.
   * @param input Operação de pedágio com trechos geográficos.
   * @returns Trechos rateados, totais por tributo e orientação do backend.
   * @throws {ApiError} Rejeição estrutural (422) ou entidade não encontrada (404).
   * @throws {Error} Transporte indisponível ou resposta incompatível.
   */
  async calculatePedagio(input: PedagioInput): Promise<PedagioResult> {
    const transport = this.transport;
    const response = await transport('/calculadora/pedagio', {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(input), signal: AbortSignal.timeout(15000),
    });
    const payload = await response.json();
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) throw new Error('Resposta inesperada da API.');
    if (!response.ok) throw new ApiError(payload.error?.message || 'Falha na API.', payload.error?.code || 'HTTP_ERROR', payload.error?.details || [], payload.nest_step || 'Tente novamente.');
    const tributoOk = (value: unknown) => value && typeof value === 'object' && ['aliquota', 'aliquotaEfetiva', 'tributoCalculado'].every(key => typeof (value as PedagioTributo)[key as keyof PedagioTributo] === 'number');
    const trechosOk = Array.isArray(payload.trechos) && payload.trechos.every((trecho: PedagioTrechoResult) => trecho && typeof trecho === 'object' && typeof trecho.numero === 'number' && typeof trecho.extensaoTrecho === 'number' && tributoOk(trecho.cbs) && tributoOk(trecho.ibsEstadual) && tributoOk(trecho.ibsMunicipal));
    const totalOk = (value: unknown) => value && typeof value === 'object' && ['baseCalculo', 'valorApurado', 'valorDevido', 'valorTributo'].every(key => typeof (value as PedagioTotal)[key as keyof PedagioTotal] === 'number');
    const warning = response.headers.get('x-warning-dados-simulados');
    const total = payload.total as { cbsTotal?: unknown; ibsEstadualTotal?: unknown; ibsMunicipalTotal?: unknown } | undefined;
    if (!trechosOk || !totalOk(total?.cbsTotal) || !totalOk(total?.ibsEstadualTotal) || !totalOk(total?.ibsMunicipalTotal) || typeof payload.nest_step !== 'string') throw new Error('Resposta inesperada da API.');
    return { ...(payload as PedagioResult), dadosSimulados: warning === null ? null : Number(warning) };
  }

  private async post(kind: string, input: CalculationInput | UnifiedCalculationInput | NfseCalculationInput): Promise<Record<string, unknown>> {
    const transport = this.transport;
    const response = await transport(`/calculadora/base-calculo/${kind}`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(input), signal: AbortSignal.timeout(15000),
    });
    const payload = await response.json();
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) throw new Error('Resposta inesperada da API.');
    if (!response.ok) throw new ApiError(payload.error?.message || 'Falha na API.', payload.error?.code || 'HTTP_ERROR', payload.error?.details || [], payload.nest_step || 'Tente novamente.');
    return payload;
  }
}

export class ClientFactory {
  static createCalculator(transport: typeof fetch = fetch): CalculatorClient {
    return new CalculatorClient(transport);
  }
}
