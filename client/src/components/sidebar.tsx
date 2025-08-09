import { Link, useLocation } from "wouter";
import { Mic, Upload, History, CheckSquare, Bot, Settings, User, Activity } from "lucide-react";

export default function Sidebar() {
  const [location] = useLocation();

  const navItems = [
    { path: "/", icon: Activity, label: "Dashboard", active: location === "/" },
    { path: "/record", icon: Mic, label: "Record Meeting", active: location === "/record" },
    { path: "/upload", icon: Upload, label: "Upload Files", active: location === "/upload" },
    { path: "/meetings", icon: History, label: "Meeting History", active: location === "/meetings" },
    { path: "/tasks", icon: CheckSquare, label: "Extracted Tasks", active: location === "/tasks" },
    { path: "/chat", icon: Bot, label: "AI Assistant", active: location === "/chat" },
  ];

  return (
    <aside className="w-64 bg-white border-r border-gray-200 flex flex-col" data-testid="sidebar">
      {/* Logo and Brand */}
      <div className="p-6 border-b border-gray-100">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-brand-blue rounded-lg flex items-center justify-center">
            <Mic className="text-white text-sm" size={16} />
          </div>
          <h1 className="text-xl font-bold text-gray-900">MeetingMind</h1>
        </div>
      </div>

      {/* Navigation Menu */}
      <nav className="flex-1 p-4 space-y-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <Link key={item.path} href={item.path}>
              <div
                className={`flex items-center space-x-3 px-3 py-2 rounded-lg font-medium transition-colors cursor-pointer ${
                  item.active
                    ? "bg-brand-blue bg-opacity-10 text-brand-blue"
                    : "text-gray-600 hover:bg-gray-50"
                }`}
                data-testid={`nav-${item.label.toLowerCase().replace(/\s+/g, '-')}`}
              >
                <Icon className="w-5 h-5" />
                <span>{item.label}</span>
              </div>
            </Link>
          );
        })}
      </nav>

      {/* Settings and User */}
      <div className="p-4 border-t border-gray-100">
        <Link href="/settings">
          <div
            className="flex items-center space-x-3 px-3 py-2 text-gray-600 hover:bg-gray-50 rounded-lg transition-colors cursor-pointer"
            data-testid="nav-settings"
          >
            <Settings className="w-5 h-5" />
            <span>Settings</span>
          </div>
        </Link>
        <div className="flex items-center space-x-3 px-3 py-3 mt-2">
          <div className="w-8 h-8 bg-brand-blue rounded-full flex items-center justify-center">
            <User className="text-white text-sm" size={16} />
          </div>
          <div className="flex-1">
            <div className="text-sm font-medium text-gray-900" data-testid="user-name">
              Demo User
            </div>
            <div className="text-xs text-gray-500" data-testid="user-email">
              demo@meetingmind.com
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
