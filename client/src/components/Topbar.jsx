import Sidebar from "./Sidebar";
import { useAuth } from "../authentication/AuthContext";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export default function Topbar() {
  const { user } = useAuth();

  return (
    <header className="w-full bg-white shadow-sm flex items-center justify-between px-3 sm:px-4 md:px-6 py-3 md:py-4">
      {/* Mobile Menu */}
      <Sidebar isMobile={true} />

      {/* Mobile: Hidden welcome message, Tablet/Desktop: Show welcome message */}
      <div className="hidden sm:block flex-1 text-center">
        <h1 className="text-sm sm:text-base md:text-lg font-semibold text-slate-800 truncate">
          Welcome, {user.name}
        </h1>
      </div>

      {/* Mobile: Show only avatar, Tablet/Desktop: Show avatar with space */}
      <div className="flex items-center">
        <Avatar className="w-8 h-8 sm:w-9 sm:h-9 md:w-10 md:h-10">
          <AvatarImage src={`https://api.dicebear.com/7.x/thumbs/svg?seed=${user.name}`} />
          <AvatarFallback className="text-xs sm:text-sm">{user.name[0]}</AvatarFallback>
        </Avatar>
      </div>
    </header>
  );
}
