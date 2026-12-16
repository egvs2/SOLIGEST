// frontend/src/pages/dashboard/DashboardPage.jsx
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  HandCoins,
  Package,
  CalendarCheck,
  Plus,
  UserPlus,
  PackagePlus,
  CalendarPlus,
  AlertTriangle,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { dashboardService } from '../../services/dashboardService';
import { KpiCard } from '../../components/KpiCard';
import { formatarMoeda, formatarData } from '../../utils/formatters';

export function DashboardPage() {
  const { user } = useAuth();
  const [dados, setDados] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');

  useEffect(() => {
    async function carregar() {
      try {
        const res = await dashboardService.obterResumo();
        setDados(res);
      } catch (err) {
        setErro(err.response?.data?.erro || 'Não foi possível carregar os indicadores do painel.');
      } finally {
        setCarregando(false);
      }
    }
    carregar();
  }, []);

  if (carregando) {
    return <div className="card">Carregando visão geral...</div>;
  }

  if (erro) {
    return <div className="alert-box alert-red">{erro}</div>;
  }

  const primeiroNome = (user?.nome || 'Gestor').split(' ')[0];
  const voluntariosAtivos = dados?.voluntarios?.ativos ?? 0;
  const arrecadadoMes = dados?.arrecadacao?.mesAtual?.total ?? 0;
  const variacao = dados?.arrecadacao?.variacaoPercentual ?? 0;
  const estoqueTotal = dados?.estoque?.disponivel?.quantidade ?? 0;
  const atendimentosMes = dados?.atendimentos?.realizadosMes ?? dados?.atendimentos?.hoje?.length ?? 0;

  const categorias = dados?.estoque?.disponivel?.porCategoria || [];
  const maxCat = Math.max(...categorias.map((c) => Number(c.quantidade || 0)), 1);

  const agendaHoje = dados?.atendimentos?.hoje || [];
  const lotesTriagem = dados?.estoque?.aguardandoTriagem?.lista || [];
  const alertasValidade = dados?.estoque?.proximosVencimento || [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      {/* Cabeçalho */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 26, fontWeight: 700, letterSpacing: '-0.02em' }}>
            Bom dia, {primeiroNome}
          </h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: 2 }}>
            Uma visão do cuidado que construímos juntos.
          </p>
        </div>
        <span className="badge badge-neutral" style={{ padding: '6px 12px', fontSize: 12.5 }}>
          Período atual · {dados?.arrecadacao?.mesAtual?.periodo?.inicio || 'Mês corrente'}
        </span>
      </div>

      {/* Alerta de Validade Próxima (se existir) */}
      {alertasValidade.length > 0 && (
        <div className="alert-box alert-amber">
          <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>Atenção à validade de suprimentos:</strong> {alertasValidade.length} lote(s) vencem nos próximos 30 dias.{' '}
            <Link to="/suprimentos" className="link-action">Conferir estoque →</Link>
          </div>
        </div>
      )}

      {/* 4 Cards de KPI */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
          gap: 16,
        }}
      >
        <KpiCard
          title="Voluntários ativos"
          value={voluntariosAtivos}
          subtitle={`${dados?.voluntarios?.total ?? voluntariosAtivos} cadastrados no total`}
          icon={Users}
        />
        <KpiCard
          title="Arrecadado no período"
          value={formatarMoeda(arrecadadoMes)}
          subtitle={`${variacao >= 0 ? '+' : ''}${variacao}% em relação ao mês anterior`}
          icon={HandCoins}
        />
        <KpiCard
          title="Suprimentos em estoque"
          value={estoqueTotal.toLocaleString('pt-BR')}
          subtitle={`Unidades em ${categorias.length || 4} categorias`}
          icon={Package}
        />
        <KpiCard
          title="Atendimentos no período"
          value={atendimentosMes}
          subtitle={`${agendaHoje.length} agendado(s) para hoje`}
          icon={CalendarCheck}
        />
      </div>

      {/* Linha Central: Gráfico de Estoque/Categorias + Agenda de Hoje */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: 16,
        }}
      >
        <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
              <h2 style={{ fontSize: 16, fontWeight: 700 }}>Estoque disponível por categoria</h2>
              <span className="badge badge-green">Disponível</span>
            </div>
            <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginBottom: 24 }}>
              Distribuição atual de unidades liberadas para destinação
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14, alignItems: 'end', height: 170, paddingTop: 16 }}>
            {(categorias.length ? categorias : [
              { categoria: 'ALIMENTOS', descricao: 'Alimentos', quantidade: 0 },
              { categoria: 'ROUPAS', descricao: 'Roupas', quantidade: 0 },
              { categoria: 'REMEDIOS', descricao: 'Remédios', quantidade: 0 },
              { categoria: 'UTENSILIOS', descricao: 'Utensílios', quantidade: 0 },
            ]).map((cat, idx) => {
              const qtd = Number(cat.quantidade || 0);
              const altura = Math.max(18, Math.round((qtd / maxCat) * 130));
              const destaque = qtd === maxCat && qtd > 0;
              return (
                <div key={cat.categoria || idx} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontSize: 12, fontWeight: 600 }}>{qtd}</span>
                  <div
                    style={{
                      width: '100%',
                      maxWidth: 68,
                      height: altura,
                      borderRadius: '8px 8px 4px 4px',
                      backgroundColor: destaque ? 'var(--green-primary)' : 'var(--green-chart-muted)',
                      transition: 'height 0.3s ease',
                    }}
                  />
                  <span style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>{cat.descricao}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 2 }}>Agenda de hoje</h2>
            <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginBottom: 14 }}>
              Sessões programadas para o dia
            </p>

            {agendaHoje.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', padding: '24px 0' }}>
                Nenhum atendimento agendado para hoje.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {agendaHoje.slice(0, 4).map((at) => {
                  const hora = at.data_hora_inicio ? new Date(at.data_hora_inicio).toTimeString().slice(0, 5) : '--:--';
                  return (
                    <div
                      key={at.id}
                      style={{
                        display: 'flex',
                        gap: 14,
                        padding: '11px 0',
                        borderBottom: '1px solid var(--border-color)',
                      }}
                    >
                      <span style={{ fontWeight: 700, color: 'var(--green-primary)', minWidth: 44 }}>{hora}</span>
                      <div>
                        <div style={{ fontWeight: 600 }}>{at.tipo_atendimento}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                          {at.nome_beneficiario} · {at.voluntario?.nome_completo || 'Voluntário'} · {at.sala}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div style={{ marginTop: 14 }}>
            <Link to="/atendimentos" className="link-action" style={{ fontSize: 13 }}>
              Ver agenda completa →
            </Link>
          </div>
        </div>
      </div>

      {/* Aguardando Triagem */}
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <div>
            <h2 style={{ fontSize: 16, fontWeight: 700 }}>Aguardando triagem</h2>
            <p style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
              Lotes recebidos ou em avaliação antes da liberação
            </p>
          </div>
          <Link to="/suprimentos" className="link-action" style={{ fontSize: 13 }}>
            Gerenciar estoque →
          </Link>
        </div>

        {lotesTriagem.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>Nenhum lote pendente de triagem no momento.</p>
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Suprimento</th>
                  <th>Quantidade</th>
                  <th>Validade</th>
                  <th>Situação</th>
                </tr>
              </thead>
              <tbody>
                {lotesTriagem.slice(0, 5).map((item) => (
                  <tr key={item.id}>
                    <td><strong>{item.descricao}</strong></td>
                    <td>{item.quantidade} un.</td>
                    <td>{formatarData(item.data_validade)}</td>
                    <td>
                      <span className={`badge ${item.status === 'EM_TRIAGEM' ? 'badge-amber' : 'badge-green'}`}>
                        {item.status === 'EM_TRIAGEM' ? 'Em Triagem' : 'Recebido'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Ações Rápidas */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
        <Link to="/doacoes/nova" className="btn btn-primary">
          <Plus size={16} />
          <span>Registrar doação</span>
        </Link>
        <Link to="/voluntarios/novo" className="btn btn-secondary">
          <UserPlus size={16} />
          <span>Cadastrar voluntário</span>
        </Link>
        <Link to="/suprimentos/novo" className="btn btn-secondary">
          <PackagePlus size={16} />
          <span>Receber suprimento</span>
        </Link>
        <Link to="/atendimentos/novo" className="btn btn-secondary">
          <CalendarPlus size={16} />
          <span>Agendar atendimento</span>
        </Link>
      </div>
    </div>
  );
}