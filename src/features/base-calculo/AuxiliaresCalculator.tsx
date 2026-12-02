/**
 * Apresenta os dados abertos auxiliares: fundamentações legais, alíquotas por
 * ente, grupos de DF-e e de atores, nomenclatura por DF-e, redutores,
 * transferências, validadores NBS/NCM aplicável e versão da base.
 * Delega toda consulta ao backend; o navegador não replica regras fiscais.
 * Author: Carlos Delfino
 * Email: consultoria@carlosdelfino.eti.br
 * WhatsApp: +55 (85) 98520-5490
 */
import { useState } from 'react';
import type { FormEvent } from 'react';
import { ApiError, ClientFactory } from '../../api/client.ts';
import type { AliquotaResultado, Fundamentacao, GrupoAtor, GrupoDfe, NomenclaturaAberta, Transferencia, ValidacaoAplicavel, VersaoApp } from '../../api/client.ts';

const client = ClientFactory.createCalculator();

type Consulta = 'fundamentacoes' | 'aliquota' | 'nomenclatura' | 'aplicavel';
type Listagem = 'dfe' | 'atores' | 'redutores' | 'cbs' | 'ibs' | 'versao' | 'porNbs' | 'porAtores';
type Saida =
  | { tipo: 'fundamentacoes'; valor: Fundamentacao[] }
  | { tipo: 'aliquota'; valor: AliquotaResultado }
  | { tipo: 'nomenclatura'; valor: NomenclaturaAberta }
  | { tipo: 'aplicavel'; valor: ValidacaoAplicavel }
  | { tipo: 'dfe'; valor: GrupoDfe[] }
  | { tipo: 'atores'; valor: GrupoAtor[] }
  | { tipo: 'historico'; rotulo: string; valor: Transferencia[] }
  | { tipo: 'versao'; valor: VersaoApp }
  | { tipo: 'porNbs'; valor: string[] }
  | { tipo: 'porAtores'; valor: number };

/** Exemplos restauráveis dos cenários do Java, preenchendo os formulários. */
const cenarios: Record<string, Record<string, string>> = {
  'Exceção NCM em NF-e': { consulta: 'nomenclatura', siglaDfe: 'NF-e', cClassTrib: '200038', data: '2026-06-01' },
  'NBS válida em cClassTrib 200028': { consulta: 'aplicavel', tipoAplicavel: 'nbs', cClassTribAplicavel: '200028', codigoAplicavel: '122012000', dataFato: '2026-06-01' },
  'Alíquota IBS do Rio de Janeiro': { consulta: 'aliquota', ente: 'uf', codigoEnte: '33', dataAliquota: '2026-06-01' },
  'Fundamentações vigentes': { consulta: 'fundamentacoes', dataFund: '2026-06-01' },
};

/**
 * Renderiza os exemplos do pacote auxiliar de dados abertos: formulários de
 * consulta parametrizada e listagens do catálogo, com cenários restauráveis.
 * @param props Callback para impedir troca de exemplo durante uma chamada.
 * @returns Formulários e painel de resultados.
 */
export function AuxiliaresCalculator({ onBusyChange }: { onBusyChange: (busy: boolean) => void }) {
  const [consulta, setConsulta] = useState<Consulta>('nomenclatura');
  const [listagem, setListagem] = useState<Listagem>('dfe');
  const [defaults, setDefaults] = useState<Record<string, string>>(cenarios['Exceção NCM em NF-e']);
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
    await run(async () => {
      if (consulta === 'fundamentacoes') return { tipo: 'fundamentacoes', valor: await client.consultarFundamentacoesLegais(String(v.dataFund)) };
      if (consulta === 'aliquota') {
        const ente = String(v.ente) as 'uniao' | 'uf' | 'municipio';
        return { tipo: 'aliquota', valor: await client.consultarAliquota(ente, ente === 'uniao' ? undefined : String(v.codigoEnte), String(v.dataAliquota)) };
      }
      if (consulta === 'nomenclatura') return { tipo: 'nomenclatura', valor: await client.consultarNomenclatura(String(v.siglaDfe), String(v.cClassTrib), String(v.data)) };
      return { tipo: 'aplicavel', valor: await client.validarAplicavel(String(v.tipoAplicavel) as 'nbs' | 'ncm', String(v.cClassTribAplicavel), String(v.codigoAplicavel), String(v.dataFato)) };
    });
  }

  async function listar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const v = Object.fromEntries(new FormData(event.currentTarget));
    const data = String(v.dataLista);
    await run(async () => {
      if (listagem === 'dfe') return { tipo: 'dfe', valor: await client.consultarGruposDfe(data) };
      if (listagem === 'atores') return { tipo: 'atores', valor: await client.consultarGruposAtores(data, v.papel ? String(v.papel) as 'FORNECEDOR' | 'ADQUIRENTE' : undefined) };
      if (listagem === 'versao') return { tipo: 'versao', valor: await client.consultarVersao() };
      if (listagem === 'porNbs') return { tipo: 'porNbs', valor: await client.listarClassificacoesPorNbs(String(v.nbsLista), data) };
      if (listagem === 'porAtores') {
        const itens = await client.consultarClassificacoesPorAtores(data, { fornecedor: v.fornecedor ? String(v.fornecedor) : undefined, adquirente: v.adquirente ? String(v.adquirente) : undefined });
        return { tipo: 'porAtores', valor: itens.length };
      }
      const rotulo = listagem === 'redutores' ? 'Redutores de compra governamental' : listagem === 'cbs' ? 'Transferências CBS' : 'Transferências IBS';
      const recurso = listagem === 'redutores' ? 'redutores-compra-governamental' : listagem === 'cbs' ? 'transferencias-cbs' : 'transferencias-ibs';
      return { tipo: 'historico', rotulo, valor: await client.consultarHistorico(recurso) };
    });
  }

  return <section className="workspace">
    <div>
      <h2>Dados abertos · auxiliares</h2>
      <p>Fundamentações legais, alíquotas por ente, grupos de DF-e e de atores, nomenclatura, validadores NBS/NCM aplicável, cronogramas e versão da base.</p>
      <form key={JSON.stringify(defaults)} onSubmit={consultar}>
        <fieldset disabled={pending}>
          <h3>Consulta parametrizada</h3>
          <div className="fields">
            <label>Operação<select aria-label="Operação" name="consulta" value={consulta} onChange={event => setConsulta(event.target.value as Consulta)}>
              <option value="nomenclatura">Nomenclatura por DF-e</option>
              <option value="aplicavel">Validar NBS/NCM aplicável</option>
              <option value="aliquota">Alíquota por ente</option>
              <option value="fundamentacoes">Fundamentações legais</option>
            </select></label>
            {consulta === 'nomenclatura' && <>
              <label>DF-e<input name="siglaDfe" defaultValue={defaults.siglaDfe ?? 'NF-e'} required /></label>
              <label>cClassTrib<input name="cClassTrib" pattern="[0-9]{6}" defaultValue={defaults.cClassTrib ?? '200038'} required /></label>
              <label>Data<input name="data" type="date" defaultValue={defaults.data ?? '2026-06-01'} required /></label>
            </>}
            {consulta === 'aplicavel' && <>
              <label>Tipo<select aria-label="Tipo" name="tipoAplicavel" defaultValue={defaults.tipoAplicavel ?? 'nbs'}>
                <option value="nbs">NBS (9 dígitos)</option>
                <option value="ncm">NCM (8 dígitos)</option>
              </select></label>
              <label>cClassTrib<input name="cClassTribAplicavel" pattern="[0-9]{6}" defaultValue={defaults.cClassTribAplicavel ?? '200028'} required /></label>
              <label>Código<input name="codigoAplicavel" pattern="[0-9]+" defaultValue={defaults.codigoAplicavel ?? '122012000'} required /></label>
              <label>Fato gerador<input name="dataFato" type="date" defaultValue={defaults.dataFato ?? '2026-06-01'} required /></label>
            </>}
            {consulta === 'aliquota' && <>
              <label>Ente<select aria-label="Ente" name="ente" defaultValue={defaults.ente ?? 'uniao'}>
                <option value="uniao">União (CBS)</option>
                <option value="uf">UF (IBS estadual)</option>
                <option value="municipio">Município (IBS municipal)</option>
              </select></label>
              <label>Código IBGE<input name="codigoEnte" pattern="[0-9]+" defaultValue={defaults.codigoEnte ?? '33'} placeholder="omitir na União" /></label>
              <label>Data<input name="dataAliquota" type="date" defaultValue={defaults.dataAliquota ?? '2026-06-01'} required /></label>
            </>}
            {consulta === 'fundamentacoes' && <label>Data<input name="dataFund" type="date" defaultValue={defaults.dataFund ?? '2026-06-01'} required /></label>}
          </div>
          <button type="submit">{pending ? 'Consultando…' : 'Consultar'}</button>
        </fieldset>
      </form>
      <form onSubmit={listar}>
        <fieldset disabled={pending}>
          <h3>Catálogos e cronogramas</h3>
          <div className="fields">
            <label>Listagem<select aria-label="Listagem" value={listagem} onChange={event => setListagem(event.target.value as Listagem)}>
              <option value="dfe">Grupos de DF-e</option>
              <option value="atores">Grupos de atores</option>
              <option value="porNbs">Classificações por NBS</option>
              <option value="porAtores">Classificações por atores</option>
              <option value="redutores">Redutores (compra governamental)</option>
              <option value="cbs">Transferências CBS</option>
              <option value="ibs">Transferências IBS</option>
              <option value="versao">Versão da base</option>
            </select></label>
            {listagem === 'atores' && <label>Papel<select aria-label="Papel" name="papel" defaultValue="">
              <option value="">Todos</option><option value="FORNECEDOR">Fornecedor</option><option value="ADQUIRENTE">Adquirente</option>
            </select></label>}
            {listagem === 'porNbs' && <label>NBS<input name="nbsLista" pattern="[0-9]{9}" defaultValue="122012000" required /></label>}
            {listagem === 'porAtores' && <>
              <label>Fornecedor<input name="fornecedor" pattern="[0-9]+" defaultValue="22" /></label>
              <label>Adquirente<input name="adquirente" pattern="[0-9]+" /></label>
            </>}
            {listagem !== 'versao' && listagem !== 'redutores' && listagem !== 'cbs' && listagem !== 'ibs' &&
              <label>Data<input name="dataLista" type="date" defaultValue="2026-06-01" required /></label>}
          </div>
          <button type="submit">{pending ? 'Listando…' : 'Listar'}</button>
        </fieldset>
      </form>
      <details>
        <summary>Cenários restauráveis</summary>
        <ul className="result-list">{Object.entries(cenarios).map(([nome, valores]) => <li key={nome}>
          <button type="button" disabled={pending} onClick={() => { setConsulta(valores.consulta as Consulta); setDefaults(valores); }}>{nome}</button>
        </li>)}</ul>
      </details>
    </div>
    <aside aria-live="polite" aria-busy={pending}>
      <span className="eyebrow">AUXILIARES</span><h2>Resultado</h2>
      {error && <p role="alert" className="error">{error}</p>}
      {saida?.tipo === 'fundamentacoes' && <><output>{saida.valor.length} fundamentações</output><ul className="result-list">{saida.valor.slice(0, 20).map((item, indice) => <li key={indice}><strong>{item.codigoClassificacaoTributaria}</strong> · {item.textoCurto ?? item.texto}</li>)}</ul>{saida.valor.length > 20 && <p>…e mais {saida.valor.length - 20}.</p>}</>}
      {saida?.tipo === 'aliquota' && <dl className="base-results">
        <div><dt>Alíquota de referência</dt><dd><output>{saida.valor.item.aliquotaReferencia}%</output></dd></div>
        <div><dt>Alíquota própria</dt><dd><output>{saida.valor.item.aliquotaPropria ?? '—'}</output></dd></div>
        <div><dt>Forma de aplicação</dt><dd><output>{saida.valor.item.formaAplicacao ?? '—'}</output></dd></div>
        {saida.valor.dadosSimulados && <div><dt>Dados simulados</dt><dd><output>sim</output></dd></div>}
      </dl>}
      {saida?.tipo === 'nomenclatura' && <dl className="base-results">
        <div><dt>Nomenclatura</dt><dd><output>{saida.valor.nomenclatura}</output></dd></div>
        <div><dt>Obrigatória</dt><dd><output>{saida.valor.obrigatorio ? 'sim' : 'não'}</output></dd></div>
        <div><dt>NCM opcional</dt><dd><output>{saida.valor.ncmOpcional ? 'sim' : 'não'}</output></dd></div>
        <div><dt>NBS opcional</dt><dd><output>{saida.valor.nbsOpcional ? 'sim' : 'não'}</output></dd></div>
      </dl>}
      {saida?.tipo === 'aplicavel' && <dl className="base-results">
        <div><dt>Aplicável</dt><dd><output>{saida.valor.valido ? 'sim' : 'não'}</output></dd></div>
        <div><dt>Data do fato gerador</dt><dd><output>{saida.valor.dataOcorrenciaFatoGerador}</output></dd></div>
      </dl>}
      {saida?.tipo === 'dfe' && <><output>{saida.valor.length} grupos de DF-e</output><ul className="result-list">{saida.valor.map(g => <li key={g.id}><strong>{g.titulo}</strong> · {g.tipos.map(t => t.codigo).join(', ')}</li>)}</ul></>}
      {saida?.tipo === 'atores' && <><output>{saida.valor.length} grupos</output><ul className="result-list">{saida.valor.map(g => <li key={g.id}><strong>{g.descricao}</strong> · {g.atores.length} atores</li>)}</ul></>}
      {saida?.tipo === 'historico' && <><output>{saida.rotulo}</output><ul className="result-list">{saida.valor.map((t, i) => <li key={i}><strong>{t.valor}%</strong> · {t.inicioVigencia} → {t.fimVigencia ?? 'aberta'}</li>)}</ul></>}
      {saida?.tipo === 'versao' && <dl className="base-results">
        <div><dt>Aplicação</dt><dd><output>{saida.valor.versaoApp}</output></dd></div>
        <div><dt>Base</dt><dd><output>{saida.valor.versaoDb}</output></dd></div>
        <div><dt>Descrição</dt><dd><output>{saida.valor.descricaoVersaoDb}</output></dd></div>
        <div><dt>Ambiente</dt><dd><output>{saida.valor.ambiente}</output></dd></div>
      </dl>}
      {saida?.tipo === 'porNbs' && <><output>{saida.valor.length} classificações</output><ul className="result-list">{saida.valor.slice(0, 30).map(c => <li key={c}><strong>{c}</strong></li>)}</ul></>}
      {saida?.tipo === 'porAtores' && <output>{saida.valor} classificações elegíveis para os atores informados</output>}
      {saida && <details><summary>Ver contrato JSON</summary><pre>{JSON.stringify(saida.valor, null, 2)}</pre></details>}
      {!saida && !error && <p>Execute uma consulta ou listagem para ver o resultado.</p>}
      <hr /><h3>Política desta operação</h3><p>Grupos de DF-e, atores, validadores e cronogramas usam cache público de 1h, como no Java. NBS requer 9 dígitos e NCM, 8; classificação inexistente retorna 404; sigla DF-e desconhecida retorna 422. O catálogo reflete a base de homologação (alíquotas vigentes em 2026).</p>
      <a href="/swagger">Swagger</a> · <a href="/redoc">ReDoc</a> · <a href="/openapi.json">OpenAPI</a>
    </aside>
  </section>;
}
