import { CalendarDaysIcon, LayoutDashboardIcon, LogOutIcon, SparklesIcon, UsersIcon, Wand2Icon } from 'lucide-react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';

const Sidebar = ({ isOpen, setIsOpen }: { isOpen: boolean; setIsOpen: (val: boolean) => void }) => {
    const { logout, user } = useAuth();
    const location = useLocation();
    const navigate = useNavigate();

    const handleSignOut = () => {
        logout();
        navigate("/login");
    };

    const navItems = [
        { name: "Dashboard", icon: LayoutDashboardIcon, path: "/dashboard", badge: null },
        { name: "AI Studio", icon: Wand2Icon, path: "/ai-composer", badge: "Gemini + FLUX" },
        { name: "Scheduler", icon: CalendarDaysIcon, path: "/schedule", badge: null },
        { name: "Connected Channels", icon: UsersIcon, path: "/accounts", badge: null },
    ];

    return (
        <aside
            className={`fixed inset-y-0 left-0 z-50 w-72 bg-slate-950 text-slate-300 border-r border-slate-800/80 flex flex-col h-full transform transition-all duration-300 ease-in-out md:relative md:translate-x-0 ${
                isOpen ? "translate-x-0 shadow-2xl" : "-translate-x-full"
            }`}
        >
            {/* Brand Header */}
            <div className="p-6 pb-5 border-b border-slate-800/60">
                <div className="flex items-center gap-3">
                    <div className="size-10 rounded-xl bg-gradient-to-tr from-violet-600 via-indigo-600 to-cyan-400 p-0.5 shadow-lg shadow-violet-500/20 flex items-center justify-center">
                        <div className="size-full bg-slate-950 rounded-[10px] flex items-center justify-center">
                            <SparklesIcon className="size-5 text-violet-400" />
                        </div>
                    </div>
                    <div>
                        <div className="flex items-center gap-2">
                            <span className="text-base font-semibold tracking-tight text-white">Social Scheduler</span>
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-violet-500/20 text-violet-300 border border-violet-500/30">
                                AI
                            </span>
                        </div>
                        <p className="text-xs text-slate-500">Autonomous Social Publishing</p>
                    </div>
                </div>

                {/* System status pill */}
                <div className="mt-4 flex items-center justify-between px-3 py-1.5 rounded-lg bg-slate-900/80 border border-slate-800 text-xs">
                    <div className="flex items-center gap-2">
                        <span className="relative flex size-2">
                            <span className="animate-ping absolute inline-flex size-full rounded-full bg-emerald-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full size-2 bg-emerald-500"></span>
                        </span>
                        <span className="text-slate-400 font-medium">Cron Queue</span>
                    </div>
                    <span className="text-emerald-400 font-mono text-[11px]">Active (60s)</span>
                </div>
            </div>

            {/* Quick Action */}
            <div className="px-4 pt-4">
                <button
                    onClick={() => {
                        navigate("/ai-composer");
                        setIsOpen(false);
                    }}
                    className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white font-medium text-xs tracking-wide shadow-md shadow-violet-900/30 transition-all cursor-pointer group"
                >
                    <Wand2Icon className="size-3.5 group-hover:rotate-12 transition-transform" />
                    <span>Create with AI</span>
                </button>
            </div>

            {/* Nav section */}
            <div className="px-5 pt-5 pb-2">
                <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Workspace</span>
            </div>

            {/* Nav links */}
            <nav className="flex-1 px-3 space-y-1.5 overflow-y-auto">
                {navItems.map((item) => {
                    const isActive = location.pathname === item.path;

                    return (
                        <NavLink
                            key={item.name}
                            to={item.path}
                            end={item.path === "/dashboard"}
                            onClick={() => setIsOpen(false)}
                            className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all duration-200 border ${
                                isActive
                                    ? "bg-violet-600/15 text-white border-violet-500/30 shadow-xs shadow-violet-500/10"
                                    : "text-slate-400 hover:text-slate-200 hover:bg-slate-900/60 border-transparent"
                            }`}
                        >
                            <item.icon
                                className={`size-4 shrink-0 transition-colors ${
                                    isActive ? "text-violet-400" : "text-slate-400"
                                }`}
                            />
                            <span className="flex-1">{item.name}</span>
                            {item.badge && (
                                <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-slate-800 text-violet-300 border border-slate-700/60">
                                    {item.badge}
                                </span>
                            )}
                            {isActive && <span className="size-1.5 rounded-full bg-violet-400 shadow-sm shadow-violet-400" />}
                        </NavLink>
                    );
                })}
            </nav>

            {/* User Footer */}
            <div className="p-3 m-3 rounded-2xl bg-slate-900/70 border border-slate-800/80">
                <div className="flex items-center gap-3 p-1.5">
                    <div className="size-9 rounded-xl bg-gradient-to-tr from-violet-600 to-indigo-600 flex items-center justify-center text-white text-xs font-bold shadow-xs">
                        {user?.name?.charAt(0).toUpperCase() || "U"}
                    </div>

                    <div className="flex-1 min-w-0">
                        <div className="text-xs font-semibold text-white truncate">{user?.name || "Content Creator"}</div>
                        <div className="text-[11px] text-slate-400 truncate">{user?.email || ""}</div>
                    </div>
                </div>

                <button
                    onClick={handleSignOut}
                    className="mt-2 flex items-center justify-center gap-2 py-1.5 w-full rounded-lg text-xs font-medium text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
                >
                    <LogOutIcon className="size-3.5" />
                    <span>Sign Out</span>
                </button>
            </div>
        </aside>
    );
};

export default Sidebar;
