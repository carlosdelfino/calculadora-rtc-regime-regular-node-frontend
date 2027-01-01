/**
 * Apresenta a apuração final de tributos portada do CalculadoraService Java:
 * POST /calculadora/regime-geral com CBS, IBS UF/municipal e Imposto Seletivo
 * no leiaute ROC, incluindo memória de cálculo e totais agregados.
 * Delega todo o cálculo ao backend; o navegador apenas monta a requisição.
 * Author: Carlos Delfino
 * Email: consultoria@carlosdelfino.eti.br
 * WhatsApp: +55 (85) 98520-5490
 */
import { useState } from 'react';
import type { FormEvent } from 'react';
import { ApiError, ClientFactory } from '../../api/client.ts';
import type { RegimeGeralInput, RegimeGeralResult, ObservabilidadeResult } from '../../api/client.ts';

const client = ClientFactory.createCalculator();

/** Cenários restauráveis cobrindo sucesso, simulação e caminhos de erro. */
const cenarios: Record<string, RegimeGeralInput> = {
  'Tributação integral 2026 (NF-e, NCM)': {
    municipio: 2611606, uf: 'PE', tpDoc: 55, dhFatoGerador: '2026-01-15T10:00:00',
    itens: [{ numero: 1, ncm: '04011010', cst: '000', cClassTrib: '000001', baseCalculo: '100.00' }],
  },
  'Alíquotas de referência 2027 (catálogo)': {
    municipio: 2611606, uf: 'PE', tpDoc: 55, dhFatoGerador: '2027-06-01T00:00:00',
    itens: [{ numero: 1, ncm: '04011010', cst: '000', cClassTrib: '000001', baseCalculo: '100.00' }],
  },
  'Alíquotas nominais 2028 (simulado)': {
    municipio: 2611606, uf: 'PE', tpDoc: 55, dhFatoGerador: '2028-06-01T00:00:00',
    itens: [{ numero: 1, ncm: '04011010', cst: '000', cClassTrib: '000001', baseCalculo: '100.00', aliquotasNominais: { cbs: 9, ibsEstadual: 0.5, ibsMunicipal: 0.5 } }],
  },
  'Imposto Seletivo sobre cigarro (2028)': {
    municipio: 2611606, uf: 'PE', tpDoc: 55, dhFatoGerador: '2028-06-01T00:00:00',
    itens: [{
      numero: 1, ncm: '24021000', cst: '000', cClassTrib: '000001', baseCalculo: '200.00',
      impostoSeletivo: { cst: '000', cClassTrib: '000001', baseCalculo: '200.00', quantidade: '10', unidade: 'UN' },
      aliquotasNominais: { cbs: 9, ibsEstadual: 0.5, ibsMunicipal: 0.5, impostoSeletivo: { adValorem: 25 } },
    }],
  },
  'Erro: NCM e NBS simultâneos': {
    municipio: 2611606, uf: 'PE', tpDoc: 55, dhFatoGerador: '2026-01-15T10:00:00',
    itens: [{ numero: 1, ncm: '04011010', nbs: '122012000', cst: '000', cClassTrib: '000001', baseCalculo: '100.00' }],
  },
  'Erro: classificação inexistente': {
    municipio: 2611606, uf: 'PE', tpDoc: 55, dhFatoGerador: '2026-01-15T10:00:00',
    itens: [{ numero: 1, ncm: '04011010', cst: '000', cClassTrib: '999999', baseCalculo: '100.00' }],
  },
};

/**
 * Renderiza o formulário ROC e os totais apurados pelo backend.
 * @param props Callback para impedir troca de exemplo durante uma chamada.
 * @returns {import('react').JSX.Element} Formulário e painel de resultados.
 */
export function RegimeGeralCalculator({ onBusyChange }: { onBusyChange: (busy: boolean) => void }) {
  const [entrada, setEntrada] = useState<RegimeGeralInput>(cenarios['Tributação integral 2026 (NF-e, NCM)']);
  const [saida, setSaida] = useState<RegimeGeralResult | null>(null);
  const [lote, setLote] = useState<ObservabilidadeResult | null>(null);
  const [error, setError] = useState('');

  async function demonstrarLote() {
    setPending(true); onBusyChange(true); setError(''); setLote(null);
    const exemplo = cenarios['Tributação integral 2026 (NF-e, NCM)'];
    try {
      setLote(await client.calcularObservabilidade({ ...exemplo, id: 'demo-obs-1', versao: '0.0.1', itens: [
        exemplo.itens[0],
        { ...exemplo.itens[0], numero: 2, cClassTrib: '999999' },
        { ...exemplo.itens[0], numero: 3, cst: '12', cClassTrib: 'abc', baseCalculo: '-5' },
        { ...exemplo.itens[0], numero: 4, nbs: '122012000' },
        { ...exemplo.itens[0], numero: 5, cst: '999' },
        { ...exemplo.itens[0], numero: 6, baseCalculo: undefined },
        { ...exemplo.itens[0], numero: 7, tributacaoRegular: { cst: '000', cClassTrib: '000001' } },
      ] }));
    } catch (failure) {
      setError(failure instanceof ApiError ? failure.message : 'Não foi possível acessar a API.');
    } finally { setPending(false); onBusyChange(false); }
  }

  const [errosGlobais, setErrosGlobais] = useState<ApiError['details'] | null>(null);

  /** Demonstra erros globais: operação interrompida com lista errors[] no leiaute ErroDetalhe do Java. */
  async function demonstrarErroGlobal() {
    setPending(true); onBusyChange(true); setError(''); setLote(null); setErrosGlobais(null);
    const exemplo = cenarios['Tributação integral 2026 (NF-e, NCM)'];
    try {
      await client.calcularObservabilidade({ ...exemplo, id: 'demo-obs-2', versao: '0.0.1', municipio: 9999999, itens: [exemplo.itens[0]] });
    } catch (failure) {
      if (failure instanceof ApiError && failure.details.length) setErrosGlobais(failure.details);
      else setError(failure instanceof ApiError ? failure.message : 'Não foi possível acessar a API.');
    } finally { setPending(false); onBusyChange(false); }
  }
  const [pending, setPending] = useState(false);

  async function apurar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const v = Object.fromEntries(new FormData(event.currentTarget));
    const input: RegimeGeralInput = {
      municipio: Number(v.municipio), uf: String(v.uf) || undefined, tpDoc: Number(v.tpDoc) || undefined,
      dhFatoGerador: `${v.data}T${v.hora || '00:00:00'}`,
      itens: [{
        numero: Number(v.numero), ncm: String(v.ncm) || undefined, nbs: String(v.nbs) || undefined,
        cst: String(v.cst), cClassTrib: String(v.cClassTrib),
        baseCalculo: String(v.baseCalculo) || undefined,
        quantidade: String(v.quantidade) || undefined, unidade: String(v.unidade) || undefined,
        aliquotasNominais: v.simulado === 'sim' ? { cbs: Number(v.aliqCbs), ibsEstadual: Number(v.aliqIbsUf), ibsMunicipal: Number(v.aliqIbsMun) } : undefined,
      }],
    };
    setPending(true); onBusyChange(true); setSaida(null); setError('');
    try { setSaida(await client.calcularRegimeGeral(input)); }
    catch (failure) {
      setError(failure instanceof ApiError ? `${failure.code}: ${failure.message} ${failure.nextStep}` : 'Não foi possível acessar a API. Verifique a conexão e tente novamente.');
    } finally { setPending(false); onBusyChange(false); }
  }

  const item0 = entrada.itens[0];
  const trib = saida?.objetos?.[0]?.tribCalc;
  const g = trib?.IBSCBS?.gIBSCBS;
  const is = trib?.IS;

  return <section className="workspace">
    <div>
      <h2>Apuração de tributos (regime geral)</h2>
      <p>Pipeline final portado do Java: resolve classificação, tratamento e alíquotas vigentes e apura CBS, IBS e Imposto Seletivo no leiaute ROC.</p>
      <form key={JSON.stringify(entrada)} onSubmit={apurar}>
        <fieldset disabled={pending}>
          <h3>Operação</h3>
          <div className="fields">
            <label>Município (IBGE)<input name="municipio" inputMode="numeric" pattern="[0-9]{7}" defaultValue={String(entrada.municipio)} required /></label>
            <label>UF<input name="uf" pattern="[A-Z]{2}" defaultValue={entrada.uf} /></label>
            <label>Documento (tpDoc)<input name="tpDoc" inputMode="numeric" defaultValue={String(entrada.tpDoc ?? 55)} /></label>
            <label>Data do fato gerador<input name="data" type="date" defaultValue={(entrada.dhFatoGerador ?? '').slice(0, 10)} required /></label>
            <label>Hora<input name="hora" type="time" step="1" defaultValue={(entrada.dhFatoGerador ?? 'T10:00:00').slice(11)} /></label>
          </div>
          <h3>Item</h3>
          <div className="fields">
            <label>Número<input name="numero" inputMode="numeric" defaultValue={String(item0.numero)} required /></label>
            <label>NCM<input name="ncm" inputMode="numeric" defaultValue={item0.ncm} /></label>
            <label>NBS<input name="nbs" inputMode="numeric" defaultValue={item0.nbs} /></label>
            <label>CST<input name="cst" inputMode="numeric" defaultValue={item0.cst} required /></label>
            <label>cClassTrib<input name="cClassTrib" inputMode="numeric" defaultValue={item0.cClassTrib} required /></label>
            <label>Base de cálculo<input name="baseCalculo" inputMode="decimal" defaultValue={item0.baseCalculo} required /></label>
            <label>Quantidade<input name="quantidade" inputMode="decimal" defaultValue={item0.quantidade} /></label>
            <label>Unidade<input name="unidade" defaultValue={item0.unidade} /></label>
          </div>
          <h3>Simulação de alíquotas nominais (a partir de 2028)</h3>
          <div className="fields">
            <label>Informar nominais?<select aria-label="Informar nominais" name="simulado" defaultValue={item0.aliquotasNominais ? 'sim' : 'nao'}><option value="nao">Não</option><option value="sim">Sim</option></select></label>
            <label>CBS %<input name="aliqCbs" inputMode="decimal" defaultValue={String(item0.aliquotasNominais?.cbs ?? 9)} /></label>
            <label>IBS UF %<input name="aliqIbsUf" inputMode="decimal" defaultValue={String(item0.aliquotasNominais?.ibsEstadual ?? 0.5)} /></label>
            <label>IBS Mun %<input name="aliqIbsMun" inputMode="decimal" defaultValue={String(item0.aliquotasNominais?.ibsMunicipal ?? 0.5)} /></label>
          </div>
          <button type="submit" disabled={pending}>{pending ? 'Apurando…' : 'Apurar tributos'}</button>
        </fieldset>
      </form>
      <h3>Observabilidade por item</h3>
      <p>Exemplo de lote misto: item calculado, classificação inexistente (REG-005), violações estruturais acumuladas (VAL), NCM/NBS simultâneos (REG-001), CST inexistente (REG-004) e base de cálculo ausente (REG-025) e tributação regular indevida (REG-022). Os erros de negócio apontam o campo responsável, como <code>#/itens/5/baseCalculo</code> e <code>#/itens/6/tributacaoRegular</code>; o total considera apenas o item válido e erros globais continuam interrompendo a operação.</p>
      <button type="button" disabled={pending} onClick={demonstrarLote}>Executar lote misto</button>
      <button type="button" disabled={pending} onClick={demonstrarErroGlobal}>Executar com erro global</button>
      {lote && <section aria-label="Resultado do lote"><ul>{lote.objetos.map((item, index) => <li key={index}>Item {item.nObj}: {item.estadoItem}{item.erros?.map(erro => <p key={erro.pointer}>{erro.code}: {erro.detail} ({erro.pointer})</p>)}</li>)}</ul><pre>{JSON.stringify(lote, null, 2)}</pre></section>}
      {errosGlobais && <section aria-label="Erros globais"><p>Erros globais (HTTP 422) interrompem a operação; cada erro traz <code>type</code> com o catálogo e <code>pointer</code> com o campo:</p><ul>{errosGlobais.map((erro, index) => <li key={index}>{erro.code}: {erro.detail} ({erro.pointer})</li>)}</ul><pre>{JSON.stringify(errosGlobais, null, 2)}</pre></section>}
      <details>
        <summary>Cenários restauráveis</summary>
        <ul className="result-list">{Object.entries(cenarios).map(([nome, valor]) => <li key={nome}>
          <button type="button" disabled={pending} onClick={() => setEntrada(valor)}>{nome}</button>
        </li>)}</ul>
      </details>
    </div>
    <aside aria-live="polite" aria-busy={pending}>
      <span className="eyebrow">REGIME GERAL</span><h2>Resultado</h2>
      {error && <p role="alert" className="error">{error}</p>}
      {g && <dl className="base-results">
        <div><dt>Base de cálculo</dt><dd><output>{g.vBC}</output></dd></div>
        <div><dt>CBS ({g.gCBS?.pCBS}%)</dt><dd><output>{g.gCBS?.vCBS}</output></dd></div>
        <div><dt>IBS UF ({g.gIBSUF?.pIBSUF}%)</dt><dd><output>{g.gIBSUF?.vIBSUF}</output></dd></div>
        <div><dt>IBS Município ({g.gIBSMun?.pIBSMun}%)</dt><dd><output>{g.gIBSMun?.vIBSMun}</output></dd></div>
        <div><dt>IBS total</dt><dd><output>{g.vIBS}</output></dd></div>
        {is && <>
          <div><dt>IS ({is.pIS}% ad valorem)</dt><dd><output>{is.vIS}</output></dd></div>
          <div><dt>IS ad rem ({is.adRemIS}/un)</dt><dd><output>{is.qTrib} {is.uTrib}</output></dd></div>
        </>}
        <div><dt>Simulado</dt><dd><output>{saida?.objetos?.[0]?.calculoSimulado ? 'sim' : 'não'}</output></dd></div>
      </dl>}
      {trib?.IBSCBS?.memoriaCalculo?.cbs && <details open><summary>Memória de cálculo (CBS)</summary><p>{trib.IBSCBS.memoriaCalculo.cbs}</p></details>}
      {is?.memoriaCalculo && <details><summary>Memória de cálculo (IS)</summary><p>{is.memoriaCalculo}</p></details>}
      {saida && <details><summary>Ver contrato JSON</summary><pre>{JSON.stringify(saida, null, 2)}</pre></details>}
      {!saida && !error && <p>Execute uma apuração ou restaure um cenário para ver o resultado.</p>}
      <hr /><h3>Política desta operação</h3><p>O backend resolve a classificação tributária, o tratamento vigente e as alíquotas publicadas do catálogo Flyway, avaliando as expressões do tratamento com decimais exatos — sem eval. NCM e NBS são mutuamente exclusivos; o documento fiscal define a nomenclatura exigida. Até 2027 as alíquotas de referência vêm do catálogo (em 2027: CBS 10,4%, IBS UF/Mun 0,05%) e não podem ser informadas; a partir de 2028 as alíquotas nominais são obrigatórias para CSTs do grupo IBS/CBS e marcam o item como simulado (regra do Java 1.8.0).</p>
      <a href="/swagger">Swagger</a> · <a href="/redoc">ReDoc</a> · <a href="/openapi.json">OpenAPI</a>
    </aside>
  </section>;
}
