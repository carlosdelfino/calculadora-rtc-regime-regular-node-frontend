/**
 * Apresenta os dados abertos de situações (CST) e classificações tributárias
 * (cClassTrib): árvore CST → classificações por DF-e, detalhe de uma
 * classificação, listagem por CST e validade para um tipo de DF-e.
 * Delega toda decisão fiscal ao backend; o navegador apenas exibe o contrato.
 * Author: Carlos Delfino
 * Email: consultoria@carlosdelfino.eti.br
 * WhatsApp: +55 (85) 98520-5490
 */
import { useState } from 'react';
import type { FormEvent } from 'react';
import { ApiError, ClientFactory } from '../../api/client.ts';
import type { ClassificacaoTributaria, ClassificacoesLista, ConjuntoTributos, SituacaoAninhada, ValidadeDfe } from '../../api/client.ts';

const client = ClientFactory.createCalculator();

type Saida =
  | { tipo: 'arvore'; valor: SituacaoAninhada[] }
  | { tipo: 'lista'; valor: ClassificacoesLista }
  | { tipo: 'classificacao'; valor: ClassificacaoTributaria }
  | { tipo: 'validade'; valor: ValidadeDfe };

/** Siglas exibidas como apresentadas no TIPO_DFE; o backend normaliza qualquer grafia. */
const siglasDfe = ['NF-e', 'NFC-e', 'NFS-e', 'CT-e', 'CT-e OS', 'BP-e', 'NF3-e', 'NFCom', 'NFAg', 'NFGas', 'Duimp'];

/** Cenários de uso: cada um preenche um formulário com um caso real do catálogo Flyway. */
const cenarios = [
  { label: 'Medicamentos (200032) · redução de 60%', conjunto: 'cbs-ibs', cClassTrib: '200032', data: '2026-01-01', sigla: 'NFS-e' },
  { label: 'Tributação integral (000001) · NFS-e', conjunto: 'cbs-ibs', cClassTrib: '000001', data: '2026-01-01', sigla: 'NFS-e' },
  { label: 'Simples Nacional sem receita bruta (410002)', conjunto: 'cbs-ibs', cClassTrib: '410002', data: '2026-08-07', sigla: 'NF-e' },
  { label: 'Imposto Seletivo (000001) · 2027', conjunto: 'is', cClassTrib: '000001', data: '2027-01-01', sigla: 'NF-e' },
  { label: 'Classificação inexistente · erro 404', conjunto: 'cbs-ibs', cClassTrib: '999999', data: '2026-01-01', sigla: 'NF-e' },
] as const;

const simNao = (valor: boolean) => (valor ? 'sim' : 'não');
const percentual = (valor?: number) => (valor === undefined ? '—' : `${valor}%`);

/**
 * Renderiza o exemplo de classificações tributárias com três formulários
 * independentes e um painel único de resultados.
 * @param props Callback para impedir troca de exemplo durante uma chamada.
 * @returns Formulários e painel de resultados.
 */
export function ClassificacoesCalculator({ onBusyChange }: { onBusyChange: (busy: boolean) => void }) {
  const [cenario, setCenario] = useState(0);
  const [revision, setRevision] = useState(0);
  const [modoLista, setModoLista] = useState<'arvore' | 'todas' | 'cst'>('arvore');
  const [saida, setSaida] = useState<Saida | null>(null);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const atual = cenarios[cenario];

  async function run(acao: () => Promise<Saida>) {
    setPending(true); onBusyChange(true); setSaida(null); setError('');
    try { setSaida(await acao()); }
    catch (failure) { setError(failure instanceof ApiError ? `${failure.code}: ${failure.message} ${failure.details.map(detail => detail.field).filter(Boolean).join(', ')}. ${failure.nextStep}` : 'Não foi possível acessar a API. Verifique a conexão e tente novamente.'); }
    finally { setPending(false); onBusyChange(false); }
  }

  const campos = (event: FormEvent<HTMLFormElement>) => { event.preventDefault(); return Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>; };

  async function listar(event: FormEvent<HTMLFormElement>) {
    const v = campos(event);
    const conjunto = v.conjunto as ConjuntoTributos;
    await run(async () => {
      if (modoLista === 'arvore') return { tipo: 'arvore', valor: await client.consultarCstsComClassificacoes(conjunto, v.data, v.siglaDfe || undefined) };
      if (modoLista === 'cst') return { tipo: 'lista', valor: { itens: await client.consultarClassificacoesPorCst(conjunto, v.cst, v.data), dadosSimulados: null } };
      return { tipo: 'lista', valor: await client.consultarClassificacoes(conjunto, v.data) };
    });
  }

  async function detalhar(event: FormEvent<HTMLFormElement>) {
    const v = campos(event);
    await run(async () => ({ tipo: 'classificacao', valor: await client.consultarClassificacaoPorCodigo(v.conjunto as ConjuntoTributos, v.cClassTrib, v.data) }));
  }

  async function validar(event: FormEvent<HTMLFormElement>) {
    const v = campos(event);
    await run(async () => ({ tipo: 'validade', valor: await client.consultarValidadeDfe(v.siglaDfe, v.cClassTrib, v.data) }));
  }

  const restaurar = (indice: number) => { setCenario(indice); setRevision(revision + 1); setSaida(null); setError(''); };
  const seletorConjunto = (valor: string, rotulo: string) => <label>Tributos<select name="conjunto" aria-label={rotulo} defaultValue={valor}>
    <option value="cbs-ibs">CBS/IBS</option>
    <option value="is">Imposto Seletivo</option>
  </select></label>;

  return <section className="workspace">
    <div key={revision}>
      <h2>Dados abertos · situações e classificações tributárias</h2>
      <p>CST e cClassTrib vigentes por data, com tratamento tributário, percentuais de redução, créditos e tipos de DF-e admitidos — o mesmo catálogo usado por integradores para montar documentos fiscais.</p>
      <div className="scenario-picker"><label>Cenário de uso<select aria-label="Cenário de uso" disabled={pending} value={cenario} onChange={event => restaurar(Number(event.target.value))}>{cenarios.map((item, index) => <option key={item.label} value={index}>{item.label}</option>)}</select></label><button disabled={pending} onClick={() => restaurar(cenario)}>Restaurar cenário</button></div>
      <form onSubmit={detalhar}>
        <fieldset disabled={pending}>
          <h3>Detalhar classificação</h3>
          <div className="fields">
            {seletorConjunto(atual.conjunto, 'Tributos do detalhe')}
            <label>cClassTrib<input name="cClassTrib" aria-label="cClassTrib" pattern="[0-9]{6}" defaultValue={atual.cClassTrib} required /></label>
            <label>Data<input name="data" type="date" defaultValue={atual.data} required /></label>
          </div>
          <button type="submit">{pending ? 'Consultando…' : 'Detalhar'}</button>
        </fieldset>
      </form>
      <form onSubmit={validar}>
        <fieldset disabled={pending}>
          <h3>Validar classificação CBS/IBS para um DF-e</h3>
          <div className="fields">
            <label>DF-e<select name="siglaDfe" aria-label="DF-e para validação" defaultValue={atual.sigla}>{siglasDfe.map(sigla => <option key={sigla}>{sigla}</option>)}</select></label>
            <label>cClassTrib<input name="cClassTrib" aria-label="cClassTrib para validação" pattern="[0-9]{6}" defaultValue={atual.cClassTrib} required /></label>
            <label>Data<input name="data" type="date" defaultValue={atual.data} required /></label>
          </div>
          <button type="submit">{pending ? 'Validando…' : 'Validar para DF-e'}</button>
        </fieldset>
      </form>
      <form onSubmit={listar}>
        <fieldset disabled={pending}>
          <h3>Listar classificações</h3>
          <div className="fields">
            <label>Visão<select aria-label="Visão" value={modoLista} onChange={event => setModoLista(event.target.value as typeof modoLista)}>
              <option value="arvore">Árvore CST → classificações</option>
              <option value="todas">Todas as classificações vigentes</option>
              <option value="cst">Classificações de um CST</option>
            </select></label>
            {seletorConjunto(atual.conjunto, 'Tributos da listagem')}
            {modoLista === 'arvore' && <label>Filtrar por DF-e<select name="siglaDfe" aria-label="Filtrar por DF-e" defaultValue=""><option value="">Todos</option>{siglasDfe.map(sigla => <option key={sigla}>{sigla}</option>)}</select></label>}
            {modoLista === 'cst' && <label>CST<input name="cst" aria-label="CST" pattern="[0-9]{3}" defaultValue="000" required /></label>}
            <label>Data<input name="data" type="date" defaultValue={atual.data} required /></label>
          </div>
          <button type="submit">{pending ? 'Listando…' : 'Listar'}</button>
        </fieldset>
      </form>
    </div>
    <aside aria-live="polite" aria-busy={pending}>
      <span className="eyebrow">CLASSIFICAÇÕES</span><h2>Resultado</h2>
      {error && <p role="alert" className="error">{error}</p>}
      {saida?.tipo === 'classificacao' && <dl className="base-results">
        <div><dt>{saida.valor.codigo}</dt><dd><output>{saida.valor.descricaoTratamentoTributario ?? '—'}</output></dd></div>
        <div><dt>Descrição</dt><dd>{saida.valor.descricao}</dd></div>
        <div><dt>Tipo de alíquota · nomenclatura</dt><dd>{saida.valor.tipoAliquota ?? '—'} · {saida.valor.nomenclatura ?? '—'}</dd></div>
        <div><dt>Redução CBS / IBS UF / IBS Mun</dt><dd>{percentual(saida.valor.percentualReducaoCbs)} / {percentual(saida.valor.percentualReducaoIbsUf)} / {percentual(saida.valor.percentualReducaoIbsMun)}</dd></div>
        <div><dt>Apropriação de crédito pelo adquirente (CBS / IBS)</dt><dd>{simNao(saida.valor.indicaApropriacaoCreditoAdquirenteCbs)} / {simNao(saida.valor.indicaApropriacaoCreditoAdquirenteIbs)}</dd></div>
        <div><dt>Crédito da operação antecedente</dt><dd>{saida.valor.creditoOperacaoAntecedente ?? '—'}</dd></div>
        {saida.valor.tipoReceitaBrutaSimplesNacional !== undefined && <div><dt>Tipo de receita bruta do Simples Nacional</dt><dd>{saida.valor.tipoReceitaBrutaSimplesNacional}</dd></div>}
        <div><dt>DF-e admitidos</dt><dd>{saida.valor.tiposDfeClassificacao.map(t => `${t.sigla} (${t.tipo})`).join(', ') || '—'}</dd></div>
      </dl>}
      {saida?.tipo === 'validade' && <dl className="base-results">
        <div><dt>Válida para {saida.valor.siglaDfeInformado}</dt><dd><output>{simNao(saida.valor.validoParaSiglaDfeInformado)}</output></dd></div>
        <div><dt>Nomenclatura</dt><dd>{saida.valor.nomenclatura ?? '—'}</dd></div>
        <div><dt>Exige grupo IBS/CBS · tributação regular</dt><dd>{simNao(saida.valor.exigeGrupoIbsCbs)} · {simNao(saida.valor.exigeGrupoTributacaoRegular)}</dd></div>
        <div><dt>Permite diferimento · crédito presumido</dt><dd>{simNao(saida.valor.permiteDiferimento)} · {simNao(saida.valor.possibilidadeCreditoPresumido)}</dd></div>
      </dl>}
      {saida?.tipo === 'arvore' && <><output>{saida.valor.length} CSTs · {saida.valor.reduce((total, cst) => total + cst.classificacoesTributarias.length, 0)} classificações</output>
        {saida.valor.map(cst => <details key={cst.codigo}><summary>{cst.codigo} · {cst.descricao} ({cst.classificacoesTributarias.length})</summary><ul className="result-list">{cst.classificacoesTributarias.map(c => <li key={c.codigo}><strong>{c.codigo}</strong> · {c.descricao}</li>)}</ul></details>)}</>}
      {saida?.tipo === 'lista' && <><output>{saida.valor.itens.length} classificações</output>
        {saida.valor.dadosSimulados !== null && <p className="notice">Dados simulados (x-warning-dados-simulados = {saida.valor.dadosSimulados}): alíquotas do IS a partir de 2027 ainda não definidas em lei.</p>}
        <table className="result-table"><thead><tr><th>cClassTrib</th><th>Tratamento</th><th>Redução CBS</th><th>DF-e</th></tr></thead><tbody>{saida.valor.itens.slice(0, 40).map((c, index) => <tr key={`${c.codigo}-${index}`}><td>{c.codigo}</td><td>{c.descricaoTratamentoTributario ?? '—'}</td><td>{percentual(c.percentualReducaoCbs)}</td><td>{c.tiposDfeClassificacao.length}</td></tr>)}</tbody></table>
        {saida.valor.itens.length > 40 && <p>…e mais {saida.valor.itens.length - 40} classificações.</p>}</>}
      {saida && <details><summary>Ver contrato JSON</summary><pre>{JSON.stringify(saida.valor, null, 2)}</pre></details>}
      {!saida && !error && <p>Escolha um cenário de uso e detalhe, valide ou liste as classificações.</p>}
      <hr /><h3>Política desta operação</h3><p>Classificação inexistente na data retorna 404; sigla de DF-e desconhecida retorna 422 (depois da busca da classificação, como no Java). A árvore CST usa cache público de 1 hora. Classificações do IS a partir de 2027 emitem x-warning-dados-simulados.</p>
      <a href="/swagger">Swagger</a> · <a href="/redoc">ReDoc</a> · <a href="/openapi.json">OpenAPI</a>
    </aside>
  </section>;
}
