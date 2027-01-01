/**
 * Apresenta os dados abertos de localidades e nomenclaturas: UFs, municípios
 * por UF, consulta e listagem de NCM/NBS e NBS aplicáveis por classificação.
 * Delega toda consulta ao backend; o navegador não replica regras fiscais.
 * Author: Carlos Delfino
 * Email: consultoria@carlosdelfino.eti.br
 * WhatsApp: +55 (85) 98520-5490
 */
import { useState } from 'react';
import type { FormEvent } from 'react';
import { ApiError, ClientFactory } from '../../api/client.ts';
import type { MunicipioAberto, NbsAberta, NbsLista, NcmAberto, NcmVigente, UfAberta } from '../../api/client.ts';

const client = ClientFactory.createCalculator();

type Saida =
  | { tipo: 'ufs'; valor: UfAberta[] }
  | { tipo: 'municipios'; valor: MunicipioAberto[] }
  | { tipo: 'ncm'; valor: NcmAberto }
  | { tipo: 'ncms'; valor: NcmVigente[] }
  | { tipo: 'nbs'; valor: NbsAberta }
  | { tipo: 'nbsLista'; valor: NbsLista[] };

/**
 * Renderiza o exemplo de dados abertos com duas operações: consulta de
 * nomenclatura (NCM ou NBS) e listagens do catálogo com cache público.
 * @param props Callback para impedir troca de exemplo durante uma chamada.
 * @returns Formulários e painel de resultados.
 */
export function DadosAbertosCalculator({ onBusyChange }: { onBusyChange: (busy: boolean) => void }) {
  const [consulta, setConsulta] = useState<'ncm' | 'nbs'>('ncm');
  const [listagem, setListagem] = useState<'ufs' | 'municipios' | 'ncms' | 'nbsLista' | 'aplicaveis'>('ufs');
  const [saida, setSaida] = useState<Saida | null>(null);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  async function run(acao: () => Promise<Saida>) {
    setPending(true); onBusyChange(true); setSaida(null); setError('');
    try { setSaida(await acao()); }
    catch (failure) { setError(failure instanceof ApiError ? `${failure.code}: ${failure.message} ${failure.details.map(detail => detail.field).filter(Boolean).join(', ')}. ${failure.nextStep}` : 'Não foi possível acessar a API. Verifique a conexão e tente novamente.'); }
    finally { setPending(false); onBusyChange(false); }
  }

  async function consultar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const v = Object.fromEntries(new FormData(event.currentTarget));
    const data = String(v.dataConsulta);
    await run(async () => consulta === 'ncm'
      ? { tipo: 'ncm', valor: await client.consultarNcmAberto(String(v.codigo), data) }
      : { tipo: 'nbs', valor: await client.consultarNbsAberto(String(v.codigo), data) });
  }

  async function listar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const v = Object.fromEntries(new FormData(event.currentTarget));
    const data = String(v.dataLista);
    await run(async () => {
      if (listagem === 'ufs') return { tipo: 'ufs', valor: await client.consultarUfsAbertos() };
      if (listagem === 'municipios') return { tipo: 'municipios', valor: await client.consultarMunicipiosAbertos(String(v.siglaUf)) };
      if (listagem === 'ncms') return { tipo: 'ncms', valor: await client.consultarNcmsVigentesAbertos(data) };
      if (listagem === 'nbsLista') return { tipo: 'nbsLista', valor: await client.listarNbsAbertas(data) };
      return { tipo: 'nbsLista', valor: await client.listarNbsAplicaveisAbertas(String(v.cClassTrib), data) };
    });
  }

  return <section className="workspace">
    <div>
      <h2>Dados abertos · localidades e nomenclaturas</h2>
      <p>Catálogo público do pacote de dados abertos: NCM/NBS com hierarquia e tributação do Imposto Seletivo, localidades IBGE e vínculos por classificação.</p>
      <form onSubmit={consultar}>
        <fieldset disabled={pending}>
          <h3>Consultar nomenclatura</h3>
          <div className="fields">
            <label>Nomenclatura<select aria-label="Nomenclatura" value={consulta} onChange={event => setConsulta(event.target.value as typeof consulta)}>
              <option value="ncm">NCM (mercadoria)</option>
              <option value="nbs">NBS (serviço)</option>
            </select></label>
            <label>Código<input name="codigo" pattern="[0-9]+" defaultValue={consulta === 'ncm' ? '24021000' : '115021000'} required /></label>
            <label>Data<input name="dataConsulta" type="date" defaultValue={consulta === 'ncm' ? '2027-03-01' : '2026-01-01'} required /></label>
          </div>
          <button type="submit">{pending ? 'Consultando…' : 'Consultar'}</button>
        </fieldset>
      </form>
      <form onSubmit={listar}>
        <fieldset disabled={pending}>
          <h3>Listagens do catálogo</h3>
          <div className="fields">
            <label>Listagem<select aria-label="Listagem" value={listagem} onChange={event => setListagem(event.target.value as typeof listagem)}>
              <option value="ufs">UFs</option>
              <option value="municipios">Municípios por UF</option>
              <option value="ncms">NCMs vigentes</option>
              <option value="nbsLista">NBS vigentes</option>
              <option value="aplicaveis">NBS aplicáveis por cClassTrib</option>
            </select></label>
            {listagem === 'municipios' && <label>UF<input name="siglaUf" pattern="[A-Z]{2}" defaultValue="CE" required /></label>}
            {listagem === 'aplicaveis' && <label>cClassTrib<input name="cClassTrib" pattern="[0-9]{6}" defaultValue="000001" required /></label>}
            {listagem !== 'ufs' && listagem !== 'municipios' && <label>Data<input name="dataLista" type="date" defaultValue="2026-01-01" required /></label>}
          </div>
          <button type="submit">{pending ? 'Listando…' : 'Listar'}</button>
        </fieldset>
      </form>
    </div>
    <aside aria-live="polite" aria-busy={pending}>
      <span className="eyebrow">DADOS ABERTOS</span><h2>Resultado</h2>
      {error && <p role="alert" className="error">{error}</p>}
      {saida?.tipo === 'ufs' && <ul className="result-list">{saida.valor.map(item => <li key={item.sigla}><strong>{item.sigla}</strong> · {item.nome} ({item.codigo})</li>)}</ul>}
      {saida?.tipo === 'municipios' && <><output>{saida.valor.length} municípios</output><ul className="result-list">{saida.valor.slice(0, 30).map(item => <li key={item.codigo}><strong>{item.codigo}</strong> · {item.nome}</li>)}</ul>{saida.valor.length > 30 && <p>…e mais {saida.valor.length - 30} municípios.</p>}</>}
      {saida?.tipo === 'ncm' && <dl className="base-results">
        <div><dt>Tributado pelo IS</dt><dd><output>{saida.valor.tributadoPeloImpostoSeletivo ? 'sim' : 'não'}</output></dd></div>
        <div><dt>Alíquota ad valorem</dt><dd><output>{saida.valor.aliquotaAdValorem ?? '—'}</output></dd></div>
        <div><dt>Alíquota ad rem</dt><dd><output>{saida.valor.aliquotaAdRem !== null ? `${saida.valor.aliquotaAdRem} ${saida.valor.unidade ?? ''}` : saida.valor.temAliquotaAdRem ? `não definida em lei (${saida.valor.unidade ?? 'sem unidade'})` : '—'}</output></dd></div>
        <div><dt>Capítulo / posição</dt><dd><output>{saida.valor.capitulo ?? '—'} / {saida.valor.posicao ?? '—'}</output></dd></div>
        <div><dt>Item</dt><dd><output>{saida.valor.item ?? '—'}</output></dd></div>
      </dl>}
      {saida?.tipo === 'nbs' && <dl className="base-results">
        <div><dt>Tributado pelo IS</dt><dd><output>{saida.valor.tributadoPeloImpostoSeletivo ? 'sim' : 'não'}</output></dd></div>
        <div><dt>Alíquota ad valorem</dt><dd><output>{saida.valor.aliquotaAdValorem ?? '—'}</output></dd></div>
        <div><dt>Capítulo / posição</dt><dd><output>{saida.valor.capitulo ?? '—'} / {saida.valor.posicao ?? '—'}</output></dd></div>
        <div><dt>Item</dt><dd><output>{saida.valor.item ?? '—'}</output></dd></div>
      </dl>}
      {saida?.tipo === 'ncms' && <><output>{saida.valor.length} NCMs vigentes</output><ul className="result-list">{saida.valor.slice(0, 20).map(item => <li key={item.ncm}><strong>{item.ncm}</strong> · {item.descricao}</li>)}</ul></>}
      {saida?.tipo === 'nbsLista' && <><output>{saida.valor.length} NBS</output><ul className="result-list">{saida.valor.slice(0, 30).map(item => <li key={item.codigo}><strong>{item.codigo}</strong> · {item.descricao}</li>)}</ul>{saida.valor.length > 30 && <p>…e mais {saida.valor.length - 30} NBS.</p>}</>}
      {saida && <details><summary>Ver contrato JSON</summary><pre>{JSON.stringify(saida.valor, null, 2)}</pre></details>}
      {!saida && !error && <p>Consulte uma nomenclatura ou liste o catálogo para ver o resultado.</p>}
      <hr /><h3>Política desta operação</h3><p>Código NCM/NBS inexistente na data retorna 404; entrada inválida retorna 422. NCM/NBS tributados pelo IS a partir de 2027 emitem x-warning-dados-simulados. UFs, municípios e NCMs vigentes usam cache público de 1 hora, como no Java.</p>
      <a href="/swagger">Swagger</a> · <a href="/redoc">ReDoc</a> · <a href="/openapi.json">OpenAPI</a>
    </aside>
  </section>;
}
