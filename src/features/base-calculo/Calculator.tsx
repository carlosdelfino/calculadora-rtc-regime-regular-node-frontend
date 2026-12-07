/**
 * Renderiza os exemplos interativos da calculadora.
 * Expõe entrada, resultado e erros sem executar regras fiscais no navegador.
 * Author: Carlos Delfino
 * Email: consultoria@carlosdelfino.eti.br
 * WhatsApp: +55 (85) 98520-5490
 */
import { useState } from 'react';
import type { FormEvent } from 'react';
import { ApiError, ClientFactory } from '../../api/client.ts';
import type { CalculationResult } from '../../api/client.ts';
import { examples, fieldLabels } from './examples.ts';
import { UnifiedCalculator } from './UnifiedCalculator.tsx';
import { NfseCalculator } from './NfseCalculator.tsx';
import { PedagioCalculator } from './PedagioCalculator.tsx';
import { NfseApoioCalculator } from './NfseApoioCalculator.tsx';
import { DadosAbertosCalculator } from './DadosAbertosCalculator.tsx';
import { ClassificacoesCalculator } from './ClassificacoesCalculator.tsx';
import { AuxiliaresCalculator } from './AuxiliaresCalculator.tsx';
import { OperacionalCalculator } from './OperacionalCalculator.tsx';
import { RegimeGeralCalculator } from './RegimeGeralCalculator.tsx';

const client = ClientFactory.createCalculator();

/**
 * Registro das abas de exemplos especializados, exibidas após os exemplos de mercadorias.
 * Nova funcionalidade: crie o componente da feature e acrescente uma entrada aqui.
 */
const featureTabs: { label: string; Component: (props: { onBusyChange: (busy: boolean) => void }) => import('react').JSX.Element }[] = [
  { label: 'Bases unificadas', Component: UnifiedCalculator },
  { label: 'Bases NFS-e', Component: NfseCalculator },
  { label: 'Pedágio', Component: PedagioCalculator },
  { label: 'Apoio NFS-e', Component: NfseApoioCalculator },
  { label: 'Dados abertos', Component: DadosAbertosCalculator },
  { label: 'Classificações', Component: ClassificacoesCalculator },
  { label: 'Auxiliares', Component: AuxiliaresCalculator },
  { label: 'Operacional', Component: OperacionalCalculator },
  { label: 'Regime geral', Component: RegimeGeralCalculator },
];

/**
 * Apresenta exemplos de integração com estado local de envio e resposta.
 * Envia strings decimais para evitar perda de precisão no navegador.
 * @returns {import('react').JSX.Element} Formulário e painel de resultado.
 */
export function Calculator() {
  const [selected, setSelected] = useState(0);
  const [result, setResult] = useState<CalculationResult | null>(null);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const example = examples[selected] || examples[0];
  const feature = featureTabs[selected - examples.length];
  const select = (index: number) => { setSelected(index); setResult(null); setError(''); };

  async function calculate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    const input = Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== '').map(([key, value]) => [key, String(value)]));
    setPending(true);
    setError('');
    setResult(null);
    try {
      setResult(await client.calculate(example.kind, { ...input, anoFatoGerador: Number(fields.anoFatoGerador) }));
    } catch (failure) {
      setError(failure instanceof ApiError ? `${failure.code}: ${failure.message} ${failure.details.map(detail => detail.field).filter(Boolean).join(', ')}. ${failure.nextStep}` : 'Não foi possível acessar a API. Verifique sua conexão e tente novamente.');
    } finally { setPending(false); }
  }

  return <>
    <nav aria-label="Exemplos de cálculo">
      {examples.map((item, index) => <button key={item.kind} aria-pressed={selected === index} disabled={pending} onClick={() => select(index)}>{item.label}</button>)}
      {featureTabs.map((tab, index) => <button key={tab.label} aria-pressed={selected === examples.length + index} disabled={pending} onClick={() => select(examples.length + index)}>{tab.label}</button>)}
    </nav>
    {feature ? <feature.Component onBusyChange={setPending} /> : <section className="workspace">
      <form key={example.kind} onSubmit={calculate}>
        <h2>Base de cálculo · {example.label}</h2>
        <p>Valores em reais. Use ponto como separador decimal. Campos vazios equivalem a zero.</p>
        <fieldset disabled={pending}>
          <label>Ano do fato gerador<input name="anoFatoGerador" type="number" min={example.year} max="9999" defaultValue={example.year} required /></label>
          <h3>Valores que integram a base</h3>
          <div className="fields">{example.additions.map(field => <label key={field}>{fieldLabels[field]}<input name={field} inputMode="decimal" pattern="[0-9]{1,18}(\.[0-9]{1,12})?" placeholder="0.00" defaultValue={field === 'valorBem' ? '105.00' : undefined} /></label>)}</div>
          <h3>Valores que não integram a base</h3>
          <div className="fields">{example.deductions.map(field => <label key={field}>{fieldLabels[field]}<input name={field} inputMode="decimal" pattern="[0-9]{1,18}(\.[0-9]{1,12})?" placeholder="0.00" /></label>)}</div>
          <button className="primary" type="submit">{pending ? 'Calculando…' : 'Calcular base'}</button>
        </fieldset>
      </form>
      <aside aria-live="polite" aria-busy={pending}>
        <span className="eyebrow">RESPOSTA DA API</span>
        <h2>Resultado</h2>
        {error && <p role="alert" className="error">{error}</p>}
        {result ? <><output>R$ {result.baseCalculo}</output><p>{result.nest_step}</p><details><summary>Ver contrato JSON</summary><pre>{JSON.stringify(result, null, 2)}</pre></details></> : !error && <p>Preencha os componentes e calcule para consultar a base.</p>}
        <hr /><h3>Regras de vigência</h3><p>CBS/IBS a partir de 2026; IS a partir de 2027. PIS/COFINS somente até 2026 e ICMS/ISS somente até 2032.</p>
        <a href="/swagger">Swagger</a> · <a href="/redoc">ReDoc</a> · <a href="/openapi.json">OpenAPI</a>
      </aside>
    </section>}
  </>;
}
