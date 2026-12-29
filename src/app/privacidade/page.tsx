'use client';

import { StaticPage } from '@/components/public/StaticPage';

export default function PrivacidadePage() {
  return (
    <StaticPage title="Privacidade e proteção de dados" updated="29 de dezembro de 2026">
      <h2>Quem trata os dados</h2>
      <p>
        Cada <b>Câmara Municipal</b> que usa o E-Plenarius é a <b>controladora</b> dos dados das suas sessões, vereadores e
        servidores, nos termos da Lei Geral de Proteção de Dados (Lei 13.709/2018, LGPD). O <b>E-Plenarius</b> atua como
        <b> operador</b>: hospeda o sistema e trata os dados somente para prestar o serviço contratado pela Câmara.
      </p>

      <h2>Quem visita o portal público</h2>
      <ul>
        <li>Não é preciso cadastro nem login para consultar sessões, votações e vereadores.</li>
        <li>Não usamos cookies de rastreamento, publicidade ou ferramentas de análise de terceiros.</li>
        <li>Preferências de acessibilidade (contraste e tamanho do texto) ficam só no seu navegador.</li>
        <li>
          Por segurança, o servidor registra temporariamente o endereço IP de acessos suspeitos (tentativas de invasão,
          excesso de requisições). Esses registros são apagados em até 30 dias.
        </li>
        <li>
          Recursos de terceiros só funcionam quando você os usa: o tradutor <b>VLibras</b> (Governo Federal) e o vídeo da
          transmissão no <b>YouTube</b>, exibido no modo de privacidade reforçada (youtube-nocookie.com).
        </li>
      </ul>

      <h2>Dados publicados por obrigação legal</h2>
      <p>
        Nome, foto, cargo, presença e votos nominais dos vereadores, assim como pautas, resultados e atas, são informações
        públicas da atividade parlamentar e são divulgados com base na Lei de Acesso à Informação (Lei 12.527/2011) e no
        cumprimento de obrigação legal (LGPD, art. 7º, II, e art. 23). Em votações secretas, o sistema não registra quem
        votou em cada opção, apenas quem votou e o total de cada opção.
      </p>

      <h2>Vereadores e servidores (área restrita)</h2>
      <table>
        <thead><tr><th>Dado</th><th>Para quê</th><th>Por quanto tempo</th></tr></thead>
        <tbody>
          <tr><td>Nome, e-mail, cargo e foto</td><td>Identificar o usuário e exibir a composição da Câmara</td><td>Enquanto a Câmara usar o sistema</td></tr>
          <tr><td>Senha e PIN</td><td>Autenticação (guardados só como resumo criptográfico, nunca em texto)</td><td>Enquanto a conta existir</td></tr>
          <tr><td>Presença e votos</td><td>Registro oficial das sessões, com trilha de auditoria à prova de alteração</td><td>Permanente (documento público)</td></tr>
          <tr><td>Tablet usado, IP, versão do app e bateria</td><td>Segurança do voto e monitoramento técnico das sessões</td><td>Atualizado a cada uso; eventos apagados em 30 dias</td></tr>
          <tr><td>Cópias de segurança</td><td>Recuperação em caso de falha</td><td>14 dias</td></tr>
        </tbody>
      </table>

      <h2>Segurança</h2>
      <ul>
        <li>Conexões sempre criptografadas (HTTPS).</li>
        <li>Verificação em duas etapas para administradores; tablets precisam ser aprovados pela Câmara.</li>
        <li>Cada voto e cada ato da sessão entram numa cadeia de registros assinada, que permite a qualquer pessoa verificar se algo foi alterado.</li>
        <li>Banco de dados acessível apenas dentro do servidor, sem exposição na internet.</li>
      </ul>

      <h2>Seus direitos</h2>
      <p>
        Você pode pedir confirmação de tratamento, acesso, correção, informação sobre compartilhamento e, quando a lei
        permitir, eliminação dos seus dados (LGPD, art. 18). Registros oficiais da atividade parlamentar não podem ser
        apagados, pois são documentos públicos. Para exercer seus direitos, procure o encarregado de dados ou a ouvidoria
        da Câmara Municipal responsável.
      </p>

      <h2>Compartilhamento</h2>
      <p>
        Os dados não são vendidos nem usados para publicidade. São compartilhados apenas com o provedor de hospedagem do
        servidor, na medida necessária para o funcionamento do sistema, ou quando houver ordem judicial ou obrigação legal.
      </p>
    </StaticPage>
  );
}
