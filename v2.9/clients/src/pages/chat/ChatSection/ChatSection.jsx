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

      <MessageInput
        value={text}
        onChange={onTextChange}
        onSend={onSend}
        sending={sending}
        placeholder={
          isAnonymous
            ? `Send anonymously to ${selected.name}...`
            : isGroupSelected
              ? `Message ${selected.name}...`
              : `Message ${selected.username}...`
        }
        selectedId={selected.id}
        isGroup={isGroupSelected}
        onFileSent={onFileSent}
      />
    </div>
  );
}
