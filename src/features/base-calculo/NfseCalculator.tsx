/**
 * Apresenta o cálculo unificado NFS-e com documentos de ajuste e locação 99.03.
 * Mantém linhas mutáveis de ajustes de forma imutável no estado e delega
 * todas as decisões fiscais ao backend; o navegador não replica regras do Java.
 * Author: Carlos Delfino
 * Email: consultoria@carlosdelfino.eti.br
 * WhatsApp: +55 (85) 98520-5490
 */
import { useState } from 'react';
import type { FormEvent } from 'react';
import { ApiError, ClientFactory } from '../../api/client.ts';
import type { NfseCalculationInput, NfseCalculationResult, NfseDocumento } from '../../api/client.ts';

const client = ClientFactory.createCalculator();
const money = { vServ: 'Serviço (vServ)', vDescIncond: 'Desconto incondicional', vISSQN: 'ISSQN destacado', vPIS: 'PIS', vCOFINS: 'COFINS' };
const rentFields = { pCopropriedade: 'Copropriedade %', vTotOper: 'Valor total da operação', vDescIncondTot: 'Desconto incondicional total', somaAjustesLocImoveis: 'Ajustes de locação de imóveis' };
const tiposAjuste = ['101', '102', '103', '104', '105', '199', '9'];
let nextDocId = 1;

type DocRow = { id: number } & NfseDocumento;
type Scenario = { label: string; input: NfseCalculationInput; documentos: Omit<DocRow, 'id'>[] };

const scenarios: Scenario[] = [
  { label: 'Não optante · operação comum', input: { anoFatoGerador: 2026, opSimpNac: 1, situacao: 'comum', vServ: '100', vDescIncond: '5', vISSQN: '5', vPIS: '5', vCOFINS: '5' }, documentos: [] },
  { label: 'Optante ME/EPP · salão parceiro com ajustes', input: { anoFatoGerador: 2026, opSimpNac: 3, situacao: 'salaoParceiro', regApIBSCBSSN: 1, vServ: '500', vDescIncond: '20', vISSQN: '15', vPIS: '0.65', vCOFINS: '3' }, documentos: [{ tpAjusteBC: '102', vAjusteAplic: '5' }, { tpAjusteBC: '9', vAjusteAplic: '15' }] },
  { label: 'Locação 99.03 · copropriedade 10%', input: { anoFatoGerador: 2026, opSimpNac: 1, situacao: 'locacao9903', vPIS: '5', vCOFINS: '5', locacao: { pCopropriedade: '10', vTotOper: '1000', vDescIncondTot: '5', somaAjustesLocImoveis: '5' } }, documentos: [] },
  { label: 'MEI · retorno sem bases', input: { anoFatoGerador: 2026, opSimpNac: 2, situacao: 'comum', vServ: '1000' }, documentos: [] },
];

/**
 * Renderiza o exemplo contextual NFS-e com cenários que reinicializam o formulário.
 * Exibe bases anuláveis, avisos e erros de negócio recebidos sem duplicar o catálogo fiscal.
 * @param props Callback para impedir troca de exemplo durante uma chamada.
 * @returns Formulário e painel de resultados NFS-e.
 */
export function NfseCalculator({ onBusyChange }: { onBusyChange: (busy: boolean) => void }) {
  const [scenario, setScenario] = useState(0);
  const [revision, setRevision] = useState(0);
  const [rows, setRows] = useState<DocRow[]>(() => scenarios[0].documentos.map(doc => ({ ...doc, id: nextDocId++ })));
  const [result, setResult] = useState<NfseCalculationResult | null>(null);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const preset = scenarios[scenario];

  function restore(index = scenario) {
    setScenario(index);
    setRows(scenarios[index].documentos.map(doc => ({ ...doc, id: nextDocId++ })));
    setRevision(revision + 1); setResult(null); setError('');
  }
  function updateRow(id: number, patch: Partial<NfseDocumento>) {
    setRows(rows.map(row => (row.id === id ? { ...row, ...patch } : row)));
  }

  async function calculate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    const input: NfseCalculationInput = { anoFatoGerador: Number(values.anoFatoGerador), opSimpNac: Number(values.opSimpNac), situacao: String(values.situacao) };
    if (String(values.regApIBSCBSSN) !== '') input.regApIBSCBSSN = Number(values.regApIBSCBSSN);
    for (const field of Object.keys(money)) {
      const value = values[field];
      if (value !== undefined && String(value) !== '') input[field] = String(value);
    }
    const documentos = rows.filter(row => row.tpAjusteBC !== '' && String(row.vAjusteAplic).trim() !== '').map(({ tpAjusteBC, vAjusteAplic, xTpAjusteBC }) => ({ tpAjusteBC, vAjusteAplic: String(vAjusteAplic), ...(xTpAjusteBC ? { xTpAjusteBC } : {}) }));
    if (documentos.length) input.documentos = documentos;
    if (input.situacao === 'locacao9903') input.locacao = Object.fromEntries(Object.keys(rentFields).map(field => [field, String(values[field] ?? '')])) as NfseCalculationInput['locacao'];
    setPending(true); onBusyChange(true); setResult(null); setError('');
    try {
      setResult(await client.calculateNfse(input));
    } catch (failure) {
      setError(failure instanceof ApiError ? `${failure.code}: ${failure.message} ${failure.details.map(detail => detail.field).filter(Boolean).join(', ')}. ${failure.nextStep}` : 'Não foi possível acessar a API. Verifique a conexão e tente novamente.');
    } finally { setPending(false); onBusyChange(false); }
  }

  return <section className="workspace">
    <div>
      <div className="scenario-picker"><label>Cenário de exemplo<select disabled={pending} value={scenario} onChange={event => restore(Number(event.target.value))}>{scenarios.map((item, index) => <option key={item.label} value={index}>{item.label}</option>)}</select></label><button disabled={pending} onClick={() => restore()}>Restaurar cenário</button></div>
      <form key={`${scenario}-${revision}`} onSubmit={calculate}>
        <h2>Bases unificadas · NFS-e</h2>
        <p>Valores em reais com ponto decimal. Documentos de ajuste e locação seguem o contexto escolhido.</p>
        <fieldset disabled={pending}>
          <div className="fields">
            <label>Ano do fato gerador<input name="anoFatoGerador" type="number" min="1" max="9999" defaultValue={preset.input.anoFatoGerador} required /></label>
            <label>Opção pelo Simples Nacional<select name="opSimpNac" defaultValue={preset.input.opSimpNac}><option value="1">1 · Não optante</option><option value="2">2 · MEI</option><option value="3">3 · Optante ME/EPP</option><option value="4">4 · Optante pendente</option></select></label>
            <label>Situação da operação<select name="situacao" defaultValue={preset.input.situacao}><option value="comum">Comum</option><option value="salaoParceiro">Salão parceiro</option><option value="locacao9903">Locação 99.03</option></select></label>
            <label>Regime de apuração IBS/CBS SN<select name="regApIBSCBSSN" defaultValue={preset.input.regApIBSCBSSN ?? ''}><option value="">Não informado</option><option value="1">1 · IBS+CBS pelo SN</option><option value="2">2 · CBS pelo SN + IBS regular</option><option value="3">3 · Ambos regulares</option></select></label>
          </div>
          <h3>Componentes do serviço</h3>
          <div className="fields">{Object.entries(money).map(([field, label]) => <label key={field}>{label}<input name={field} inputMode="decimal" pattern="-?[0-9]{1,18}(\.[0-9]{1,12})?" defaultValue={String(preset.input[field] ?? '')} placeholder="0.00" /></label>)}</div>
          <h3>Documentos de ajuste</h3>
          {rows.map(row => <div className="doc-row" key={row.id}>
            <label>Tipo<select value={row.tpAjusteBC} onChange={event => updateRow(row.id, { tpAjusteBC: event.target.value })}>{tiposAjuste.map(code => <option key={code} value={code}>{code}</option>)}</select></label>
            <label>Valor<input inputMode="decimal" pattern="[0-9]{1,18}(\.[0-9]{1,12})?" value={String(row.vAjusteAplic)} onChange={event => updateRow(row.id, { vAjusteAplic: event.target.value })} placeholder="0.00" aria-label="Valor do ajuste" /></label>
            <label>Descrição (tipo 199)<input value={row.xTpAjusteBC ?? ''} onChange={event => updateRow(row.id, { xTpAjusteBC: event.target.value })} aria-label="Descrição do ajuste" /></label>
            <button type="button" onClick={() => setRows(rows.filter(item => item.id !== row.id))}>Remover</button>
          </div>)}
          <button type="button" onClick={() => setRows([...rows, { id: nextDocId++, tpAjusteBC: '101', vAjusteAplic: '' }])}>Adicionar documento de ajuste</button>
          <h3>Locação 99.03</h3>
          <div className="fields">{Object.entries(rentFields).map(([field, label]) => <label key={field}>{label}<input name={field} inputMode="decimal" pattern="[0-9]{1,18}(\.[0-9]{1,12})?" defaultValue={String(preset.input.locacao?.[field as keyof typeof preset.input.locacao] ?? '')} placeholder="0.00" /></label>)}</div>
          <button className="primary" type="submit">{pending ? 'Calculando…' : 'Calcular bases NFS-e'}</button>
        </fieldset>
      </form>
    </div>
    <aside aria-live="polite" aria-busy={pending}>
      <span className="eyebrow">REGIME GERAL · SIMPLES NACIONAL</span><h2>Resultado NFS-e</h2>
      {error && <p role="alert" className="error">{error}</p>}
      {result ? <>
        <dl className="base-results">{([['RG', result.baseRG], ['SN', result.baseSN]]).map(([base, value]) => <div key={base}><dt>Base {base}</dt><dd><output aria-label={`Base ${base}`}>{value === null ? 'não aplicável' : `R$ ${value}`}</output></dd></div>)}</dl>
        {result.erros.length > 0 && <section aria-label="Erros de negócio"><h3>Erros de negócio</h3><ul>{result.erros.map(item => <li key={item.codigo}><strong>{item.codigo}</strong> — {item.mensagem}</li>)}</ul></section>}
        {result.avisos.length > 0 && <section aria-label="Avisos do cálculo"><h3>Avisos</h3><ul>{result.avisos.map(message => <li key={message}>{message}</li>)}</ul></section>}
        <p>{result.nest_step}</p><details><summary>Ver contrato JSON</summary><pre>{JSON.stringify(result, null, 2)}</pre></details>
      </> : !error && <p>Selecione a situação e calcule para comparar as bases do Regime Geral e do Simples Nacional.</p>}
      <hr /><h3>Política deste endpoint</h3><p>Erros de negócio retornam com HTTP 200 em <code>erros</code>; falhas estruturais usam 422. MEI devolve bases nulas. Na locação, o percentual de copropriedade é aplicado antes das deduções, sem arredondamento intermediário.</p>
      <a href="/swagger">Swagger</a> · <a href="/redoc">ReDoc</a> · <a href="/openapi.json">OpenAPI</a>
    </aside>
  </section>;
}
