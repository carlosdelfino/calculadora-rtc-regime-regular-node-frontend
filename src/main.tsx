/**
 * Compõe a página inicial dos exemplos RTC.
 * Mantém a identidade visual e o aviso de migração parcial fora das funcionalidades.
 * Author: Carlos Delfino
 * Email: consultoria@carlosdelfino.eti.br
 * WhatsApp: +55 (85) 98520-5490
 */
import { createRoot } from 'react-dom/client';
import { Calculator } from './features/base-calculo/Calculator.tsx';
import './style.css';

createRoot(document.getElementById('root')!).render(<>
  <header><span className="brand">RAPPORT <small>TECNOLOGIA</small></span><span className="badge">HOMOLOGAÇÃO · MIGRAÇÃO PARCIAL</span></header>
  <main><span className="eyebrow">REFORMA TRIBUTÁRIA DO CONSUMO</span><h1>Calculadora RTC</h1><p className="intro">Bases de cálculo do Regime Regular. Exemplos de integração para CBS, IBS e Imposto Seletivo.</p><p className="notice">Esta versão calcula bases de mercadorias, bases unificadas NF-e/NFC-e e NFS-e, o rateio de pedágio por trechos e consultas de apoio NFS-e (indicadores e situações por NBS), não os tributos finais. Não substitui a implementação Java completa nem a validação fiscal.</p><Calculator /></main>
  <footer>Rapport Tecnologia · Calculadora RTC · Port incremental da implementação Java</footer>
</>);
