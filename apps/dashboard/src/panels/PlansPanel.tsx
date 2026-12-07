import type { Dashboard } from "../useDashboard.js";
import {
  formatPlanPrice,
  formatPlanLimits,
} from "../dashboard-model.js";

export const PlansPanel = ({ d }: { d: Dashboard }) => {
  const {
    tenants,
    plans,
    planForm,
    setPlanForm,
    editingPlanId,
    setEditingPlanId,
    planEdit,
    setPlanEdit,
    viewState,
    loadTenants,
    handleCreatePlanSubmit,
    handleUpdatePlanSubmit,
    handleDeletePlan,
    handleUnlinkTenantPlan,
  } = d;

  return (
    <>
      <section className="surface plan-section panel-section panel-plans" id="plans">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Catálogo</p>
            <h2>Planos disponíveis</h2>
            <p className="section-subtitle">
              {plans.length === 0
                ? "Nenhum plano foi carregado."
                : `${plans.length} plano(s) sincronizado(s) com a API.`}
            </p>
          </div>
          <button
            type="button"
            className="secondary"
            onClick={() => void loadTenants()}
            disabled={viewState.loading}
          >
            Recarregar
          </button>
        </div>

        <div className="plan-grid">
          {plans.length === 0 ? (
            <div className="empty-state">
              <strong>Nenhum plano carregado.</strong>
              <p>
                Verifique a API administrativa ou recarregue a sessão para buscar o catálogo.
              </p>
            </div>
          ) : (
            plans.map((plan) => {
              const limits = formatPlanLimits(plan.limits);

              return (
                <article className="surface plan-card" key={plan.id}>
                  <div className="plan-card-header">
                    <div>
                      <p className="eyebrow">{plan.slug}</p>
                      <h3>{plan.name}</h3>
                    </div>
                    <span className={plan.isActive ? "status-pill success" : "status-pill"}>
                      {plan.isActive ? "Ativo" : "Inativo"}
                    </span>
                  </div>
                  <strong>{formatPlanPrice(plan.priceCents)}</strong>
                  <dl className="plan-limits">
                    <div>
                      <dt>Mensagens/min</dt>
                      <dd>{limits.messagesPerMinute ?? "Sem limite"}</dd>
                    </div>
                    <div>
                      <dt>Conversas/dia</dt>
                      <dd>{limits.conversationsPerDay ?? "Sem limite"}</dd>
                    </div>
                  </dl>
                  <small>ID {plan.id}</small>
                  <div className="plan-actions">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingPlanId(editingPlanId === plan.id ? null : plan.id);
                        setPlanEdit({
                          name: plan.name,
                          priceCents: String(plan.priceCents),
                          isActive: plan.isActive,
                          messagesPerMinute: limits.messagesPerMinute ? String(limits.messagesPerMinute) : "",
                          conversationsPerDay: limits.conversationsPerDay ? String(limits.conversationsPerDay) : "",
                        });
                      }}
                    >
                      Editar
                    </button>
                    <button type="button" onClick={() => void handleDeletePlan(plan.id)}>Apagar</button>
                  </div>
                  {editingPlanId === plan.id && (
                    <form
                      className="stack"
                      onSubmit={(event) => {
                        event.preventDefault();
                        void handleUpdatePlanSubmit(plan.id);
                      }}
                    >
                      <label>
                        <span>Nome</span>
                        <input value={planEdit.name} onChange={(e) => setPlanEdit({ ...planEdit, name: e.target.value })} />
                      </label>
                      <label>
                        <span>Preco (centavos)</span>
                        <input value={planEdit.priceCents} onChange={(e) => setPlanEdit({ ...planEdit, priceCents: e.target.value })} />
                      </label>
                      <label>
                        <span>Ativo</span>
                        <input type="checkbox" checked={planEdit.isActive} onChange={(e) => setPlanEdit({ ...planEdit, isActive: e.target.checked })} />
                      </label>
                      <label>
                        <span>Mensagens/min</span>
                        <input
                          type="number"
                          min="0"
                          value={planEdit.messagesPerMinute}
                          onChange={(e) => setPlanEdit({ ...planEdit, messagesPerMinute: e.target.value })}
                          placeholder="Sem limite"
                        />
                      </label>
                      <label>
                        <span>Conversas/dia</span>
                        <input
                          type="number"
                          min="0"
                          value={planEdit.conversationsPerDay}
                          onChange={(e) => setPlanEdit({ ...planEdit, conversationsPerDay: e.target.value })}
                          placeholder="Sem limite"
                        />
                      </label>
                      <button type="submit" className="primary">Salvar plano</button>
                    </form>
                  )}
                  {tenants.some((t) => t.planId === plan.id) && (
                    <div className="plan-tenants">
                      <small>Tenants vinculados</small>
                      <ul>
                        {tenants.filter((t) => t.planId === plan.id).map((t) => (
                          <li key={`unlink-${t.id}`}>
                            {t.publicId}
                            {" "}
                            <button type="button" onClick={() => void handleUnlinkTenantPlan(t.id)}>
                              Desvincular
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </article>
              );
            })
          )}
        </div>

        <form
          className="stack"
          onSubmit={(event) => {
            event.preventDefault();
            void handleCreatePlanSubmit(event);
          }}
        >
          <h3>Criar plano</h3>
          <label>
            <span>Slug</span>
            <input required value={planForm.slug} onChange={(e) => setPlanForm({ ...planForm, slug: e.target.value })} />
          </label>
          <label>
            <span>Nome</span>
            <input required value={planForm.name} onChange={(e) => setPlanForm({ ...planForm, name: e.target.value })} />
          </label>
          <label>
            <span>Preco (centavos)</span>
            <input value={planForm.priceCents} onChange={(e) => setPlanForm({ ...planForm, priceCents: e.target.value })} />
          </label>
          <label>
            <span>Mensagens/min</span>
            <input
              type="number"
              min="0"
              value={planForm.messagesPerMinute}
              onChange={(e) => setPlanForm({ ...planForm, messagesPerMinute: e.target.value })}
              placeholder="Sem limite"
            />
          </label>
          <label>
            <span>Conversas/dia</span>
            <input
              type="number"
              min="0"
              value={planForm.conversationsPerDay}
              onChange={(e) => setPlanForm({ ...planForm, conversationsPerDay: e.target.value })}
              placeholder="Sem limite"
            />
          </label>
          <button type="submit" className="primary">Criar plano</button>
        </form>
      </section>
    </>
  );
};
