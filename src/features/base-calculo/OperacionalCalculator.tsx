/**
 * Apresenta os serviços operacionais portados do Java: consulta ao catálogo
 * de erros REG/CAL/VAL, resolução de URL de download por plataforma e o
 * comparativo de versões local × online do modo offline.
 * Delega toda consulta ao backend; o navegador não replica regras.
 * Author: Carlos Delfino
 * Email: consultoria@carlosdelfino.eti.br
 * WhatsApp: +55 (85) 98520-5490
 */
import { useState } from 'react';
import type { FormEvent } from 'react';
import { ApiError, ClientFactory } from '../../api/client.ts';
import type { ErroDescricao, VersaoStatus, TipoDocumentoXml, XmlRocInput, XmlGeradoResult, TipoGeracaoXml, TipoValidacaoXml, XmlValidadoResult } from '../../api/client.ts';

const client = ClientFactory.createCalculator();

/** Mnemonicos com geração XML, na ordem do TipoDocumento Java. */
const TIPOS_GERACAO: TipoGeracaoXml[] = ['nfe', 'nfce', 'cte', 'cte-simplificado', 'bpe', 'bpe-tm', 'nf3e'];

/** ROC ilustrativo no formato de /calculadora/regime-geral; não é recalculado pelo backend. */
const exemploRoc: XmlRocInput = {
  objetos: [{ nObj: 1, tribCalc: { IBSCBS: {
    CST: '000', cClassTrib: '000001', gIBSCBS: {
      vBC: 100, gIBSUF: { pIBSUF: 0.1, vIBSUF: 0.1 },
      gIBSMun: { pIBSMun: 0, vIBSMun: 0 }, vIBS: 0.1,
      gCBS: { pCBS: 0.9, vCBS: 0.9 },
    },
  } } }],
  total: { tribCalc: { IBSCBSTot: { vBCIBSCBS: 100, gIBS: { gIBSUF: { vDif: 0, vDevTrib: 0, vIBSUF: 0.1 }, gIBSMun: { vDif: 0, vDevTrib: 0, vIBSMun: 0 }, vIBS: 0.1, vCredPres: 0, vCredPresCondSus: 0 }, gCBS: { vDif: 0, vDevTrib: 0, vCBS: 0.9, vCredPres: 0, vCredPresCondSus: 0 } } } },
};

const exemploCompraGov: XmlRocInput = { ...exemploRoc, oper: { gCompraGov: { tpEnteGov: 1, pRedutor: '60.00', tpOperGov: 1 } } };
const exemploDoisItens: XmlRocInput = { ...exemploRoc, objetos: [exemploRoc.objetos[0], { ...exemploRoc.objetos[0], nObj: 2 }] };
const json = (valor: unknown) => JSON.stringify(valor, null, 2);
const TIPOS_VALIDACAO: TipoValidacaoXml[] = [...TIPOS_GERACAO, 'nfse'];
/** Grupo tributário mínimo de NF-e válido no grupo.xsd (mesma forma do XML gerado). */
const xmlGrupoNfe = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<infNFe xmlns="http://www.portalfiscal.inf.br/nfe">
  <det nItem="1">
    <imposto>
      <IBSCBS>
        <CST>000</CST>
        <cClassTrib>000001</cClassTrib>
        <gIBSCBS>
          <vBC>100.00</vBC>
          <gIBSUF>
            <pIBSUF>0.10</pIBSUF>
            <vIBSUF>0.10</vIBSUF>
          </gIBSUF>
          <gIBSMun>
            <pIBSMun>0.00</pIBSMun>
            <vIBSMun>0.00</vIBSMun>
          </gIBSMun>
          <vIBS>0.10</vIBS>
          <gCBS>
            <pCBS>0.90</pCBS>
            <vCBS>0.90</vCBS>
          </gCBS>
        </gIBSCBS>
      </IBSCBS>
    </imposto>
  </det>
  <total/>
</infNFe>`;

type Consulta = 'erro' | 'download' | 'versao' | 'xml-geracao' | 'xml-validacao' | 'gerar-xml' | 'validar-xml';
type Saida =
  | { tipo: 'erro'; valor: ErroDescricao }
  | { tipo: 'download'; valor: { platform: string; downloadUrl: string | null } }
  | { tipo: 'versao'; valor: VersaoStatus }
  | { tipo: 'xml'; operacao: string; valor: TipoDocumentoXml[] }
  | { tipo: 'gerar-xml'; valor: XmlGeradoResult }
  | { tipo: 'validar-xml'; valor: XmlValidadoResult };

/** Exemplos restauráveis, cobrindo sucesso e caminhos de erro do contrato. */
const cenarios: Record<string, Record<string, string>> = {
  'Erro REG-005 (classificação)': { consulta: 'erro', codigoErro: 'REG-005' },
  'Erro de validação VAL-001': { consulta: 'erro', codigoErro: 'VAL-001' },
  'Código inexistente (404)': { consulta: 'erro', codigoErro: 'REG-017' },
  'Download Windows': { consulta: 'download', plataforma: 'windows' },
  'Status de versão': { consulta: 'versao' },
  'Tipos XML geráveis': { consulta: 'xml-geracao' },
  'Tipos XML validáveis': { consulta: 'xml-validacao' },
  'NF-e com dois itens': { consulta: 'gerar-xml', tipoXml: 'nfe', roc: json(exemploDoisItens) },
  'NF3e com dois itens': { consulta: 'gerar-xml', tipoXml: 'nf3e', roc: json(exemploDoisItens) },
  'BPe simples': { consulta: 'gerar-xml', tipoXml: 'bpe', roc: json(exemploRoc) },
  'BPe TM com compra governamental': { consulta: 'gerar-xml', tipoXml: 'bpe-tm', roc: json(exemploCompraGov) },
  'CT-e com dois itens (erro)': { consulta: 'gerar-xml', tipoXml: 'cte', roc: json(exemploDoisItens) },
  'Validar grupo NF-e': { consulta: 'validar-xml', tipoXml: 'nfe', subtipo: 'grupo', xml: xmlGrupoNfe },
  'Validar grupo NF-e com CST inválido (erro)': { consulta: 'validar-xml', tipoXml: 'nfe', subtipo: 'grupo', xml: xmlGrupoNfe.replace('<CST>000</CST>', '<CST>00</CST>') },
  'Validar grupo NF-e como nota (erro)': { consulta: 'validar-xml', tipoXml: 'nfe', subtipo: 'nota', xml: xmlGrupoNfe },
};

/**
 * Renderiza os exemplos dos endpoints operacionais com cenários restauráveis.
 * @param props Callback para impedir troca de exemplo durante uma chamada.
 * @returns Formulário e painel de resultados.
 */
export function OperacionalCalculator({ onBusyChange }: { onBusyChange: (busy: boolean) => void }) {
  const [consulta, setConsulta] = useState<Consulta>('erro');
  const [defaults, setDefaults] = useState<Record<string, string>>(cenarios['Erro REG-005 (classificação)']);
  const [saida, setSaida] = useState<Saida | null>(null);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  async function consultar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const v = Object.fromEntries(new FormData(event.currentTarget));
    setPending(true); onBusyChange(true); setSaida(null); setError('');
    try {
      if (consulta === 'erro') setSaida({ tipo: 'erro', valor: await client.consultarErro(String(v.codigoErro)) });
      else if (consulta === 'download') setSaida({ tipo: 'download', valor: await client.resolverUrlDownload(String(v.plataforma)) });
      else if (consulta === 'versao') setSaida({ tipo: 'versao', valor: await client.consultarStatusVersao() });
      else if (consulta === 'gerar-xml') setSaida({ tipo: 'gerar-xml', valor: await client.gerarXml(String(v.tipoXml) as TipoGeracaoXml, JSON.parse(String(v.roc))) });
      else if (consulta === 'validar-xml') setSaida({ tipo: 'validar-xml', valor: await client.validarXml(String(v.tipoXml) as TipoValidacaoXml, String(v.subtipo) as 'grupo' | 'nota', String(v.xml)) });
      else setSaida({ tipo: 'xml', operacao: consulta === 'xml-geracao' ? 'geração' : 'validação', valor: await client.listarTiposXml(consulta === 'xml-geracao' ? 'geracao' : 'validacao') });
    } catch (failure) {
      setError(failure instanceof SyntaxError ? 'JSON do ROC inválido. Corrija a entrada antes de gerar o XML.' : failure instanceof ApiError ? `${failure.code}: ${failure.message}${failure.details[0]?.regra ? ` [regra ${failure.details[0].regra}]` : ''} ${failure.nextStep}` : 'Não foi possível acessar a API. Verifique a conexão e tente novamente.');
    } finally { setPending(false); onBusyChange(false); }
  }

  return <section className="workspace">
    <div>
      <h2>Serviços operacionais</h2>
      <p>Catálogo de erros REG/CAL/VAL, URL de download por plataforma e comparativo de versões local × online (modo offline do Java).</p>
      <form key={JSON.stringify(defaults)} onSubmit={consultar}>
        <fieldset disabled={pending}>
          <div className="fields">
            <label>Operação<select aria-label="Operação" name="consulta" value={consulta} onChange={event => setConsulta(event.target.value as Consulta)}>
              <option value="erro">Descrição de código de erro</option>
              <option value="download">URL de download</option>
              <option value="versao">Status de versão offline</option>
              <option value="xml-geracao">Tipos XML geráveis</option>
              <option value="xml-validacao">Tipos XML validáveis</option>
              <option value="gerar-xml">Gerar XML do ROC</option>
              <option value="validar-xml">Validar XML (XSD)</option>
            </select></label>
            {consulta === 'erro' && <label>Código<input name="codigoErro" pattern="(REG|CAL|VAL)-[0-9]{3}" defaultValue={defaults.codigoErro ?? 'REG-005'} required /></label>}
            {consulta === 'download' && <label>Plataforma<input name="plataforma" defaultValue={defaults.plataforma ?? 'windows'} required /></label>}
            {consulta === 'gerar-xml' && <label>Documento<select aria-label="Documento" name="tipoXml" defaultValue={defaults.tipoXml ?? 'nfe'}>
              {TIPOS_GERACAO.map(tipo => <option key={tipo} value={tipo}>{tipo}</option>)}
            </select></label>}
            {consulta === 'validar-xml' && <label>Documento<select aria-label="Documento" name="tipoXml" defaultValue={defaults.tipoXml ?? 'nfe'}>
              {TIPOS_VALIDACAO.map(tipo => <option key={tipo} value={tipo}>{tipo}</option>)}
            </select></label>}
            {consulta === 'validar-xml' && <label>Subtipo<select aria-label="Subtipo" name="subtipo" defaultValue={defaults.subtipo ?? 'grupo'}>
              <option value="grupo">grupo</option><option value="nota">nota</option>
            </select></label>}
            {consulta === 'validar-xml' && <label>XML<textarea name="xml" rows={18} defaultValue={defaults.xml ?? xmlGrupoNfe} required /></label>}
            {consulta === 'gerar-xml' && <label>ROC em JSON<textarea name="roc" rows={18} defaultValue={defaults.roc ?? json(exemploRoc)} required /></label>}
          </div>
          <button type="submit" disabled={pending}>{pending ? 'Consultando…' : 'Consultar'}</button>
        </fieldset>
      </form>
      <details>
        <summary>Cenários restauráveis</summary>
        <ul className="result-list">{Object.entries(cenarios).map(([nome, valores]) => <li key={nome}>
          <button type="button" disabled={pending} onClick={() => { setConsulta((valores.consulta ?? 'erro') as Consulta); setDefaults(valores); }}>{nome}</button>
        </li>)}</ul>
      </details>
    </div>
    <aside aria-live="polite" aria-busy={pending}>
      <span className="eyebrow">OPERACIONAL</span><h2>Resultado</h2>
      {error && <p role="alert" className="error">{error}</p>}
      {saida?.tipo === 'erro' && <dl className="base-results">
        <div><dt>Código</dt><dd><output>{saida.valor.codigo}</output></dd></div>
        <div><dt>Título</dt><dd><output>{saida.valor.titulo}</output></dd></div>
        <div><dt>Descrição</dt><dd><output>{saida.valor.descricao}</output></dd></div>
      </dl>}
      {saida?.tipo === 'download' && <dl className="base-results">
        <div><dt>Plataforma</dt><dd><output>{saida.valor.platform}</output></dd></div>
        <div><dt>URL</dt><dd><output>{saida.valor.downloadUrl ?? 'sem URL configurada (HTTP 204)'}</output></dd></div>
      </dl>}
      {saida?.tipo === 'versao' && <dl className="base-results">
        <div><dt>Aplicação</dt><dd><output>{saida.valor.versaoAplicacaoLocal} × {saida.valor.versaoAplicacaoRemota ?? 'indisponível'}</output></dd></div>
        <div><dt>Base</dt><dd><output>{saida.valor.versaoDbLocal ?? '—'} × {saida.valor.versaoDbRemota ?? 'indisponível'}</output></dd></div>
        <div><dt>Data da base</dt><dd><output>{saida.valor.dataDbLocal ?? '—'} × {saida.valor.dataDbRemota ?? 'indisponível'}</output></dd></div>
        <div><dt>Aplicação atualizada</dt><dd><output>{saida.valor.aplicacaoAtualizada ? 'sim' : 'não'}</output></dd></div>
        <div><dt>Base atualizada</dt><dd><output>{saida.valor.dbAtualizada ? 'sim' : 'não'}</output></dd></div>
      </dl>}
      {saida?.tipo === 'xml' && <dl className="base-results">
        <div><dt>Operação</dt><dd><output>{saida.operacao} de XML</output></dd></div>
        <div><dt>Tipos</dt><dd><output>{saida.valor.map(t => `${t.nome} (${t.mnemonico}, ${t.versaoNotaTecnica})`).join(', ')}</output></dd></div>
      </dl>}
      {saida?.tipo === 'gerar-xml' && <section aria-label="XML gerado"><p>Documento {saida.valor.tipo}. {saida.valor.nest_step}</p><pre>{saida.valor.xml}</pre></section>}
      {saida?.tipo === 'validar-xml' && <dl className="base-results" aria-label="Resultado da validação">
        <div><dt>Resultado</dt><dd><output>XML válido ({saida.valor.tipo}/{saida.valor.subtipo})</output></dd></div>
        <div><dt>Orientação</dt><dd><output>{saida.valor.nest_step}</output></dd></div>
      </dl>}
      {consulta === 'validar-xml' && <p>Validação contra os XSD oficiais empacotados no Java; a primeira violação é exibida com linha, coluna e regra. Não verifica assinatura nem regras de negócio da SEFAZ. Cole o XML gerado pela opção anterior para conferi-lo.</p>}
      {consulta === 'gerar-xml' && <p>Valores ilustrativos de serialização, não de apuração: o backend não recalcula o ROC. Gera o grupo tributário do documento, sem nota completa nem assinatura. Cole aqui o resultado de /calculadora/regime-geral para serializá-lo.</p>}
      {saida && <details><summary>Ver contrato JSON</summary><pre>{JSON.stringify(saida.valor, null, 2)}</pre></details>}
      {!saida && !error && <p>Execute uma consulta ou restaure um cenário para ver o resultado.</p>}
      <hr /><h3>Política desta operação</h3><p>O catálogo de erros resolve códigos REG/CAL e VAL do Java; desconhecidos retornam 404. A URL de download vem da configuração de plataformas (RTC_DOWNLOAD_PLATFORMS); plataforma sem URL devolve 204. O status de versão compara o backend local com a instalação online configurada, absorvendo indisponibilidade em campos nulos.</p>
      <a href="/swagger">Swagger</a> · <a href="/redoc">ReDoc</a> · <a href="/openapi.json">OpenAPI</a>
    </aside>
  </section>;
}
