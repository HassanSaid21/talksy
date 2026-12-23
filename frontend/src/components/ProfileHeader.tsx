import { useState, useRef } from "react";
import { LogOutIcon, VolumeOffIcon, Volume2Icon } from "lucide-react";
import { useAuthStore } from "../store/useAuthStore";
import { useChatsStore } from "../store/useChatsStore";
import toast from "react-hot-toast";

const mouseClickSound = new Audio("/sounds/mouse-click.mp3");

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
]);

function ProfileHeader() {
  const { logout, user, updateProfile } = useAuthStore();
  const { isSoundEnabled, toggleSound } = useChatsStore();
  const [isUploading, setIsUploading] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleLogout = async () => {
    try {
      await logout(); 
    } catch (error) {
      console.error("Logout failed:", error);
      toast.error("Logout failed. Please try again.");
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2.5 * 1024 * 1024) {
      toast.error("Profile picture must be smaller than 2.5 MB");
      e.target.value = "";
      return;
    }

    if (!ALLOWED_IMAGE_MIME_TYPES.has(file.type)) {
      toast.error("Only PNG, JPEG, WebP or GIF images are allowed");
      e.target.value = "";
      return;
    }

    setIsUploading(true);
    updateProfile(file)
      .catch((error) => {
        console.error("Failed to update profile picture:", error);
        const message =
          (error as { response?: { data?: { message?: string } } }).response
            ?.data?.message || "Failed to update profile picture. Please try again.";
        toast.error(message);
      })
      .finally(() => {
        setIsUploading(false);
        e.target.value = "";
      });
  };

   return (
    <div className="p-6 border-b border-slate-700/50">
       <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
         {/* AVATAR */}
        <div className="avatar avatar-online ">
            <button
              className="size-14 rounded-full overflow-hidden relative group cursor-pointer"
              type="button"
              disabled={isUploading}
              onClick={() => fileInputRef.current?.click()}
            >
              {isUploading && (
                <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                  <span className="text-white text-xs">Uploading...</span>
                </div>
              )}
              <img
                src={
                  user?.profilePicture || "/avatar.png"}
                alt="User image"
                className="size-full object-cover"
              />
              <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                <span className="text-white text-xs">
                  {isUploading ? "Uploading" : "Change"}
                </span>
              </div>
            </button>

            <input
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              ref={fileInputRef}
              onChange={handleImageUpload}
              className="hidden"
            />
          </div>

          {/* USERNAME & ONLINE TEXT */}
          <div>
            <h3 className="text-slate-200 font-medium text-base max-w-45 truncate">
              {user?.name}
            </h3>

            <p className="text-slate-400 text-xs">Online</p>
          </div>
        </div>

        {/* BUTTONS */}
        <div className="flex gap-4 items-center">
          {/* LOGOUT BTN */}
          <button
            className="text-slate-400 hover:text-slate-200 transition-colors"
            onClick={handleLogout}
          >
            <LogOutIcon className="size-5" />
          </button>

          {/* SOUND TOGGLE BTN */}
          <button
            className="text-slate-400 hover:text-slate-200 transition-colors"
            onClick={() => {
              // play click sound before toggling
              mouseClickSound.currentTime = 0; // reset to start
              mouseClickSound.play().catch((error) => console.log("Audio play failed:", error));
              toggleSound();
            }}
          >
            {isSoundEnabled ? (
              <Volume2Icon className="size-5" />
            ) : (
              <VolumeOffIcon className="size-5" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
    
}
export default ProfileHeader;
