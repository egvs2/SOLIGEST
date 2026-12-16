// frontend/src/pages/voluntarios/VoluntariosPage.jsx
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, ShieldCheck } from 'lucide-react';
import { voluntarioService } from '../../services/voluntarioService';
import { mascararEmailLista, mascararTelefoneLista } from '../../utils/formatters';
import { AREAS_ATUACAO, STATUS_VOLUNTARIO, rotuloStatus } from '../../utils/rotulos';
import { lerErro } from '../../utils/erros';
import { useToast } from '../../components/Toast';
import { ConfirmarModal } from '../../components/Modal';
import { Paginacao } from '../../components/Paginacao';

const LIMITE = 10;

export function VoluntariosPage() {
  const toast = useToast();
  const [resultado, setResultado] = useState({ itens: [], total: 0, pagina: 1, totalPaginas: 0 });
  const [busca, setBusca] = useState('');
  const [nomeAplicado, setNomeAplicado] = useState('');
  const [filtroArea, setFiltroArea] = useState('');
  const [filtroStatus, setFiltroStatus] = useState('ATIVO');
  const [pagina, setPagina] = useState(1);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [inativando, setInativando] = useState(null);
  const [ocupado, setOcupado] = useState(false);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro('');
    try {
      const params = { pagina, limite: LIMITE, status: filtroStatus };
      if (nomeAplicado) params.nome = nomeAplicado;
      if (filtroArea) params.areaAtuacao = filtroArea;
      setResultado(await voluntarioService.listar(params));
    } catch (err) {
      setErro(lerErro(err, 'Não foi possível carregar os voluntários.').mensagem);
    } finally {
      setCarregando(false);
    }
  }, [pagina, nomeAplicado, filtroArea, filtroStatus]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  function aplicarFiltro(setter) {
    return (e) => {
      setter(e.target.value);
      setPagina(1);
    };
  }

  async function alterarStatus(vol, novoStatus) {
    setOcupado(true);
    try {
      await voluntarioService.alterarStatus(vol.id, novoStatus);
      toast.sucesso(`${vol.nomeCompleto} agora está ${STATUS_VOLUNTARIO[novoStatus].rotulo.toLowerCase()}.`);
      setInativando(null);
      carregar();
    } catch (err) {
      toast.erro(lerErro(err, 'Erro ao alterar o status do voluntário.').mensagem);
    } finally {
      setOcupado(false);
    }
  }

  function handleToggleStatus(vol) {
    if (vol.status === 'ATIVO') setInativando(vol); // pede confirmação antes de inativar
    else alterarStatus(vol, 'ATIVO');
  }

  const lista = resultado.itens;

  function acoes(v) {
    return (
      <>
        <Link to={`/voluntarios/${v.id}/editar`} className="link-action" data-testid={`editar-voluntario-${v.id}`}>Editar</Link>
        <button
          type="button"
          className={v.status === 'ATIVO' ? 'link-danger' : 'link-action'}
          onClick={() => handleToggleStatus(v)}
          data-testid={`status-voluntario-${v.id}`}
        >
          {v.status === 'ATIVO' ? 'Inativar' : 'Reativar'}
        </button>
      </>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 26, fontWeight: 700, letterSpacing: '-0.02em' }}>Voluntários</h1>
          <p style={{ color: 'var(--text-secondary)' }}>
            Pessoas, disponibilidades e áreas de atuação da instituição.
          </p>
        </div>
        <Link to="/voluntarios/novo" className="btn btn-primary" data-testid="btn-novo-voluntario">
          <Plus size={16} />
          <span>Novo voluntário</span>
        </Link>
      </div>

      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setNomeAplicado(busca.trim());
            setPagina(1);
          }}
          style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10 }}
        >
          <div style={{ position: 'relative' }}>
            <Search size={16} color="var(--text-muted)" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
            <input
              type="search"
              className="form-control"
              style={{ width: '100%', paddingLeft: 36 }}
              placeholder="Buscar por nome (Enter)"
              aria-label="Buscar por nome"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              data-testid="busca-voluntario"
            />
          </div>

          <select className="form-control" value={filtroArea} onChange={aplicarFiltro(setFiltroArea)} aria-label="Filtrar por área">
            <option value="">Todas as áreas</option>
            {AREAS_ATUACAO.map((area) => <option key={area} value={area}>{area}</option>)}
          </select>

          <select className="form-control" value={filtroStatus} onChange={aplicarFiltro(setFiltroStatus)} aria-label="Filtrar por status" data-testid="filtro-status-voluntario">
            <option value="ATIVO">Ativos</option>
            <option value="INATIVO">Inativos</option>
            <option value="TODOS">Todos os status</option>
          </select>
        </form>

        {erro ? (
          <div className="alert-box alert-red" role="alert">
            <span>{erro}</span>
            <button type="button" className="link-action" onClick={carregar}>Tentar de novo</button>
          </div>
        ) : carregando ? (
          <p style={{ color: 'var(--text-secondary)' }}>Carregando voluntários...</p>
        ) : lista.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', padding: '20px 0' }}>
            Nenhum voluntário encontrado com os filtros selecionados.
          </p>
        ) : (
          <>
            <div className="table-wrapper desktop-only-table">
              <table className="data-table" data-testid="tabela-voluntarios">
                <thead>
                  <tr>
                    <th>Nome</th>
                    <th>Contato protegido</th>
                    <th>Área de atuação</th>
                    <th>Disponibilidade</th>
                    <th>Status</th>
                    <th>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {lista.map((v) => {
                    const st = rotuloStatus(STATUS_VOLUNTARIO, v.status);
                    return (
                      <tr key={v.id}>
                        <td><strong>{v.nomeCompleto}</strong><div className="form-hint">CPF {v.cpf}</div></td>
                        <td style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                          <div>{mascararEmailLista(v.email)}</div>
                          <div>{mascararTelefoneLista(v.telefone)}</div>
                        </td>
                        <td>{v.areaAtuacao}</td>
                        <td>{v.disponibilidade}</td>
                        <td><span className={`badge ${st.classe}`}>{st.rotulo}</span></td>
                        <td><div style={{ display: 'flex', gap: 12, fontSize: 13 }}>{acoes(v)}</div></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="mobile-only-cards" style={{ display: 'none', flexDirection: 'column', gap: 12 }}>
              {lista.map((v) => {
                const st = rotuloStatus(STATUS_VOLUNTARIO, v.status);
                return (
                  <div key={v.id} className="card" style={{ padding: 16 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                      <strong>{v.nomeCompleto}</strong>
                      <span className={`badge ${st.classe}`}>{st.rotulo}</span>
                    </div>
                    <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{v.areaAtuacao}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>{v.disponibilidade}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
                      {mascararEmailLista(v.email)} · {mascararTelefoneLista(v.telefone)}
                    </div>
                    <div style={{ marginTop: 12, paddingTop: 10, borderTop: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                      {acoes(v)}
                    </div>
                  </div>
                );
              })}
            </div>

            <Paginacao pagina={resultado.pagina} totalPaginas={resultado.totalPaginas} total={resultado.total} onMudar={setPagina} />
          </>
        )}
      </div>

      <div className="alert-box alert-green">
        <ShieldCheck size={18} style={{ flexShrink: 0, marginTop: 2 }} />
        <div style={{ fontSize: 13 }}>
          <strong>Dados pessoais com acesso restrito</strong>
          <div>CPF e contatos aparecem com máscara na listagem. A inativação mantém o histórico do voluntário e não apaga seus registros.</div>
        </div>
      </div>

      <ConfirmarModal
        aberto={Boolean(inativando)}
        titulo="Inativar voluntário"
        mensagem={inativando ? `Deseja inativar ${inativando.nomeCompleto}? Ele não poderá receber novos agendamentos, mas o histórico será preservado.` : ''}
        textoConfirmar="Inativar"
        perigo
        ocupado={ocupado}
        onConfirmar={() => alterarStatus(inativando, 'INATIVO')}
        onFechar={() => setInativando(null)}
      />

      <style>{`
        @media (max-width: 768px) {
          .desktop-only-table { display: none; }
          .mobile-only-cards { display: flex !important; }
        }
      `}</style>
    </div>
  );
}
