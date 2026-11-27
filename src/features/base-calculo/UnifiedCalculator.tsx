/**
 * Apresenta o cálculo simultâneo RG, IS e SN para NF-e/NFC-e.
 * Mantém cenários e contexto no navegador, delegando decisões fiscais ao backend.
 * Author: Carlos Delfino
 * Email: consultoria@carlosdelfino.eti.br
 * WhatsApp: +55 (85) 98520-5490
 */
import { useState } from 'react';
import type { FormEvent } from 'react';
import { ApiError, ClientFactory } from '../../api/client.ts';
import type { UnifiedCalculationInput, UnifiedCalculationResult } from '../../api/client.ts';

const client = ClientFactory.createCalculator();
const additions = { vProd: 'Produtos ou serviços', vFrete: 'Frete', vSeg: 'Seguro', vOutro: 'Outras despesas', vII: 'Imposto de importação', vIS: 'Imposto Seletivo' };
const deductions = { vDesc: 'Desconto incondicional', vPIS: 'PIS', vCOFINS: 'COFINS', vICMS: 'ICMS', vICMSUFDest: 'ICMS UF destino', vFCP: 'FCP', vFCPUFDest: 'FCP UF destino', vICMSMono: 'ICMS monofásico', vISSQN: 'ISSQN' };
const groups: [string, Record<string, string>][] = [['Componentes de adição', additions], ['Componentes de dedução', deductions]];
const scenarios: { label: string; input: UnifiedCalculationInput }[] = [
  { label: 'NF-e de bens · 2026', input: { anoFatoGerador: 2026, tipoDocumento: 55, natureza: 'BEM', vProd: '1000', vFrete: '50', vSeg: '20', vDesc: '40', vICMS: '180' } },
  { label: 'NFC-e · campos ignorados', input: { anoFatoGerador: 2026, tipoDocumento: 65, natureza: 'BEM', vProd: '1000', vFrete: '50', vDesc: '40', vICMS: '180', vII: '150', vICMSUFDest: '20' } },
  { label: 'Serviço em NF-e · 2027', input: { anoFatoGerador: 2027, tipoDocumento: 55, natureza: 'SERVICO', vProd: '1000', vISSQN: '30', vPIS: '9.25' } },
];

/**
 * Renderiza o exemplo contextual com cenários que reinicializam o formulário.
 * Exibe valores e avisos recebidos, sem replicar o catálogo fiscal em JavaScript de cliente.
 * @param props Callback para impedir troca de exemplo durante uma chamada.
 * @returns Formulário e painel de três bases de cálculo.
 */
export function UnifiedCalculator({ onBusyChange }: { onBusyChange: (busy: boolean) => void }) {
  const [scenario, setScenario] = useState(0);
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<UnifiedCalculationResult | null>(null);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const preset = scenarios[scenario].input;

  async function calculate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    const components = Object.fromEntries(Object.entries(values).filter(([key, value]) => !['anoFatoGerador', 'tipoDocumento', 'natureza'].includes(key) && value !== '').map(([key, value]) => [key, String(value)]));
    const model = Number(values.tipoDocumento);
    if (model !== 55 && model !== 65) return;
    setPending(true); onBusyChange(true); setResult(null); setError('');
    try {
      setResult(await client.calculateUnified({ ...components, anoFatoGerador: Number(values.anoFatoGerador), tipoDocumento: model, natureza: String(values.natureza) }));
    } catch (failure) {
      setError(failure instanceof ApiError ? `${failure.code}: ${failure.message} ${failure.details.map(detail => detail.field).filter(Boolean).join(', ')}. ${failure.nextStep}` : 'Não foi possível acessar a API. Verifique a conexão e tente novamente.');
    } finally { setPending(false); onBusyChange(false); }
  }

  return <section className="workspace">
    <div>
      <div className="scenario-picker"><label>Cenário de exemplo<select disabled={pending} value={scenario} onChange={event => { setScenario(Number(event.target.value)); setRevision(revision + 1); setResult(null); setError(''); }}>{scenarios.map((item, index) => <option key={item.label} value={index}>{item.label}</option>)}</select></label><button disabled={pending} onClick={() => { setRevision(revision + 1); setResult(null); setError(''); }}>Restaurar cenário</button></div>
      <form key={`${scenario}-${revision}`} onSubmit={calculate}>
        <h2>Bases unificadas · NF-e / NFC-e</h2>
        <p>Valores em reais com ponto decimal. Campos vazios valem zero. Esta tela não é o cálculo NFS-e.</p>
        <fieldset disabled={pending}>
          <div className="fields">
            <label>Ano do fato gerador<input name="anoFatoGerador" type="number" min="1" max="9999" defaultValue={preset.anoFatoGerador} required /></label>
            <label>Modelo do documento<select name="tipoDocumento" defaultValue={preset.tipoDocumento}><option value="55">55 · NF-e</option><option value="65">65 · NFC-e</option></select></label>
            <label>Natureza da operação<select name="natureza" defaultValue={preset.natureza}><option value="BEM">Bem</option><option value="SERVICO">Serviço</option></select></label>
          </div>
          {groups.map(([title, fields]) => <div key={String(title)}><h3>{String(title)}</h3><div className="fields">{Object.entries(fields).map(([field, label]) => <label key={field}>{label} ({field})<input name={field} inputMode="decimal" pattern="[0-9]{1,18}(\.[0-9]{1,12})?" defaultValue={preset[field] ?? ''} placeholder="0.00" /></label>)}</div></div>)}
          <button className="primary" type="submit">{pending ? 'Calculando…' : 'Calcular bases unificadas'}</button>
        </fieldset>
      </form>
    </div>
    <aside aria-live="polite" aria-busy={pending}>
      <span className="eyebrow">RG · IS · SIMPLES NACIONAL</span><h2>Resultado unificado</h2>
      {error && <p role="alert" className="error">{error}</p>}
      {result ? <>
        <dl className="base-results">{([['RG', result.baseRG], ['IS', result.baseIS], ['SN', result.baseSN]]).map(([base, value]) => <div key={base}><dt>Base {base}</dt><dd><output aria-label={`Base ${base}`}>R$ {value}</output></dd></div>)}</dl>
        {result.avisos.length > 0 && <section aria-label="Avisos do cálculo"><h3>Campos ignorados</h3><ul>{result.avisos.map(message => <li key={message}>{message}</li>)}</ul></section>}
        <p>{result.nest_step}</p><details><summary>Ver contrato JSON</summary><pre>{JSON.stringify(result, null, 2)}</pre></details>
      </> : !error && <p>Selecione o contexto e calcule para comparar as três bases.</p>}
      <hr /><h3>Política deste endpoint</h3><p>Catálogo Java de 2026 a 2033. Campos não aplicáveis são ignorados com aviso; valores zero não geram aviso. Bases negativas são permitidas. Publicação HALF_EVEN em duas casas.</p>
      <a href="/swagger">Swagger</a> · <a href="/redoc">ReDoc</a> · <a href="/openapi.json">OpenAPI</a>
    </aside>
  </section>;
}
