'use client';

import { StaticPage } from '@/components/public/StaticPage';

export default function AcessibilidadePage() {
  return (
    <StaticPage title="Acessibilidade" updated="29 de dezembro de 2026">
      <h2>Compromisso</h2>
      <p>
        O portal público do E-Plenarius segue as recomendações do Modelo de Acessibilidade em Governo Eletrônico
        (eMAG 3.1) e da Lei Brasileira de Inclusão (Lei 13.146/2015), para que qualquer cidadão acompanhe as sessões,
        votações e a atuação dos vereadores, inclusive com leitores de tela, só pelo teclado ou em Libras.
      </p>

      <h2>Atalhos de teclado</h2>
      <p>Em todas as páginas do portal, os atalhos levam direto a cada parte da página:</p>
      <table>
        <thead><tr><th>Atalho</th><th>Vai para</th></tr></thead>
        <tbody>
          <tr><td><kbd>Alt</kbd> + <kbd>1</kbd></td><td>Conteúdo principal</td></tr>
          <tr><td><kbd>Alt</kbd> + <kbd>2</kbd></td><td>Menu de navegação</td></tr>
          <tr><td><kbd>Alt</kbd> + <kbd>3</kbd></td><td>Rodapé</td></tr>
        </tbody>
      </table>
      <p>
        No Firefox use <kbd>Alt</kbd> + <kbd>Shift</kbd> + número; no Mac, <kbd>Control</kbd> + <kbd>Option</kbd> + número.
        A tecla <kbd>Tab</kbd> percorre links e botões na ordem da página, sempre com o item em foco destacado.
      </p>

      <h2>Recursos da barra de acessibilidade</h2>
      <ul>
        <li><b>Alto contraste:</b> fundo preto, texto branco e links em amarelo.</li>
        <li><b>A− / A / A+:</b> diminui, volta ao normal ou aumenta o tamanho do texto.</li>
        <li>As preferências ficam salvas só neste navegador; nenhuma informação vai para o servidor.</li>
      </ul>

      <h2>Libras</h2>
      <p>
        O botão azul do <b>VLibras</b>, no canto da tela, traduz o conteúdo para a Língua Brasileira de Sinais.
        Ao usá-lo, o trecho selecionado é enviado ao serviço VLibras, mantido pelo Governo Federal (vlibras.gov.br).
      </p>

      <h2>Dados e gráficos</h2>
      <p>
        Os gráficos do portal têm versão em tabela e todos os resultados podem ser baixados em formato aberto
        (CSV e JSON) na área de Dados abertos de cada Câmara.
      </p>

      <h2>Encontrou alguma barreira?</h2>
      <p>
        Informe à Câmara Municipal pelos canais oficiais de atendimento (ouvidoria ou Serviço de Informação ao Cidadão),
        dizendo a página e o problema encontrado. A correção é priorizada.
      </p>
    </StaticPage>
  );
}
