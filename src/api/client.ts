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
export type Fundamentacao = { codigoClassificacaoTributaria: string; descricaoClassificacaoTributaria: string; codigoSituacaoTributaria: string; descricaoSituacaoTributaria: string; conjuntoTributo: string; texto: string; textoCurto?: string; referenciaNormativa?: string };
export type AliquotaAberta = { aliquotaReferencia: number; aliquotaPropria?: number; formaAplicacao?: string };
export type AliquotaResultado = { item: AliquotaAberta; dadosSimulados: number | null };
export type TipoDfe = { codigo: string; titulo: string; modelo?: string; ordem: number; suportado: boolean; permiteNcmZero: boolean };
export type GrupoDfe = { id: string; titulo: string; tipos: TipoDfe[]; ordem: number };
export type Ator = { id: number; descricao: string; ordem: number };
export type GrupoAtor = { id: number; descricao: string; ordem: number; atores: Ator[] };
export type NomenclaturaAberta = { siglaDfe: string; cClassTrib: string; data: string; nomenclatura: 'SEM' | 'NCM' | 'NBS' | 'MISTO' | 'EXCECAO_NCM' | 'EXCECAO_NBS'; obrigatorio: boolean; ncmOpcional: boolean; nbsOpcional: boolean; nest_step?: string };
export type Transferencia = { valor: number; inicioVigencia: string; fimVigencia?: string };
export type ValidacaoAplicavel = { cClassTrib: string; nbs?: string; ncm?: string; dataOcorrenciaFatoGerador: string; valido: boolean; nest_step?: string };
export type VersaoApp = { versaoApp: string; descricaoVersaoApp: string; versaoDb: string; descricaoVersaoDb: string; dataVersaoDb: string; ambiente: string; nest_step?: string };
export type ErroDescricao = { codigo: string; titulo: string; descricao: string; nest_step?: string };
export type TipoDocumentoXml = { nome: string; mnemonico: string; versaoNotaTecnica: string };
export type TipoGeracaoXml = 'nfe' | 'nfce' | 'cte' | 'cte-simplificado' | 'bpe' | 'bpe-tm' | 'nf3e';
export type XmlRocInput = { objetos: { nObj?: number; tribCalc: { IS?: Record<string, unknown>; IBSCBS: Record<string, unknown> } }[]; oper?: { gCompraGov?: { tpEnteGov?: number; pRedutor?: string; tpOperGov?: number } } | null; total?: { tribCalc: Record<string, unknown> } };
export type XmlGeradoResult = { tipo: TipoGeracaoXml; xml: string; nest_step: string };
export type TipoValidacaoXml = TipoGeracaoXml | 'nfse';
export type XmlValidadoResult = { valido: true; tipo: TipoValidacaoXml; subtipo: 'grupo' | 'nota'; nest_step: string };
export type VersaoStatus = { aplicacaoAtualizada: boolean; dbAtualizada: boolean; dataDbAtualizada: boolean; versaoAplicacaoLocal: string; versaoAplicacaoRemota: string | null; versaoDbLocal: string | null; versaoDbRemota: string | null; dataDbLocal: string | null; dataDbRemota: string | null; nest_step?: string };
export type RegimeGeralItem = {
  numero: number; ncm?: string; nbs?: string; cst: string; cClassTrib: string;
  baseCalculo?: string; quantidade?: string; unidade?: string;
  impostoSeletivo?: { cst: string; cClassTrib: string; baseCalculo: string; quantidade?: string; unidade?: string; impostoInformado?: string };
  tributacaoRegular?: { cst: string; cClassTrib: string };
  aliquotasNominais?: { cbs?: number; ibsEstadual?: number; ibsMunicipal?: number; impostoSeletivo?: { adValorem?: number; adRem?: number } };
  gComponentesBC?: Record<string, string | undefined>;
};
export type RegimeGeralInput = {
  /** Obrigatórios apenas no endpoint de observabilidade (Bean Validation global do Java). */
  id?: string; versao?: string;
  municipio: number; uf?: string; tpDoc?: number;
  dhFatoGerador?: string; dataHoraEmissao?: string;
  gCompraGov?: { tpEnteGov: number; tpOperGov?: number };
  itens: RegimeGeralItem[];
};
export type GrupoTributo = { [k: string]: unknown; pDif?: number | null; vDif?: number | null; pRedAliq?: number | null; pAliqEfet?: number | null };
export type IbsCbsGrupo = {
  vBC: number | null;
  gCBS: { pCBS: number; gDif: unknown; gDevTrib: unknown; gRed: unknown; vCBS: number } | null;
  gIBSUF: { pIBSUF: number; gDif: unknown; gDevTrib: unknown; gRed: unknown; vIBSUF: number } | null;
  gIBSMun: { pIBSMun: number; gDif: unknown; gDevTrib: unknown; gRed: unknown; vIBSMun: number } | null;
  vIBS: number; gTribRegular: unknown; gTribCompraGov: unknown;
};
export type ImpostoSeletivoTrib = {
  CSTIS: string; cClassTribIS: string; vBCIS: number | null; pIS: number | null;
  pISEspec: number | null; adRemIS: number | null; uTrib: string | null; qTrib: number | null;
  vIS: number; memoriaCalculo: string | null;
};
export type MemoriaCalculo = { cbs: string | null; ibsUF: string | null; ibsMun: string | null } | null;
export type TribCalcItem = {
  IS: ImpostoSeletivoTrib | null;
  IBSCBS: {
    CST: string; cClassTrib: string; gIBSCBS: IbsCbsGrupo | null; gIBSCBSMono: unknown;
    memoriaCalculo: MemoriaCalculo; [k: string]: unknown;
  } | null;
};
export type ObservabilidadeResult = {
  oper: RegimeGeralResult['oper'];
  objetos: { nObj: number; estadoItem: 'CALCULADO' | 'CALCULO_SIMULADO' | 'INCONSISTENCIA_ENTRADA' | 'FALHA_TECNICA'; tribCalc?: TribCalcItem; erros?: { code: string; title: string; detail: string; pointer: string }[] }[];
  total: RegimeGeralResult['total'] | null;
  nest_step: string;
};

export type RegimeGeralResult = {
  oper: { gCompraGov: { tpEnteGov: number; pRedutor: number; tpOperGov: number | null } } | null;
  objetos: { nObj: number; tribCalc: TribCalcItem; calculoSimulado: boolean }[];
  total: { tribCalc: { ISTot: { vIS: number } | null; IBSCBSTot: { vBCIBSCBS: number; gIBS: unknown; gCBS: unknown; gMono: unknown } | null } };
  nest_step: string;
};
export type PapelAtor = 'FORNECEDOR' | 'ADQUIRENTE';
export type ConjuntoTributos = 'cbs-ibs' | 'is';
export type ClassificacaoResumo = { codigo: string; descricao: string };
export type SituacaoAninhada = { id: number; codigo: string; descricao: string; classificacoesTributarias: ClassificacaoResumo[] };
export type TipoDfeClassificacao = { tipo: number; sigla: string; descricao: string };
export type ClassificacaoTributaria = {
  codigo: string; descricao: string; tipoAliquota?: string; nomenclatura?: string; descricaoTratamentoTributario?: string;
  incompativelComSuspensao: boolean; exigeGrupoDesoneracao: boolean; possuiPercentualReducao: boolean;
  indicaApropriacaoCreditoAdquirenteCbs: boolean; indicaApropriacaoCreditoAdquirenteIbs: boolean;
  indicaCreditoPresumidoFornecedor: boolean; indicaCreditoPresumidoAdquirente: boolean;
  creditoOperacaoAntecedente?: string; percentualReducaoCbs?: number; percentualReducaoIbsUf?: number; percentualReducaoIbsMun?: number;
  tipoReceitaBrutaSimplesNacional?: number; tiposDfeClassificacao: TipoDfeClassificacao[]; dataAtualizacao?: string; nest_step?: string;
};
export type ClassificacoesLista = { itens: ClassificacaoTributaria[]; dadosSimulados: number | null };
export type ValidadeDfe = { siglaDfeInformado: string; validoParaSiglaDfeInformado: boolean; nomenclatura?: string; exigeGrupoTributacaoRegular: boolean; permiteDiferimento: boolean; possibilidadeCreditoPresumido: boolean; exigeGrupoIbsCbs: boolean; nest_step: string };

const BASE_DADOS_ABERTOS = '/calculadora/dados-abertos';
const query = (params: Record<string, string | undefined>) => new URLSearchParams(Object.entries(params).filter((entry): entry is [string, string] => entry[1] !== undefined && entry[1] !== '')).toString();
const isClassificacao = (item: unknown): item is ClassificacaoTributaria => !!item && typeof item === 'object' && typeof (item as ClassificacaoTributaria).codigo === 'string' && typeof (item as ClassificacaoTributaria).possuiPercentualReducao === 'boolean' && Array.isArray((item as ClassificacaoTributaria).tiposDfeClassificacao);

export class ApiError extends Error {
  readonly code: string;
  readonly details: { field?: string; code?: string; title?: string; detail?: string; pointer?: string; type?: string; linha?: number; coluna?: number; regra?: string }[];
  readonly nextStep: string;
  constructor(message: string, code: string, details: { field?: string; code?: string; title?: string; detail?: string; pointer?: string; type?: string; linha?: number; coluna?: number; regra?: string }[], nextStep: string) {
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

  /**
   * Lista os CSTs com suas classificações (árvore CST → cClassTrib).
   * @param conjunto CBS/IBS ou Imposto Seletivo.
   * @param data Data de referência AAAA-MM-DD.
   * @param siglaDfe Sigla opcional do DF-e em qualquer formato (ex.: "NF-e").
   * @returns Situações ordenadas por CST, cada uma com suas classificações.
   * @throws {ApiError} Data inválida ou sigla desconhecida (SIGLA_DFE_NAO_ENCONTRADA).
   */
  async consultarCstsComClassificacoes(conjunto: ConjuntoTributos, data: string, siglaDfe?: string): Promise<SituacaoAninhada[]> {
    const { payload } = await this.getResposta(`${BASE_DADOS_ABERTOS}/situacoes-tributarias/${conjunto}?${query({ siglaDfe, data })}`);
    if (!Array.isArray(payload) || !payload.every(item => item && typeof (item as SituacaoAninhada).codigo === 'string' && Array.isArray((item as SituacaoAninhada).classificacoesTributarias))) throw new Error('Resposta inesperada da API.');
    return payload as SituacaoAninhada[];
  }

  /**
   * Lista as classificações vigentes de um conjunto de tributos.
   * @param conjunto CBS/IBS ou Imposto Seletivo.
   * @param data Data de referência AAAA-MM-DD.
   * @returns Classificações e o aviso de dados simulados (cabeçalho x-warning-dados-simulados).
   */
  async consultarClassificacoes(conjunto: ConjuntoTributos, data: string): Promise<ClassificacoesLista> {
    const { payload, headers } = await this.getResposta(`${BASE_DADOS_ABERTOS}/classificacoes-tributarias/${conjunto === 'is' ? 'imposto-seletivo' : 'cbs-ibs'}?${query({ data })}`);
    if (!Array.isArray(payload) || !payload.every(isClassificacao)) throw new Error('Resposta inesperada da API.');
    const warning = headers.get('x-warning-dados-simulados');
    return { itens: payload, dadosSimulados: warning === null ? null : Number(warning) };
  }

  /**
   * Consulta uma classificação por código (cClassTrib).
   * @throws {ApiError} Inexistente na data (CLASSIFICACAO_NAO_ENCONTRADA, 404).
   */
  async consultarClassificacaoPorCodigo(conjunto: ConjuntoTributos, cClassTrib: string, data: string): Promise<ClassificacaoTributaria> {
    const { payload } = await this.getResposta(`${BASE_DADOS_ABERTOS}/classificacoes-tributarias/${conjunto}/class-trib/${encodeURIComponent(cClassTrib)}?${query({ data })}`);
    if (!isClassificacao(payload)) throw new Error('Resposta inesperada da API.');
    return payload;
  }

  /** Lista as classificações de um CST; CST desconhecido retorna lista vazia. */
  async consultarClassificacoesPorCst(conjunto: ConjuntoTributos, cst: string, data: string): Promise<ClassificacaoTributaria[]> {
    const { payload } = await this.getResposta(`${BASE_DADOS_ABERTOS}/classificacoes-tributarias/${conjunto === 'is' ? 'imposto-seletivo' : 'cbs-ibs'}/${encodeURIComponent(cst)}?${query({ data })}`);
    if (!Array.isArray(payload) || !payload.every(isClassificacao)) throw new Error('Resposta inesperada da API.');
    return payload;
  }

  /**
   * Verifica se uma classificação CBS/IBS é válida para um tipo de DF-e e quais grupos o documento exige.
   * @throws {ApiError} Classificação inexistente (404) ou sigla desconhecida (422).
   */
  async consultarValidadeDfe(siglaDfe: string, cClassTrib: string, data: string): Promise<ValidadeDfe> {
    const { payload } = await this.getResposta(`${BASE_DADOS_ABERTOS}/classificacoes-tributarias/cbs-ibs/${encodeURIComponent(siglaDfe)}/${encodeURIComponent(cClassTrib)}?${query({ data })}`);
    if (!payload || typeof payload !== 'object' || typeof (payload as ValidadeDfe).validoParaSiglaDfeInformado !== 'boolean' || typeof (payload as ValidadeDfe).nest_step !== 'string') throw new Error('Resposta inesperada da API.');
    return payload as ValidadeDfe;
  }

  /** Fundamentações legais vigentes (exceto Imposto Seletivo), ordenadas por cClassTrib. */
  async consultarFundamentacoesLegais(data: string): Promise<Fundamentacao[]> {
    const payload = await this.get(`${BASE_DADOS_ABERTOS}/fundamentacoes-legais?${query({ data })}`);
    if (!Array.isArray(payload) || !payload.every(f => typeof f?.codigoClassificacaoTributaria === 'string')) throw new Error('Resposta inesperada da API.');
    return payload as Fundamentacao[];
  }

  /** Alíquota de referência por ente: união (CBS), UF (IBS estadual) ou município (IBS municipal). */
  async consultarAliquota(ente: 'uniao' | 'uf' | 'municipio', codigo: string | undefined, data: string): Promise<AliquotaResultado> {
    const rota = ente === 'uniao' ? 'aliquota-uniao' : ente === 'uf' ? 'aliquota-uf' : 'aliquota-municipio';
    const parametro = ente === 'uf' ? { codigoUf: codigo } : ente === 'municipio' ? { codigoMunicipio: codigo } : {};
    const { payload, headers } = await this.getResposta(`${BASE_DADOS_ABERTOS}/${rota}?${query({ ...parametro, data })}`);
    if (!payload || typeof payload !== 'object' || typeof (payload as AliquotaAberta).aliquotaReferencia !== 'number') throw new Error('Resposta inesperada da API.');
    const { nest_step: _omit, ...item } = payload as AliquotaAberta & { nest_step?: string };
    const warning = headers.get('x-warning-dados-simulados');
    return { item, dadosSimulados: warning === null ? null : Number(warning) };
  }

  /** Tipos de DF-e vigentes agrupados por grupo (cache público de 1h). */
  async consultarGruposDfe(data?: string): Promise<GrupoDfe[]> {
    const payload = await this.get(`${BASE_DADOS_ABERTOS}/dfe/grupos?${query({ data })}`);
    if (!Array.isArray(payload)) throw new Error('Resposta inesperada da API.');
    return payload as GrupoDfe[];
  }

  /** Atores vigentes agrupados por grupo, com filtro opcional FORNECEDOR/ADQUIRENTE. */
  async consultarGruposAtores(data: string, papel?: PapelAtor): Promise<GrupoAtor[]> {
    const payload = await this.get(`${BASE_DADOS_ABERTOS}/ator/grupos?${query({ data, papel })}`);
    if (!Array.isArray(payload)) throw new Error('Resposta inesperada da API.');
    return payload as GrupoAtor[];
  }

  /** Nomenclatura exigida pela classificação para o tipo de DF-e (NCM/NBS/MISTO/exceções/SEM). */
  async consultarNomenclatura(siglaDfe: string, cClassTrib: string, data: string): Promise<NomenclaturaAberta> {
    const payload = await this.get(`${BASE_DADOS_ABERTOS}/nomenclatura/${encodeURIComponent(siglaDfe)}/${encodeURIComponent(cClassTrib)}?${query({ data })}`);
    if (!payload || typeof payload !== 'object' || typeof (payload as NomenclaturaAberta).nomenclatura !== 'string') throw new Error('Resposta inesperada da API.');
    return payload as NomenclaturaAberta;
  }

  /** Histórico completo de redutores de compra governamental e transferências CBS/IBS. */
  async consultarHistorico(recurso: 'redutores-compra-governamental' | 'transferencias-cbs' | 'transferencias-ibs'): Promise<Transferencia[]> {
    const payload = await this.get(`${BASE_DADOS_ABERTOS}/${recurso}`);
    if (!Array.isArray(payload)) throw new Error('Resposta inesperada da API.');
    return payload as Transferencia[];
  }

  /** Valida se uma NBS (9 dígitos) ou NCM (8 dígitos) é aplicável à classificação na data. */
  async validarAplicavel(tipo: 'nbs' | 'ncm', cClassTrib: string, codigo: string, dataOcorrenciaFatoGerador: string): Promise<ValidacaoAplicavel> {
    const payload = await this.get(`${BASE_DADOS_ABERTOS}/classificacoes-tributarias/${tipo}-aplicavel?${query({ cClassTrib, [tipo]: codigo, dataOcorrenciaFatoGerador })}`);
    if (!payload || typeof payload !== 'object' || typeof (payload as ValidacaoAplicavel).valido !== 'boolean') throw new Error('Resposta inesperada da API.');
    return payload as ValidacaoAplicavel;
  }

  /** Códigos cClassTrib aplicáveis a uma NBS; NBS inexistente retorna 404. */
  async listarClassificacoesPorNbs(nbs: string, data: string): Promise<string[]> {
    const payload = await this.get(`${BASE_DADOS_ABERTOS}/classificacoes-tributarias/nbs?${query({ nbs, data })}`);
    if (!Array.isArray(payload) || !payload.every(c => typeof c === 'string')) throw new Error('Resposta inesperada da API.');
    return payload as string[];
  }

  /** Classificações CBS/IBS filtradas por atores (fornecedor/adquirente) e tipo de DF-e. */
  async consultarClassificacoesPorAtores(data: string, filtro: { fornecedor?: string; adquirente?: string; siglaDfe?: string } = {}): Promise<ClassificacaoTributaria[]> {
    const { payload } = await this.getResposta(`${BASE_DADOS_ABERTOS}/classificacoes-tributarias/cbs-ibs/por-atores?${query({ data, ...filtro })}`);
    if (!Array.isArray(payload) || !payload.every(isClassificacao)) throw new Error('Resposta inesperada da API.');
    return payload;
  }

  /** Versão da aplicação e da base de dados (VERSAO_BASE_DADO). */
  async consultarVersao(): Promise<VersaoApp> {
    const payload = await this.get(`${BASE_DADOS_ABERTOS}/versao`);
    if (!payload || typeof payload !== 'object' || typeof (payload as VersaoApp).versaoDb !== 'string') throw new Error('Resposta inesperada da API.');
    return payload as VersaoApp;
  }

  async calcularObservabilidade(input: RegimeGeralInput): Promise<ObservabilidadeResult> {
    const payload = await this.postPath('/calculadora/observabilidade/regime-geral', input);
    if (!Array.isArray(payload.objetos) || !payload.objetos.every(o => typeof o === 'object' && o !== null && 'estadoItem' in o)) throw new Error('Resposta inesperada da API.');
    return payload as unknown as ObservabilidadeResult;
  }

  /**
   * Apura CBS, IBS e Imposto Seletivo de uma operação no leiaute ROC.
   * @param {RegimeGeralInput} input Operação com itens, documento e local.
   * @returns {Promise<RegimeGeralResult>} Objetos, totais e memória de cálculo.
   * @throws {ApiError} Rejeições 4xx/5xx do pipeline de validação Java.
   */
  async calcularRegimeGeral(input: RegimeGeralInput): Promise<RegimeGeralResult> {
    const payload = await this.postPath('/calculadora/regime-geral', input);
    if (!Array.isArray(payload.objetos) || !payload.objetos.every(o => typeof o === 'object' && o !== null && 'tribCalc' in o)) throw new Error('Resposta inesperada da API.');
    return payload as unknown as RegimeGeralResult;
  }

  /**
   * Lista os tipos de documento XML suportados pelo Java para a operação,
   * conforme TipoDocumento.getDocumentosGeracao/Validacao.
   * @param operacao 'geracao' lista os documentos geráveis; 'validacao' os validáveis.
   * @returns Vetor de TipoDocumentoDTO (nome, mnemonico, versaoNotaTecnica).
   */
  async listarTiposXml(operacao: 'geracao' | 'validacao'): Promise<TipoDocumentoXml[]> {
    const payload = await this.get(`/calculadora/xml/${operacao === 'geracao' ? 'generate' : 'validate'}`);
    const tipos = (payload as { tipos?: unknown })?.tipos;
    if (!Array.isArray(tipos) || !tipos.every(t => typeof t === 'object' && t !== null && 'mnemonico' in t)) throw new Error('Resposta inesperada da API.');
    return tipos as TipoDocumentoXml[];
  }

  /**
   * Gera o grupo tributário XML de um documento a partir do ROC, como o XmlService Java.
   * Encapsula o XML em JSON para preservar a orientação nest_step da API Node.
   * @param tipo Mnemonico do documento (nfe, nfce, cte, cte-simplificado, bpe, bpe-tm, nf3e).
   * @param roc ROC de /calculadora/regime-geral; total exigido em nfe, nfce, bpe-tm e nf3e.
   * @returns XML com recuo JAXB e orientação de uso seguro.
   * @throws {ApiError} Tipo sem geração ou ROC rejeitado pelo backend.
   */
  async gerarXml(tipo: TipoGeracaoXml, roc: XmlRocInput): Promise<XmlGeradoResult> {
    const payload = await this.postPath(`/calculadora/xml/generate?${query({ tipo })}`, roc);
    if (typeof payload.tipo !== 'string' || typeof payload.xml !== 'string' || typeof payload.nest_step !== 'string') throw new Error('Resposta inesperada da API.');
    return payload as XmlGeradoResult;
  }

  /**
   * Valida um XML contra o XSD grupo ou nota do documento, como XmlService.validarXml do Java.
   * @param tipo Mnemonico do documento (inclui nfse, só validável).
   * @param subtipo grupo (grupo tributário) ou nota (documento completo).
   * @param xml Documento UTF-8 enviado como application/xml.
   * @returns Resultado positivo com orientação.
   * @throws {ApiError} XML_INVALIDO com details [{field, linha, coluna, regra}] ou parâmetro inválido.
   */
  async validarXml(tipo: TipoValidacaoXml, subtipo: 'grupo' | 'nota', xml: string): Promise<XmlValidadoResult> {
    const transport = this.transport;
    const response = await transport(`/calculadora/xml/validate?${query({ tipo, subtipo })}`, {
      method: 'POST', headers: { 'content-type': 'application/xml' }, body: xml, signal: AbortSignal.timeout(15000),
    });
    const payload = await response.json();
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) throw new Error('Resposta inesperada da API.');
    if (!response.ok) throw new ApiError(payload.error?.message || 'Falha na API.', payload.error?.code || 'HTTP_ERROR', payload.error?.details || [], payload.nest_step || 'Tente novamente.');
    if (payload.valido !== true || typeof payload.tipo !== 'string' || typeof payload.nest_step !== 'string') throw new Error('Resposta inesperada da API.');
    return payload as XmlValidadoResult;
  }

  /** Descrição catalogada de um código de erro REG/CAL/VAL; desconhecido dispara ApiError 404. */
  async consultarErro(codigo: string): Promise<ErroDescricao> {
    const payload = await this.get(`/calculadora/observabilidade/erros?${query({ codigo })}`);
    if (!payload || typeof payload !== 'object' || typeof (payload as ErroDescricao).codigo !== 'string' || typeof (payload as ErroDescricao).titulo !== 'string') throw new Error('Resposta inesperada da API.');
    return payload as ErroDescricao;
  }

  /** Resolve a URL de download da plataforma; null quando ela existe sem URL configurada (204 do Java). */
  async resolverUrlDownload(platform: string): Promise<{ platform: string; downloadUrl: string | null }> {
    const transport = this.transport;
    const response = await transport(`/calculadora/download/url?${query({ platform })}`, { signal: AbortSignal.timeout(15000) });
    if (response.status === 204) return { platform, downloadUrl: null };
    const payload = await response.json();
    if (!response.ok) {
      const erro = (payload as { error?: { message?: string; code?: string; details?: { field?: string }[] }; nest_step?: string })?.error;
      throw new ApiError(erro?.message || 'Falha na API.', erro?.code || 'HTTP_ERROR', erro?.details || [], (payload as { nest_step?: string })?.nest_step || 'Tente novamente.');
    }
    if (!payload || typeof payload !== 'object' || typeof (payload as { downloadUrl?: unknown }).downloadUrl !== 'string') throw new Error('Resposta inesperada da API.');
    return { platform, downloadUrl: (payload as { downloadUrl: string }).downloadUrl };
  }

  /** Comparativo de versões local × online do modo offline (VersaoOfflineOutput). */
  async consultarStatusVersao(): Promise<VersaoStatus> {
    const payload = await this.get('/versao/status');
    if (!payload || typeof payload !== 'object' || typeof (payload as VersaoStatus).aplicacaoAtualizada !== 'boolean') throw new Error('Resposta inesperada da API.');
    return payload as VersaoStatus;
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
    return (await this.getResposta(path)).payload;
  }

  private async getResposta(path: string): Promise<{ payload: unknown; headers: Headers }> {
    const transport = this.transport;
    const response = await transport(path, { signal: AbortSignal.timeout(15000) });
    const payload = await response.json();
    if (!response.ok) {
      const erro = (payload as { error?: { message?: string; code?: string; details?: { field?: string }[] }; nest_step?: string })?.error;
      throw new ApiError(erro?.message || 'Falha na API.', erro?.code || 'HTTP_ERROR', erro?.details || [], (payload as { nest_step?: string })?.nest_step || 'Tente novamente.');
    }
    return { payload, headers: response.headers };
  }

  private async post(kind: string, input: CalculationInput | UnifiedCalculationInput | NfseCalculationInput): Promise<Record<string, unknown>> {
    return this.postPath(`/calculadora/base-calculo/${kind}`, input);
  }

  private async postPath(path: string, input: unknown): Promise<Record<string, unknown>> {
    const transport = this.transport;
    const response = await transport(path, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(input), signal: AbortSignal.timeout(15000),
    });
    const payload = await response.json();
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) throw new Error('Resposta inesperada da API.');
    if (!response.ok && Array.isArray(payload.errors)) {
      const primeiro = payload.errors[0] ?? {};
      throw new ApiError(`${primeiro.code ?? 'ERRO'}: ${primeiro.detail ?? 'Erros de validação.'}`, 'BUSINESS_VALIDATION', payload.errors, payload.nest_step || 'Corrija os campos apontados.');
    }
    if (!response.ok) throw new ApiError(payload.error?.message || 'Falha na API.', payload.error?.code || 'HTTP_ERROR', payload.error?.details || [], payload.nest_step || 'Tente novamente.');
    return payload;
  }
}

export class ClientFactory {
  static createCalculator(transport: typeof fetch = fetch): CalculatorClient {
    return new CalculatorClient(transport);
  }
}
