/**
 * Apresenta o rateio de CBS/IBS por trecho em operações de pedágio.
 * Mantém linhas mutáveis de trechos de forma imutável no estado e delega
 * todas as decisões fiscais ao backend; o navegador não replica regras do Java.
 * Author: Carlos Delfino
 * Email: consultoria@carlosdelfino.eti.br
 * WhatsApp: +55 (85) 98520-5490
 */
import { useState } from 'react';
import type { FormEvent } from 'react';
import { ApiError, ClientFactory } from '../../api/client.ts';
import type { PedagioInput, PedagioResult, PedagioTrechoInput } from '../../api/client.ts';

const client = ClientFactory.createCalculator();
let nextTrechoId = 1;

type TrechoRow = { id: number } & PedagioTrechoInput;
type Scenario = { label: string; header: Omit<PedagioInput, 'trechos'>; trechos: Omit<TrechoRow, 'id'>[] };

const scenarios: Scenario[] = [
  {
    label: 'Vetor oficial · AC→AL em 4 trechos',
    header: { dataHoraEmissao: '2026-06-03T03:00:00-03:00', ufMunicipioOrigem: 'AC', codigoMunicipioOrigem: 1200013, cst: '000', cClassTrib: '000002', baseCalculo: '200' },
    trechos: [
      { numero: 1, uf: 'AC', municipio: 1200013, extensao: '10' },
      { numero: 2, uf: 'AC', municipio: 1200054, extensao: '20' },
      { numero: 3, uf: 'AL', municipio: 2700102, extensao: '30' },
      { numero: 4, uf: 'AL', municipio: 2700201, extensao: '40' },
    ],
  },
  {
    label: 'Rateio por maior resto · 3 trechos iguais',
    header: { dataHoraEmissao: '2026-06-03T03:00:00-03:00', ufMunicipioOrigem: 'AC', codigoMunicipioOrigem: 1200013, cst: '000', cClassTrib: '000002', baseCalculo: '33.33' },
    trechos: [
      { numero: 1, uf: 'AC', municipio: 1200013, extensao: '1' },
      { numero: 2, uf: 'AC', municipio: 1200054, extensao: '1' },
      { numero: 3, uf: 'AL', municipio: 2700102, extensao: '1' },
    ],
  },
  {
    label: 'Município fora da UF · erro 404',
    header: { dataHoraEmissao: '2026-06-03T03:00:00-03:00', ufMunicipioOrigem: 'AC', codigoMunicipioOrigem: 1200013, cst: '000', cClassTrib: '000002', baseCalculo: '200' },
    trechos: [{ numero: 1, uf: 'AL', municipio: 1200013, extensao: '10' }],
  },
  {
    label: 'Fora de vigência · 2027 sem alíquota',
    header: { dataHoraEmissao: '2027-01-01T09:50:05-03:00', ufMunicipioOrigem: 'AC', codigoMunicipioOrigem: 1200013, cst: '000', cClassTrib: '000002', baseCalculo: '200' },
    trechos: [{ numero: 1, uf: 'AC', municipio: 1200013, extensao: '10' }],
  },
];

const tribLabel = { cbs: 'CBS', ibsEstadual: 'IBS UF', ibsMunicipal: 'IBS Mun' } as const;
const totalLabel = { cbsTotal: 'CBS', ibsEstadualTotal: 'IBS estadual', ibsMunicipalTotal: 'IBS municipal' } as const;

/**
 * Renderiza o exemplo de pedágio com cenários que reinicializam o formulário.
 * Exibe alíquota, alíquota efetiva e tributo de cada trecho, além dos totais.
 * @param props Callback para impedir troca de exemplo durante uma chamada.
 * @returns Formulário e painel de resultados do pedágio.
 */
export function PedagioCalculator({ onBusyChange }: { onBusyChange: (busy: boolean) => void }) {
  const [scenario, setScenario] = useState(0);
  const [revision, setRevision] = useState(0);
  const [rows, setRows] = useState<TrechoRow[]>(() => scenarios[0].trechos.map(trecho => ({ ...trecho, id: nextTrechoId++ })));
  const [result, setResult] = useState<PedagioResult | null>(null);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const preset = scenarios[scenario];

  function restore(index = scenario) {
    setScenario(index);
    setRows(scenarios[index].trechos.map(trecho => ({ ...trecho, id: nextTrechoId++ })));
    setRevision(revision + 1); setResult(null); setError('');
  }
  function updateRow(id: number, patch: Partial<PedagioTrechoInput>) {
    setRows(rows.map(row => (row.id === id ? { ...row, ...patch } : row)));
  }

  async function calculate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    const trechos = rows.filter(row => String(row.extensao).trim() !== '').map(({ numero, municipio, uf, extensao }) => ({ numero: Number(numero), municipio: Number(municipio), uf: String(uf).toUpperCase(), extensao: String(extensao) }));
    const input: PedagioInput = {
      dataHoraEmissao: String(values.dataHoraEmissao),
      codigoMunicipioOrigem: Number(values.codigoMunicipioOrigem),
      ufMunicipioOrigem: String(values.ufMunicipioOrigem).toUpperCase(),
      cst: String(values.cst),
      cClassTrib: String(values.cClassTrib),
      baseCalculo: String(values.baseCalculo),
      trechos,
    };
    setPending(true); onBusyChange(true); setResult(null); setError('');
    try {
      setResult(await client.calculatePedagio(input));
    } catch (failure) {
      setError(failure instanceof ApiError ? `${failure.code}: ${failure.message} ${failure.details.map(detail => detail.field).filter(Boolean).join(', ')}. ${failure.nextStep}` : 'Não foi possível acessar a API. Verifique a conexão e tente novamente.');
    } finally { setPending(false); onBusyChange(false); }
  }

  return <section className="workspace">
    <div>
      <div className="scenario-picker"><label>Cenário de exemplo<select disabled={pending} value={scenario} onChange={event => restore(Number(event.target.value))}>{scenarios.map((item, index) => <option key={item.label} value={index}>{item.label}</option>)}</select></label><button disabled={pending} onClick={() => restore()}>Restaurar cenário</button></div>
      <form key={`${scenario}-${revision}`} onSubmit={calculate}>
        <h2>Pedágio · rateio por trecho</h2>
        <p>Extensões em km com ponto decimal. O catálogo de alíquotas vigente cobre somente 2026.</p>
        <fieldset disabled={pending}>
          <div className="fields">
            <label>Data e hora de emissão<input name="dataHoraEmissao" defaultValue={preset.header.dataHoraEmissao} placeholder="2026-06-03T03:00:00-03:00" required /></label>
            <label>UF de origem<input name="ufMunicipioOrigem" minLength={2} maxLength={2} defaultValue={preset.header.ufMunicipioOrigem} required /></label>
            <label>Município de origem (IBGE)<input name="codigoMunicipioOrigem" type="number" min="0" max="9999999" defaultValue={preset.header.codigoMunicipioOrigem} required /></label>
            <label>CST<input name="cst" minLength={3} maxLength={3} defaultValue={preset.header.cst} required /></label>
            <label>cClassTrib<input name="cClassTrib" minLength={6} maxLength={6} defaultValue={preset.header.cClassTrib} required /></label>
            <label>Base de cálculo<input name="baseCalculo" inputMode="decimal" pattern="[0-9]{1,13}(\.[0-9]{1,2})?" defaultValue={String(preset.header.baseCalculo)} placeholder="0.00" required /></label>
          </div>
          <h3>Trechos</h3>
          {rows.map(row => <div className="doc-row" key={row.id}>
            <label>Nº<input type="number" min="1" value={row.numero} onChange={event => updateRow(row.id, { numero: Number(event.target.value) })} aria-label="Número do trecho" /></label>
            <label>UF<input minLength={2} maxLength={2} value={row.uf} onChange={event => updateRow(row.id, { uf: event.target.value })} aria-label="UF do trecho" /></label>
            <label>Município<input type="number" min="0" max="9999999" value={row.municipio} onChange={event => updateRow(row.id, { municipio: Number(event.target.value) })} aria-label="Município do trecho" /></label>
            <label>Extensão<input inputMode="decimal" pattern="-?[0-9]{1,18}(\.[0-9]{1,12})?" value={String(row.extensao)} onChange={event => updateRow(row.id, { extensao: event.target.value })} aria-label="Extensão do trecho" /></label>
            <button type="button" onClick={() => setRows(rows.filter(item => item.id !== row.id))}>Remover</button>
          </div>)}
          <button type="button" onClick={() => setRows([...rows, { id: nextTrechoId++, numero: rows.length + 1, uf: 'AC', municipio: 1200013, extensao: '' }])}>Adicionar trecho</button>
          <button className="primary" type="submit">{pending ? 'Calculando…' : 'Calcular pedágio'}</button>
        </fieldset>
      </form>
    </div>
    <aside aria-live="polite" aria-busy={pending}>
      <span className="eyebrow">CBS · IBS POR TRECHO</span><h2>Resultado do pedágio</h2>
      {error && <p role="alert" className="error">{error}</p>}
      {result ? <>
        {result.dadosSimulados !== null && <p className="notice">Dados simulados sinalizados pela API ({result.dadosSimulados}).</p>}
        <table className="result-table"><thead><tr><th>Trecho</th><th>Tributo</th><th>Alíquota</th><th>Efetiva</th><th>Valor</th></tr></thead><tbody>
          {result.trechos.flatMap(trecho => (Object.keys(tribLabel) as (keyof typeof tribLabel)[]).map(key => <tr key={`${trecho.numero}-${key}`}><td>{trecho.numero} · {trecho.uf}/{trecho.municipio}</td><td>{tribLabel[key]}</td><td>{trecho[key].aliquota}%</td><td>{trecho[key].aliquotaEfetiva}%</td><td>R$ {trecho[key].tributoCalculado.toFixed(2)}</td></tr>))}
        </tbody></table>
        <dl className="base-results">{(Object.keys(totalLabel) as (keyof typeof totalLabel)[]).map(key => <div key={key}><dt>{totalLabel[key]}</dt><dd><output aria-label={`Total ${totalLabel[key]}`}>R$ {result.total[key].valorApurado.toFixed(2)}</output></dd></div>)}</dl>
        <p>{result.nest_step}</p><details><summary>Ver contrato JSON</summary><pre>{JSON.stringify(result, null, 2)}</pre></details>
      </> : !error && <p>Monte os trechos e calcule para ver o rateio de CBS e IBS por UF e município.</p>}
      <hr /><h3>Política deste endpoint</h3><p>Cada parcela é truncada no centavo e os centavos faltantes vão ao maior resto, fechando o total. A alíquota efetiva é informativa, com 4 casas. Município inexistente ou fora da UF retorna 404; estrutura inválida retorna 422. Catálogo vigente: somente 2026.</p>
      <a href="/swagger">Swagger</a> · <a href="/redoc">ReDoc</a> · <a href="/openapi.json">OpenAPI</a>
    </aside>
  </section>;
}
