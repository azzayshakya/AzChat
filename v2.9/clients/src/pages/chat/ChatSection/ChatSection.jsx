import MessageInput from "../MessageInput/MessageInput";
import NoMessage from "../../../components/NoMessage";
import GroupHeader from "./components/groupHeader";
import MessageList from "./components/MessageList";
import ChatHeader from "./components/ChatHeader";

export default function ChatSection({
  selected,
  isGroupSelected,
  user,
  messages,
  loadingMsgs,
  firstUnreadIndex,
  text,
  sending,
  onTextChange,
  onSend,
  onMessageDeleted,
  onFileSent,
  onGroupUpdated,
  isOnline,
}) {
  if (!selected) {
    return (
      <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
        <NoMessage />
      </div>
    );
  }

  const isAnonymous = isGroupSelected && Boolean(selected.isAnonymous);
  const isRestricted = isGroupSelected && selected.status === "restricted";
  const isBlocked = isGroupSelected && selected.status === "blocked";

  const inputPlaceholder = isAnonymous
    ? `Send anonymously to ${selected.name}...`
    : isGroupSelected
      ? `Message ${selected.name}...`
      : `Message ${selected.username}...`;

  const renderFooter = () => {
    if (isBlocked) {
      return (
        <div
          style={{
            margin: "8px 15px 14px",
            padding: "14px 18px",
            borderRadius: 11,
            background: "rgba(255, 77, 79, 0.12)",
            border: "1px solid rgba(255, 77, 79, 0.4)",
            color: "#ff7875",
            fontSize: 13,
            fontWeight: 600,
            textAlign: "center",
          }}
        >
          🚫 This group has been blocked by an admin.
        </div>
      );
    }

    if (isRestricted) {
      return (
        <div
          style={{
            margin: "8px 15px 14px",
            padding: "14px 18px",
            borderRadius: 11,
            background: "rgba(250, 173, 20, 0.12)",
            border: "1px solid rgba(250, 173, 20, 0.4)",
            color: "#ffd666",
            fontSize: 13,
            fontWeight: 600,
            textAlign: "center",
          }}
        >
          🔒 This group is currently restricted by an admin. You cannot send
          messages.
        </div>
      );
    }

    return (
      <MessageInput
        value={text}
        onChange={onTextChange}
        onSend={onSend}
        sending={sending}
        placeholder={inputPlaceholder}
        selectedId={selected.id}
        isGroup={isGroupSelected}
        onFileSent={onFileSent}
      />
    );
  };

  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
      {isGroupSelected ? (
        <GroupHeader
          group={selected}
          currentUserId={user.id}
          onGroupUpdated={onGroupUpdated}
        />
      ) : (
        <ChatHeader contact={selected} isOnline={isOnline(selected.id)} />
      )}

      <MessageList
        messages={messages}
        currentUserId={user.id}
        loadingMsgs={loadingMsgs}
        firstUnreadIndex={firstUnreadIndex}
        onMessageDeleted={onMessageDeleted}
        isGroup={isGroupSelected}
        isAnonymous={isAnonymous}
        groupMembers={isGroupSelected ? selected.members : null}
      />

      {renderFooter()}
    </div>
  );
}
