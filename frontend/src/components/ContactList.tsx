import { useEffect } from "react";
import { useChatsStore } from "../store/useChatsStore";
import UsersLoadingSkeleton from "./UsersLoadingSkeleton";
// import { useAuthStore } from "../store/useAuthStore";

function ContactList() {
  const { getAllContacts, allContacts, setSelectedContact, isLoadingContacts } = useChatsStore();
  // const { onlineUsers } = useAuthStore() as unknown as { onlineUsers: string[] };

  useEffect(() => {
    getAllContacts();
  }, [getAllContacts]);

  if (isLoadingContacts) return <UsersLoadingSkeleton />;

  return (
    <>
      {allContacts.map((contact) => {
        // const peerUserId = contact.contact?._id;
        // const isOnline = peerUserId && onlineUsers.includes(peerUserId);
        return (
        <div
          key={contact._id}
          className="bg-cyan-500/10 p-4 rounded-lg cursor-pointer hover:bg-cyan-500/20 transition-colors"
          onClick={() => setSelectedContact(contact)}
        >
          <div className="flex items-center gap-3">
            {/* TODO: Add online/offline status based on the onlineUsers state from useAuthStore */}
            <div className={`avatar avatar-online`}>
              <div className="size-12 rounded-full">
                <img src={contact.contact.profilePicture || "/avatar.png"} alt={contact.contact.name || "Contact avatar"} />
              </div>
            </div>
            <h4 className="text-slate-200 font-medium">{contact.contact.name}</h4>
          </div>
        </div>
      );
      })}
    </>
  );
 
}
export default ContactList;
