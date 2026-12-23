import { useEffect } from "react";
import { useChatsStore } from "../store/useChatsStore";
import { useAuthStore } from "../store/useAuthStore";
import UsersLoadingSkeleton from "./UsersLoadingSkeleton";
import NoChatsFound from "./NoChatsFound";

function ChatsList() {
  const { getAllChats, allChats, isLoadingChats, setSelectedContact } = useChatsStore();
  const currentUser = useAuthStore((state) => state.user);

  useEffect(() => {
    getAllChats();
  }, [getAllChats]);

  if (isLoadingChats) return <UsersLoadingSkeleton />;
  if (allChats.length === 0) return <NoChatsFound />;

  return (
    <>
      {allChats.map((chat) => {
        const peerUser = chat.participants.find(
          (user) => user.contact._id !== currentUser?._id
        );
        return (
          <div
            key={chat._id}
            className="bg-cyan-500/10 p-4 rounded-lg cursor-pointer hover:bg-cyan-500/20 transition-colors"
            onClick={() => setSelectedContact(peerUser || null)}
          >
            <div className="flex items-center gap-3">
              <div className="avatar avatar-online">
                <div className="size-12 rounded-full">
                  <img
                    src={peerUser?.contact.profilePicture || "/avatar.png"}
                    alt={peerUser?.contact.name || "User avatar"}
                  />
                </div>
              </div>
              <h4 className="text-slate-200 font-medium truncate">
                {peerUser?.contact.name || "Unknown User"}
              </h4>
            </div>
          </div>
        );
      })}
    </>
  );
}
export default ChatsList;
