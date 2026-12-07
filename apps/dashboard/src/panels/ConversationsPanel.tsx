import type { TenantConversationRecord } from "../api.js";
import type { Dashboard } from "../useDashboard.js";

const ConversationListItem = ({
  conversation,
  isSelected,
  onSelect,
}: {
  conversation: TenantConversationRecord;
  isSelected: boolean;
  onSelect: (conversationId: string) => void;
}) => (
  <button
    type="button"
    className={`list-row ${isSelected ? "is-selected" : ""}`}
    onClick={() => onSelect(conversation.id)}
  >
    <div>
      <strong>{conversation.visitorId ?? conversation.sessionId}</strong>
      <p className="mono">
        {conversation.currentPage ?? conversation.pageUrl ?? "Pagina nao informada"}
      </p>
      <small>
        {conversation.status === "open" ? "Aberta" : "Fechada"} -{" "}
        {conversation.messageCount} mensagem(s)
      </small>
    </div>
    <div>
      <small>
        {conversation.lastMessageAt
          ? new Date(conversation.lastMessageAt).toLocaleString("pt-BR")
          : new Date(conversation.startedAt).toLocaleString("pt-BR")}
      </small>
    </div>
  </button>
);

const ConversationDetail = ({
  detail,
  messages,
}: {
  detail: NonNullable<Dashboard["selectedConversationDetail"]>;
  messages: Dashboard["selectedConversationMessages"];
}) => (
  <div className="stack">
    <div className="section-heading">
      <div>
        <p className="eyebrow">Detalhe</p>
        <h3>
          {detail.visitorId ??
            detail.sessionId}
        </h3>
        <p className="section-subtitle">
          {detail.currentPage ??
            detail.pageUrl ??
            "Pagina nao informada"}
        </p>
      </div>
    </div>

    <dl className="session-grid">
      <div>
        <dt>Status</dt>
        <dd>
          {detail.status === "open" ? "Aberta" : "Fechada"}
        </dd>
      </div>
      <div>
        <dt>Mensagens</dt>
        <dd>{detail.messageCount}</dd>
      </div>
      <div>
        <dt>Inicio</dt>
        <dd>
          {new Date(detail.startedAt).toLocaleString(
            "pt-BR",
          )}
        </dd>
      </div>
      <div>
        <dt>Ultima atividade</dt>
        <dd>
          {detail.lastMessageAt
            ? new Date(detail.lastMessageAt).toLocaleString(
                "pt-BR",
              )
            : "-"}
        </dd>
      </div>
    </dl>

    <div className="list-card">
      {messages.length === 0 ? (
        <p>Sem mensagens carregadas.</p>
      ) : (
        messages.map((message) => (
          <div className="message-row" key={message.id}>
            <div>
              <strong>{message.role}</strong>
              <p className="mono">{message.type}</p>
            </div>
            <div>
              <p>
                {typeof message.content === "string"
                  ? message.content
                  : JSON.stringify(message.content)}
              </p>
              <small>
                {new Date(message.createdAt).toLocaleString("pt-BR")}
              </small>
            </div>
          </div>
        ))
      )}
    </div>
  </div>
);

export const ConversationsPanel = ({ d }: { d: Dashboard }) => {
  const {
    selectedTenant,
    selectedTenantConversationList,
    selectedConversationDetail,
    selectedConversationId,
    selectedConversationMessages,
    handleSelectConversation,
  } = d;

  return (
    <>
      {selectedTenant ? (
        <section
          className="surface panel-section panel-operations"
          id="conversations"
          data-operations-panel="conversations"
        >
          <div className="section-heading">
            <div>
              <p className="eyebrow">Atendimento</p>
              <h2>Conversas</h2>
              <p className="section-subtitle">
                {selectedTenantConversationList.length === 0
                  ? "Nenhuma conversa encontrada para este tenant."
                  : `${selectedTenantConversationList.length} conversa(s) carregada(s).`}
              </p>
            </div>
          </div>

          <div className="two-column compact">
            <div className="list-card">
              {selectedTenantConversationList.length === 0 ? (
                <p>Sem histórico disponível.</p>
              ) : (
                selectedTenantConversationList.map((conversation) => (
                  <ConversationListItem
                    key={conversation.id}
                    conversation={conversation}
                    isSelected={conversation.id === selectedConversationId}
                    onSelect={handleSelectConversation}
                  />
                ))
              )}
            </div>

            <div className="surface">
              {selectedConversationDetail ? (
                <ConversationDetail
                  detail={selectedConversationDetail}
                  messages={selectedConversationMessages}
                />
              ) : (
                <div className="empty-state">
                  <strong>Selecione uma conversa.</strong>
                  <p>
                    Escolha um item da lista ao lado para abrir o histórico e os metadados.
                  </p>
                </div>
              )}
            </div>
          </div>
        </section>
      ) : null}
    </>
  );
};
