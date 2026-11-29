/**
 * Apresenta os serviços de apoio NFS-e: base simples, validação de indicador e
 * consultas de catálogo (local da operação, indicadores, locais e situações por
 * NBS). Delega toda decisão fiscal ao backend; o navegador não replica regras.
 * Author: Carlos Delfino
 * Email: consultoria@carlosdelfino.eti.br
 * WhatsApp: +55 (85) 98520-5490
 */
import { useState } from 'react';
import type { FormEvent } from 'react';
import { ApiError, ClientFactory } from '../../api/client.ts';
import type { NfseBaseResult, NfseCodigoDescricao, NfseIndicador, NfseLocalOperacao, NfseSituacaoClassificacao, NfseValidacaoResult } from '../../api/client.ts';

const client = ClientFactory.createCalculator();

type Saida =
  | { tipo: 'base'; valor: NfseBaseResult }
  | { tipo: 'validacao'; valor: NfseValidacaoResult }
  | { tipo: 'local'; valor: NfseLocalOperacao }
  | { tipo: 'indicadores'; valor: NfseIndicador[] }
  | { tipo: 'locais'; valor: NfseCodigoDescricao[] }
  | { tipo: 'situacoes'; valor: NfseSituacaoClassificacao[] };

const cenariosBase = [
  { label: 'Vetor oficial · 70.75', anoFatoGerador: '2026', valorServico: '100.00', descontoIncondicional: '5.00', vCalcReeRepRes: '6.00', vCalcDedRedIBSCBS: '4.00', iss: '5.00', pis: '1.65', cofins: '7.60' },
  { label: 'Vigência 2033 · 90.00', anoFatoGerador: '2033', valorServico: '100.00', descontoIncondicional: '5.00', vCalcReeRepRes: '3.00', vCalcDedRedIBSCBS: '2.00', iss: '', pis: '', cofins: '' },
  { label: 'Base negativa · erro 422', anoFatoGerador: '2026', valorServico: '10.00', descontoIncondicional: '50.00', vCalcReeRepRes: '', vCalcDedRedIBSCBS: '', iss: '', pis: '', cofins: '' },
  { label: 'PIS em 2027 · erro 422', anoFatoGerador: '2027', valorServico: '100.00', descontoIncondicional: '', vCalcReeRepRes: '', vCalcDedRedIBSCBS: '', iss: '', pis: '1.00', cofins: '2.00' },
];

const camposBase = [
  ['valorServico', 'Valor do serviço'], ['descontoIncondicional', 'Desconto incondicional'], ['vCalcReeRepRes', 'Reembolso/repasse (vCalcReeRepRes)'],
  ['vCalcDedRedIBSCBS', 'Dedução/redução IBS-CBS'], ['iss', 'ISS'], ['pis', 'PIS'], ['cofins', 'COFINS'],
] as const;

/**
 * Renderiza o exemplo de apoio NFS-e com três operações: base simples,
 * validação da combinação do indicador e consultas de catálogo.
 * @param props Callback para impedir troca de exemplo durante uma chamada.
 * @returns Formulários e painel de resultados.
 */
export function NfseApoioCalculator({ onBusyChange }: { onBusyChange: (busy: boolean) => void }) {
  const [cenario, setCenario] = useState(0);
  const [revision, setRevision] = useState(0);
  const [consulta, setConsulta] = useState<'local' | 'indicadores' | 'situacoes' | 'locais'>('local');
  const [saida, setSaida] = useState<Saida | null>(null);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const preset = cenariosBase[cenario];

  async function run(acao: () => Promise<Saida>) {
    setPending(true); onBusyChange(true); setSaida(null); setError('');
    try { setSaida(await acao()); }
    catch (failure) { setError(failure instanceof ApiError ? `${failure.code}: ${failure.message} ${failure.details.map(detail => detail.field).filter(Boolean).join(', ')}. ${failure.nextStep}` : 'Não foi possível acessar a API. Verifique a conexão e tente novamente.'); }
    finally { setPending(false); onBusyChange(false); }
  }

  async function calcularBase(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const v = Object.fromEntries(new FormData(event.currentTarget));
    const input = { anoFatoGerador: Number(v.anoFatoGerador), ...Object.fromEntries(camposBase.map(([campo]) => [campo, String(v[campo] ?? '')]).filter(([, valor]) => valor !== '')) };
    await run(async () => ({ tipo: 'base', valor: await client.calcularBaseNfse(input as never) }));
  }

  async function validar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const v = Object.fromEntries(new FormData(event.currentTarget));
    await run(async () => ({
      tipo: 'validacao',
      valor: await client.validarIndicadorOperacao({ nbs: String(v.nbs), cClassTrib: String(v.cClassTrib), cIndOp: String(v.cIndOp), cTribNac: String(v.cTribNac) || undefined, dataOcorrenciaFatoGerador: String(v.dataValidacao) }),
    }));
  }

  async function consultar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const v = Object.fromEntries(new FormData(event.currentTarget));
    await run(async () => {
      if (consulta === 'local') return { tipo: 'local', valor: await client.consultarLocalOperacao(String(v.cIndOpConsulta), String(v.dataConsulta)) };
      if (consulta === 'indicadores') return { tipo: 'indicadores', valor: await client.consultarIndicadoresOperacao(String(v.dataConsulta), String(v.nbsConsulta) || undefined) };
      if (consulta === 'situacoes') return { tipo: 'situacoes', valor: await client.consultarSituacoesClassificacoes(String(v.nbsConsulta), String(v.dataConsulta)) };
      return { tipo: 'locais', valor: await client.consultarLocais(v.recursoLocais === 'incidencia' ? 'locais-incidencia' : 'locais-fornecimento', String(v.codigoLocal) || undefined) };
    });
  }

  return <section className="workspace">
    <div>
      <h2>Apoio NFS-e · catálogo e base simples</h2>
      <p>Serviços do pacote de apoio: base de cálculo direta, validador de combinação e consultas do catálogo Flyway.</p>
      <div className="scenario-picker"><label>Cenário da base<select disabled={pending} value={cenario} onChange={event => { setCenario(Number(event.target.value)); setRevision(revision + 1); setSaida(null); setError(''); }}>{cenariosBase.map((item, index) => <option key={item.label} value={index}>{item.label}</option>)}</select></label><button disabled={pending} onClick={() => { setRevision(revision + 1); setSaida(null); setError(''); }}>Restaurar cenário</button></div>
      <form key={`base-${cenario}-${revision}`} onSubmit={calcularBase}>
        <fieldset disabled={pending}>
          <h3>Base de cálculo simples</h3>
          <div className="fields">
            <label>Ano do fato gerador<input name="anoFatoGerador" type="number" min="2026" max="9999" defaultValue={preset.anoFatoGerador} required /></label>
            {camposBase.map(([campo, rotulo]) => <label key={campo}>{rotulo}<input name={campo} inputMode="decimal" pattern="[0-9]{1,18}(\.[0-9]{1,12})?" placeholder="0.00" defaultValue={preset[campo as keyof typeof preset]} /></label>)}
          </div>
          <button className="primary" type="submit">{pending ? 'Calculando…' : 'Calcular base'}</button>
        </fieldset>
      </form>
      <form onSubmit={validar}>
        <fieldset disabled={pending}>
          <h3>Validar indicador de operação</h3>
          <div className="fields">
            <label>NBS<input name="nbs" pattern="[0-9]{9}" defaultValue="115021000" required /></label>
            <label>cClassTrib<input name="cClassTrib" pattern="[0-9]{6}" defaultValue="000001" required /></label>
            <label>cIndOp<input name="cIndOp" pattern="[0-9]{6}" defaultValue="100301" required /></label>
            <label>cTribNac (opcional)<input name="cTribNac" pattern="[0-9]{4}|[0-9]{6}" placeholder="0101" /></label>
            <label>Data da ocorrência<input name="dataValidacao" type="date" defaultValue="2026-01-01" required /></label>
          </div>
          <button type="submit">{pending ? 'Validando…' : 'Validar combinação'}</button>
        </fieldset>
      </form>
      <form onSubmit={consultar}>
        <fieldset disabled={pending}>
          <h3>Consultas do catálogo</h3>
          <div className="fields">
            <label>Consulta<select aria-label="Consulta" value={consulta} onChange={event => setConsulta(event.target.value as typeof consulta)}>
              <option value="local">Local da operação</option>
              <option value="indicadores">Indicadores vigentes</option>
              <option value="situacoes">Situações/classificações por NBS</option>
              <option value="locais">Locais de fornecimento/incidência</option>
            </select></label>
            {consulta === 'local' && <label>cIndOp<input name="cIndOpConsulta" pattern="[0-9]{6}" defaultValue="100301" required /></label>}
            {(consulta === 'indicadores' || consulta === 'situacoes') && <label>NBS<input name="nbsConsulta" pattern="[0-9]{9}" defaultValue={consulta === 'situacoes' ? '115021000' : ''} placeholder="115021000" required={consulta === 'situacoes'} /></label>}
            {consulta === 'locais' && <>
              <label>Recurso<select name="recursoLocais"><option value="fornecimento">Fornecimento</option><option value="incidencia">Incidência</option></select></label>
              <label>Código (opcional)<input name="codigoLocal" type="number" min="1" max="29" placeholder="todos" /></label>
            </>}
            {consulta !== 'locais' && <label>Data<input name="dataConsulta" type="date" defaultValue="2026-01-01" required /></label>}
          </div>
          <button type="submit">{pending ? 'Consultando…' : 'Consultar'}</button>
        </fieldset>
      </form>
    </div>
    <aside aria-live="polite" aria-busy={pending}>
      <span className="eyebrow">APOIO NFS-E</span><h2>Resultado</h2>
      {error && <p role="alert" className="error">{error}</p>}
      {saida?.tipo === 'base' && <><output>R$ {saida.valor.baseCalculo.toFixed(2)}</output><p>{saida.valor.nest_step}</p></>}
      {saida?.tipo === 'validacao' && <><output>{saida.valor.valido ? 'Combinação válida' : 'Combinação inválida'}</output><p>{saida.valor.nest_step}</p></>}
      {saida?.tipo === 'local' && <dl className="base-results">
        <div><dt>Local de fornecimento</dt><dd><output>{saida.valor.codigoLocalFornecimento ?? '—'} · {saida.valor.localFornecimento ?? 'não definido'}</output></dd></div>
        <div><dt>Local de incidência</dt><dd><output>{saida.valor.codigoLocalIncidencia ?? '—'} · {saida.valor.localIncidencia ?? 'não definido'}</output></dd></div>
      </dl>}
      {saida?.tipo === 'indicadores' && <table className="result-table"><thead><tr><th>cIndOp</th><th>Tipo de operação</th><th>Onerosa</th><th>Exterior</th></tr></thead><tbody>{saida.valor.map(item => <tr key={item.cIndOp}><td>{item.cIndOp}</td><td>{item.tipoOperacao}</td><td>{item.prestacaoServicoOnerosa === null ? '—' : item.prestacaoServicoOnerosa ? 'sim' : 'não'}</td><td>{item.adquirenteExterior === null ? '—' : item.adquirenteExterior ? 'sim' : 'não'}</td></tr>)}</tbody></table>}
      {saida?.tipo === 'locais' && <ul className="result-list">{saida.valor.map(item => <li key={item.codigo}><strong>{item.codigo}</strong> · {item.descricao}</li>)}</ul>}
      {saida?.tipo === 'situacoes' && <table className="result-table"><thead><tr><th>CST</th><th>Situação</th><th>cClassTrib</th><th>Classificação</th></tr></thead><tbody>{saida.valor.map(item => <tr key={item.codigoClassificacaoTributaria}><td>{item.codigoSituacaoTributaria}</td><td>{item.descricaoSituacaoTributaria}</td><td>{item.codigoClassificacaoTributaria}</td><td>{item.descricaoClassificacaoTributaria}</td></tr>)}</tbody></table>}
      {saida && <details><summary>Ver contrato JSON</summary><pre>{JSON.stringify(saida.valor, null, 2)}</pre></details>}
      {!saida && !error && <p>Calcule a base, valide uma combinação ou consulte o catálogo para ver o resultado.</p>}
      <hr /><h3>Política desta operação</h3><p>Ano mínimo 2026; PIS/COFINS não podem ser informados a partir de 2027 nem ISS a partir de 2033; base negativa é rejeitada com 422. Indicador, NBS ou vínculo inexistente retorna 404.</p>
      <a href="/swagger">Swagger</a> · <a href="/redoc">ReDoc</a> · <a href="/openapi.json">OpenAPI</a>
    </aside>
  </section>;
}
