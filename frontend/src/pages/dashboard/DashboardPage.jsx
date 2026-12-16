// frontend/src/pages/dashboard/DashboardPage.jsx
// KPIs de GET /dashboard, mais a agenda do dia e os lotes em triagem, vindos das listagens.
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users, HandCoins, Package, CalendarCheck, Plus, UserPlus, PackagePlus, CalendarPlus, AlertTriangle,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { dashboardService } from '../../services/dashboardService';
import { atendimentoService } from '../../services/atendimentoService';
import { suprimentoService } from '../../services/suprimentoService';
import { KpiCard } from '../../components/KpiCard';
import { formatarMoeda, formatarData, hojeIso, nomeDoMes } from '../../utils/formatters';
import { STATUS_ATENDIMENTO, STATUS_SUPRIMENTO, rotuloStatus } from '../../utils/rotulos';
import { lerErro } from '../../utils/erros';

function saudacao() {
  const h = new Date().getHours();
  if (h < 12) return 'Bom dia';
  if (h < 18) return 'Boa tarde';
  return 'Boa noite';
}

function Barras({ dados, testId }) {
  const max = Math.max(...dados.map((d) => d.valor), 1);
  return (
    <div style={{ display: 'grid', gridTemplateColumns: `repeat(${dados.length}, 1fr)`, gap: 14, alignItems: 'end', height: 170, paddingTop: 16 }} data-testid={testId}>
      {dados.map((d) => {
        const altura = Math.max(6, Math.round((d.valor / max) * 130));
        return (
          <div key={d.chave} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 600 }}>{d.texto ?? d.valor}</span>
            <div
              role="img"
              aria-label={`${d.rotulo}: ${d.texto ?? d.valor}`}
              style={{ width: '100%', maxWidth: 68, height: altura, borderRadius: '8px 8px 4px 4px', backgroundColor: d.destaque ? 'var(--green-primary)' : 'var(--green-chart-muted)' }}
            />
            <span style={{ fontSize: 11.5, color: 'var(--text-secondary)', textAlign: 'center' }}>{d.rotulo}</span>
          </div>
        );
      })}
    </div>
  );
}

export function DashboardPage() {
  const { user } = useAuth();
  const [dados, setDados] = useState(null);
  const [agendaHoje, setAgendaHoje] = useState([]);
  const [lotesTriagem, setLotesTriagem] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro('');
    try {
      const hoje = hojeIso();
      const [indicadores, agenda, recebidos, emTriagem] = await Promise.all([
        dashboardService.obterResumo(),
        atendimentoService.listar({ dataInicio: hoje, dataFim: hoje }),
        suprimentoService.listar({ status: 'RECEBIDO', limite: 5, ordem: 'asc' }),
        suprimentoService.listar({ status: 'EM_TRIAGEM', limite: 5, ordem: 'asc' }),
      ]);
      setDados(indicadores);
      setAgendaHoje(agenda.itens.filter((a) => a.status !== 'CANCELADO'));
      setLotesTriagem([...recebidos.itens, ...emTriagem.itens].slice(0, 5));
    } catch (err) {
      setErro(lerErro(err, 'Não foi possível carregar os indicadores do painel.').mensagem);
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    carregar();
  }, [carregar]);

  if (carregando) return <div className="card">Carregando visão geral...</div>;
  if (erro) {
    return (
      <div className="alert-box alert-red" role="alert">
        <span>{erro}</span>
        <button type="button" className="link-action" onClick={carregar}>Tentar de novo</button>
      </div>
    );
  }

  const primeiroNome = (user?.nome || 'Gestor').split(' ')[0];
  const { arrecadacao, estoque, voluntarios, atendimentos } = dados;
  const variacao = arrecadacao.variacaoPercentual;
  const categorias = estoque.disponivel.porCategoria || [];
  const maxCat = Math.max(...categorias.map((c) => c.quantidade), 0);
  const alerta = estoque.alertaValidade;
  const aguardando = estoque.aguardandoTriagem;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 26, fontWeight: 700, letterSpacing: '-0.02em' }}>{saudacao()}, {primeiroNome}</h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: 2 }}>Uma visão do cuidado que construímos juntos.</p>
        </div>
        <span className="badge badge-neutral" style={{ padding: '6px 12px', fontSize: 12.5 }}>
          {nomeDoMes(arrecadacao.mesAtual.periodo.inicio)}
        </span>
      </div>

      {alerta?.itens > 0 && (
        <div className="alert-box alert-amber" data-testid="alerta-validade-dashboard">
          <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>Atenção à validade:</strong> {alerta.itens} lote(s) vencem nos próximos {alerta.dias} dias.{' '}
            <Link to="/suprimentos" className="link-action">Conferir estoque →</Link>
          </div>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 16 }} data-testid="kpis-dashboard">
        <KpiCard title="Voluntários ativos" value={voluntarios.ativos} subtitle="Disponíveis para a agenda" icon={Users} />
        <KpiCard
          title="Arrecadado no mês"
          value={formatarMoeda(arrecadacao.mesAtual.total)}
          subtitle={`${variacao >= 0 ? '+' : ''}${String(variacao).replace('.', ',')}% em relação ao mês anterior`}
          icon={HandCoins}
        />
        <KpiCard
          title="Suprimentos disponíveis"
          value={estoque.disponivel.quantidade.toLocaleString('pt-BR')}
          subtitle={`${aguardando.quantidade.toLocaleString('pt-BR')} unidade(s) aguardando triagem`}
          icon={Package}
        />
        <KpiCard
          title="Atendimentos realizados no mês"
          value={atendimentos.realizadosMes}
          subtitle={`${atendimentos.agendadosHoje} hoje · ${atendimentos.agendadosSemana} nos próximos 7 dias`}
          icon={CalendarCheck}
        />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16 }}>
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
            <h2 style={{ fontSize: 16, fontWeight: 700 }}>Estoque disponível por categoria</h2>
            <span className="badge badge-green">Disponível</span>
          </div>
          <p style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>Unidades liberadas para destinação</p>
          <Barras
            testId="grafico-estoque"
            dados={categorias.map((c) => ({ chave: c.categoria, rotulo: c.descricao, valor: c.quantidade, destaque: c.quantidade === maxCat && maxCat > 0 }))}
          />
        </div>

        <div className="card">
          <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>Arrecadação do mês</h2>
          <p style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>Doações confirmadas, comparadas ao mês anterior</p>
          <Barras
            testId="grafico-arrecadacao"
            dados={[
              { chave: 'anterior', rotulo: nomeDoMes(arrecadacao.mesAnterior.periodo.inicio), valor: Number(arrecadacao.mesAnterior.total), texto: formatarMoeda(arrecadacao.mesAnterior.total) },
              { chave: 'atual', rotulo: nomeDoMes(arrecadacao.mesAtual.periodo.inicio), valor: Number(arrecadacao.mesAtual.total), texto: formatarMoeda(arrecadacao.mesAtual.total), destaque: true },
            ]}
          />
        </div>

        <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 2 }}>Agenda de hoje</h2>
            <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginBottom: 14 }}>{formatarData(hojeIso())}</p>
            {agendaHoje.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', padding: '24px 0' }}>Nenhum atendimento para hoje.</p>
            ) : (
              <ul style={{ listStyle: 'none' }} data-testid="agenda-hoje">
                {agendaHoje.slice(0, 5).map((at) => {
                  const st = rotuloStatus(STATUS_ATENDIMENTO, at.status);
                  return (
                    <li key={at.id} style={{ display: 'flex', gap: 14, padding: '11px 0', borderBottom: '1px solid var(--border-color)' }}>
                      <span style={{ fontWeight: 700, color: 'var(--green-primary)', minWidth: 44 }}>{at.horaInicio}</span>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 600 }}>{at.tipoAtendimento}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                          {at.nomeBeneficiario} · {at.voluntario?.nomeCompleto || 'Voluntário'} · {at.sala}
                        </div>
                      </div>
                      <span className={`badge ${st.classe}`} style={{ alignSelf: 'center' }}>{st.rotulo}</span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
          <div style={{ marginTop: 14 }}>
            <Link to={`/atendimentos?visao=dia&data=${hojeIso()}`} className="link-action" style={{ fontSize: 13 }}>Ver agenda completa →</Link>
          </div>
        </div>
      </div>

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
          <div>
            <h2 style={{ fontSize: 16, fontWeight: 700 }}>Aguardando triagem</h2>
            <p style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
              {aguardando.itens} lote(s) recebidos ou em avaliação antes da liberação
            </p>
          </div>
          <Link to="/suprimentos" className="link-action" style={{ fontSize: 13 }}>Gerenciar estoque →</Link>
        </div>

        {lotesTriagem.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>Nenhum lote pendente de triagem no momento.</p>
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr><th>Suprimento</th><th>Quantidade</th><th>Validade</th><th>Situação</th></tr>
              </thead>
              <tbody>
                {lotesTriagem.map((item) => {
                  const st = rotuloStatus(STATUS_SUPRIMENTO, item.status);
                  return (
                    <tr key={item.id}>
                      <td><Link to={`/suprimentos/${item.id}`} className="link-action"><strong>{item.descricao}</strong></Link></td>
                      <td>{item.quantidade} un.</td>
                      <td>{item.dataValidade ? formatarData(item.dataValidade) : 'Não se aplica'}</td>
                      <td><span className={`badge ${st.classe}`}>{st.rotulo}</span></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
        <Link to="/doacoes/nova" className="btn btn-primary"><Plus size={16} /><span>Registrar doação</span></Link>
        <Link to="/voluntarios/novo" className="btn btn-secondary"><UserPlus size={16} /><span>Cadastrar voluntário</span></Link>
        <Link to="/suprimentos/novo" className="btn btn-secondary"><PackagePlus size={16} /><span>Receber suprimento</span></Link>
        <Link to="/atendimentos/novo" className="btn btn-secondary"><CalendarPlus size={16} /><span>Agendar atendimento</span></Link>
      </div>
    </div>
  );
}
