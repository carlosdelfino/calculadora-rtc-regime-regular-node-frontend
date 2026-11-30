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
export type NfseBaseInput = { anoFatoGerador: number; valorServico: string | number; descontoIncondicional?: string | number; vCalcReeRepRes?: string | number; vCalcDedRedIBSCBS?: string | number; iss?: string | number; pis?: string | number; cofins?: string | number };
export type NfseBaseResult = { baseCalculo: number; nest_step: string };
export type NfseValidacaoInput = { nbs: string; cClassTrib: string; cIndOp: string; cTribNac?: string; dataOcorrenciaFatoGerador: string };
export type NfseValidacaoResult = { cTribNac: string | null; cIndOp: string; cClassTrib: string; nbs: string; dataOcorrenciaFatoGerador: string; valido: boolean; nest_step: string };
export type NfseIndicador = { cIndOp: string; tipoOperacao: string; codigoLocalFornecimento: number | null; localFornecimento: string | null; codigoLocalIncidencia: number | null; localIncidencia: string | null; prestacaoServicoOnerosa: boolean | null; adquirenteExterior: boolean | null };
export type NfseLocalOperacao = { cIndOp: string; dataOcorrenciaFatoGerador: string; codigoLocalFornecimento: number | null; localFornecimento: string | null; codigoLocalIncidencia: number | null; localIncidencia: string | null; nest_step: string };
export type NfseCodigoDescricao = { codigo: number; descricao: string };
export type NfseSituacaoClassificacao = { codigoSituacaoTributaria: string; descricaoSituacaoTributaria: string; codigoClassificacaoTributaria: string; descricaoClassificacaoTributaria: string };
export type UfAberta = { codigo: number; sigla: string; nome: string };
export type MunicipioAberto = { codigo: number; nome: string };
export type NcmAberto = { tributadoPeloImpostoSeletivo: boolean; temAliquotaAdValorem: boolean; temAliquotaAdRem: boolean; aliquotaAdValorem: number | null; aliquotaAdRem: number | null; capitulo: string | null; posicao: string | null; subposicao: string | null; item: string | null; subitem: string | null; unidade: string | null; nest_step: string };
export type NcmVigente = { ncm: string; descricao: string };
export type NbsAberta = { tributadoPeloImpostoSeletivo: boolean; temAliquotaAdValorem: boolean; aliquotaAdValorem: number | null; capitulo: string | null; posicao: string | null; subposicao1: string | null; subposicao2: string | null; item: string | null; nest_step: string };
export type NbsLista = { codigo: string; descricao: string };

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

  /**
   * Solicita a base de cálculo simples da NFS-e (integra menos não-integra).
   * @param input Ano, valor do serviço e deduções opcionais.
   * @returns Base como número JSON e orientação do backend.
   * @throws {ApiError} Vigência, dedução proibida ou base negativa.
   * @throws {Error} Transporte indisponível ou resposta incompatível.
   */
  async calcularBaseNfse(input: NfseBaseInput): Promise<NfseBaseResult> {
    const payload = await this.nfsePost('base-calculo', input);
    if (typeof payload.baseCalculo !== 'number' || typeof payload.nest_step !== 'string') throw new Error('Resposta inesperada da API.');
    return { baseCalculo: payload.baseCalculo, nest_step: payload.nest_step };
  }

  /**
   * Valida a combinação NBS + cClassTrib + cIndOp (+ cTribNac) na data.
   * @param input Campos da combinação conforme NfseValidacaoIndicadorOperacaoInput.
   * @returns Eco dos campos e o booleano `valido`.
   * @throws {ApiError} Campos obrigatórios ausentes ou mal formatados.
   */
  async validarIndicadorOperacao(input: NfseValidacaoInput): Promise<NfseValidacaoResult> {
    const payload = await this.nfsePost('indicador-operacao/validate', input);
    if (typeof payload.valido !== 'boolean' || typeof payload.nest_step !== 'string') throw new Error('Resposta inesperada da API.');
    return payload as NfseValidacaoResult;
  }

  /** Consulta o local da operação do indicador vigente na data. */
  async consultarLocalOperacao(cIndOp: string, data: string): Promise<NfseLocalOperacao> {
    const payload = await this.get(`/calculadora/nfse/local-operacao?cIndOp=${encodeURIComponent(cIndOp)}&dataOcorrenciaFatoGerador=${encodeURIComponent(data)}`);
    if (typeof payload !== 'object' || payload === null || Array.isArray(payload) || typeof (payload as NfseLocalOperacao).codigoLocalIncidencia === 'undefined') throw new Error('Resposta inesperada da API.');
    return payload as NfseLocalOperacao;
  }

  /** Lista indicadores de operação vigentes; `nbs` filtra por vínculo com fallback do backend. */
  async consultarIndicadoresOperacao(data: string, nbs?: string): Promise<NfseIndicador[]> {
    const query = nbs ? `&nbs=${encodeURIComponent(nbs)}` : '';
    const payload = await this.get(`/calculadora/nfse/indicador-operacao?dataOcorrenciaFatoGerador=${encodeURIComponent(data)}${query}`);
    if (!Array.isArray(payload) || !payload.every(item => item && typeof item === 'object' && typeof (item as NfseIndicador).cIndOp === 'string')) throw new Error('Resposta inesperada da API.');
    return payload as NfseIndicador[];
  }

  /** Lista locais de fornecimento ou de incidência; `codigo` filtra um único valor. */
  async consultarLocais(recurso: 'locais-fornecimento' | 'locais-incidencia', codigo?: number | string): Promise<NfseCodigoDescricao[]> {
    const query = codigo === undefined || codigo === null || codigo === '' ? '' : `?codigo=${encodeURIComponent(String(codigo))}`;
    const payload = await this.get(`/calculadora/nfse/${recurso}${query}`);
    if (!Array.isArray(payload) || !payload.every(item => item && typeof (item as NfseCodigoDescricao).codigo === 'number' && typeof (item as NfseCodigoDescricao).descricao === 'string')) throw new Error('Resposta inesperada da API.');
    return payload as NfseCodigoDescricao[];
  }

  /** Lista situações e classificações tributárias vinculadas a um NBS na data. */
  async consultarSituacoesClassificacoes(nbs: string, data: string): Promise<NfseSituacaoClassificacao[]> {
    const payload = await this.get(`/calculadora/nfse/situacoes-classificacoes-tributarias?nbs=${encodeURIComponent(nbs)}&data=${encodeURIComponent(data)}`);
    if (!Array.isArray(payload) || !payload.every(item => item && typeof (item as NfseSituacaoClassificacao).codigoSituacaoTributaria === 'string')) throw new Error('Resposta inesperada da API.');
    return payload as NfseSituacaoClassificacao[];
  }

  /** Lista as UFs do catálogo IBGE de dados abertos. */
  async consultarUfsAbertos(): Promise<UfAberta[]> {
    const payload = await this.get('/calculadora/dados-abertos/ufs');
    if (!Array.isArray(payload) || !payload.every(item => item && typeof (item as UfAberta).sigla === 'string' && typeof (item as UfAberta).codigo === 'number')) throw new Error('Resposta inesperada da API.');
    return payload as UfAberta[];
  }

  /** Lista os municípios de uma UF; UF desconhecida retorna lista vazia, como no Java. */
  async consultarMunicipiosAbertos(siglaUf: string): Promise<MunicipioAberto[]> {
    const payload = await this.get(`/calculadora/dados-abertos/ufs/municipios?siglaUf=${encodeURIComponent(siglaUf)}`);
    if (!Array.isArray(payload) || !payload.every(item => item && typeof (item as MunicipioAberto).codigo === 'number' && typeof (item as MunicipioAberto).nome === 'string')) throw new Error('Resposta inesperada da API.');
    return payload as MunicipioAberto[];
  }

  /** Consulta um NCM: hierarquia de descrições e alíquotas do Imposto Seletivo. */
  async consultarNcmAberto(ncm: string, data: string): Promise<NcmAberto> {
    const payload = await this.get(`/calculadora/dados-abertos/ncm?ncm=${encodeURIComponent(ncm)}&data=${encodeURIComponent(data)}`);
    if (typeof payload !== 'object' || payload === null || Array.isArray(payload) || typeof (payload as NcmAberto).tributadoPeloImpostoSeletivo !== 'boolean') throw new Error('Resposta inesperada da API.');
    return payload as NcmAberto;
  }

  /** Lista os NCMs completos (8 dígitos) vigentes na data. */
  async consultarNcmsVigentesAbertos(data: string): Promise<NcmVigente[]> {
    const payload = await this.get(`/calculadora/dados-abertos/ncm/vigentes?data=${encodeURIComponent(data)}`);
    if (!Array.isArray(payload) || !payload.every(item => item && typeof (item as NcmVigente).ncm === 'string')) throw new Error('Resposta inesperada da API.');
    return payload as NcmVigente[];
  }

  /** Consulta uma NBS: hierarquia de descrições e alíquota ad valorem do IS. */
  async consultarNbsAberto(nbs: string, data: string): Promise<NbsAberta> {
    const payload = await this.get(`/calculadora/dados-abertos/nbs?nbs=${encodeURIComponent(nbs)}&data=${encodeURIComponent(data)}`);
    if (typeof payload !== 'object' || payload === null || Array.isArray(payload) || typeof (payload as NbsAberta).tributadoPeloImpostoSeletivo !== 'boolean') throw new Error('Resposta inesperada da API.');
    return payload as NbsAberta;
  }

  /** Lista as NBS completas (9 dígitos) vigentes na data. */
  async listarNbsAbertas(data: string): Promise<NbsLista[]> {
    const payload = await this.get(`/calculadora/dados-abertos/nbs/lista?data=${encodeURIComponent(data)}`);
    if (!Array.isArray(payload) || !payload.every(item => item && typeof (item as NbsLista).codigo === 'string')) throw new Error('Resposta inesperada da API.');
    return payload as NbsLista[];
  }

  /** Lista as NBS aplicáveis a uma classificação tributária CBS/IBS na data. */
  async listarNbsAplicaveisAbertas(cClassTrib: string, data: string): Promise<NbsLista[]> {
    const payload = await this.get(`/calculadora/dados-abertos/nbs-aplicaveis?cClassTrib=${encodeURIComponent(cClassTrib)}&data=${encodeURIComponent(data)}`);
    if (!Array.isArray(payload) || !payload.every(item => item && typeof (item as NbsLista).codigo === 'string')) throw new Error('Resposta inesperada da API.');
    return payload as NbsLista[];
  }

  private async nfsePost(recurso: string, input: NfseBaseInput | NfseValidacaoInput): Promise<Record<string, unknown>> {
    const transport = this.transport;
    const response = await transport(`/calculadora/nfse/${recurso}`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(input), signal: AbortSignal.timeout(15000),
    });
    const payload = await response.json();
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) throw new Error('Resposta inesperada da API.');
    if (!response.ok) throw new ApiError(payload.error?.message || 'Falha na API.', payload.error?.code || 'HTTP_ERROR', payload.error?.details || [], payload.nest_step || 'Tente novamente.');
    return payload;
  }

  private async get(path: string): Promise<unknown> {
    const transport = this.transport;
    const response = await transport(path, { signal: AbortSignal.timeout(15000) });
    const payload = await response.json();
    if (!response.ok) {
      const erro = (payload as { error?: { message?: string; code?: string; details?: { field?: string }[] }; nest_step?: string })?.error;
      throw new ApiError(erro?.message || 'Falha na API.', erro?.code || 'HTTP_ERROR', erro?.details || [], (payload as { nest_step?: string })?.nest_step || 'Tente novamente.');
    }
    return payload;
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
