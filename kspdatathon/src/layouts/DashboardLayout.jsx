import React, { useState } from 'react';
import { Outlet, NavLink } from 'react-router-dom';
import { LayoutDashboard, Network, MessageSquare, ShieldAlert, FileText, Settings, User } from 'lucide-react';

export default function DashboardLayout() {
  const [role, setRole] = useState('state_official');

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-slate-950 text-slate-100 font-sans">
      
      {/* SIDEBAR */}
      <aside className="w-64 flex-shrink-0 bg-slate-900/40 border-r border-slate-800 backdrop-blur-xl flex flex-col">
        <div className="h-16 flex items-center px-6 border-b border-slate-800">
          <ShieldAlert className="text-blue-500 mr-3" size={24} />
          <span className="text-lg font-bold tracking-wider text-slate-100">CRIME<span className="text-blue-500">NET</span></span>
        </div>
        
        <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
          <p className="px-2 text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 mt-4">Intelligence</p>
          <NavLink to="/dashboard" className={({isActive}) => `nav-item ${isActive ? 'active' : ''}`}>
            <LayoutDashboard size={20} />
            <span>State Analytics</span>
          </NavLink>
          
          <p className="px-2 text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 mt-6">Investigation</p>
          <NavLink to="/workspace" className={({isActive}) => `nav-item ${isActive ? 'active' : ''}`}>
            <Network size={20} />
            <span>Graph Workspace</span>
          </NavLink>
          <NavLink to="/copilot" className={({isActive}) => `nav-item ${isActive ? 'active' : ''}`}>
            <MessageSquare size={20} />
            <span>Agentic Copilot</span>
          </NavLink>
        </nav>
        
        <div className="p-4 border-t border-slate-800">
          <div className="flex items-center gap-3 px-2 py-2 rounded-lg bg-slate-800/30 border border-slate-700/50">
            <div className="bg-slate-700 rounded-full p-1.5 text-blue-400">
              <User size={16} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-slate-200 truncate">Sanjeev Kumar</p>
              <select 
                className="w-full bg-transparent text-xs text-blue-400 outline-none cursor-pointer"
                value={role}
                onChange={e => setRole(e.target.value)}
              >
                <option className="bg-slate-800 text-slate-200" value="state_official">Director General</option>
                <option className="bg-slate-800 text-slate-200" value="inspector">Station Inspector</option>
              </select>
            </div>
          </div>
        </div>
      </aside>

      {/* MAIN CONTENT AREA */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden relative bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-slate-900/40 via-slate-950 to-slate-950">
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-[0.02] mix-blend-overlay pointer-events-none"></div>
        <div className="flex-1 overflow-auto z-10 p-6">
          <Outlet context={{ role }} />
        </div>
      </main>
      
    </div>
  );
}
