import Sidebar from "./Sidebar";
import { useAuth } from "../authentication/AuthContext";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export default function Topbar() {
  const { user } = useAuth();

  return (
    <header className="w-full bg-white shadow-sm flex items-center justify-between px-6 py-4">
      {/* Mobile Menu */}
      <Sidebar isMobile={true} />

      <h1 className="text-lg font-semibold text-slate-800">
        Welcome, {user.name}
      </h1>

      <Avatar>
        <AvatarImage src={`https://api.dicebear.com/7.x/thumbs/svg?seed=${user.name}`} />
        <AvatarFallback>{user.name[0]}</AvatarFallback>
      </Avatar>
    </header>
  );
}
