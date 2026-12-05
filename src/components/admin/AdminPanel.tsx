import React, { useState, useEffect } from 'react';
import {
  ShieldAlert,
  Users,
  Wrench,
  Activity,
  Settings,
  Search,
  CheckCircle2,
  TrendingUp,
  QrCode
} from 'lucide-react';
import { api } from '../../services/api';
import { Tool, User, UpiPaymentRecord } from '../../types';
import { INITIAL_TOOLS } from '../../data/toolsData';

export const AdminPanel: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'overview' | 'tools' | 'users' | 'payments' | 'logs'>('overview');
  const [tools, setTools] = useState<Tool[]>(INITIAL_TOOLS);
  const [searchTool, setSearchTool] = useState('');
  const [analytics, setAnalytics] = useState<any>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [payments, setPayments] = useState<UpiPaymentRecord[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [notificationMsg, setNotificationMsg] = useState<string | null>(null);

  const refreshAdminData = () => {
    api.getTools().then((res) => setTools(res.tools)).catch(() => {});
    api.getAdminOverview().then(setAnalytics).catch(() => {});
    api.getAdminUsers().then((data) => setUsers(Array.isArray(data) ? data : [])).catch(() => setUsers([]));
    api.getUpiPayments().then((data) => setPayments(Array.isArray(data) ? data : [])).catch(() => setPayments([]));
    api.getAdminLogs().then((data) => setLogs(Array.isArray(data) ? data : [])).catch(() => setLogs([]));
    api.getMaintenanceMode().then(setMaintenanceMode).catch(() => {});
  };

  useEffect(() => {
    refreshAdminData();
  }, []);

  const notify = (msg: string) => {
    setNotificationMsg(msg);
    setTimeout(() => setNotificationMsg(null), 2500);
  };

  const toggleToolStatus = async (toolId: string, currentStatus: string) => {
    const newStatus = currentStatus === 'active' ? 'maintenance' : 'active';
    await api.updateAdminTool(toolId, { status: newStatus as Tool['status'] });
    setTools((prev) => prev.map((t) => (t.id === toolId ? { ...t, status: newStatus as Tool['status'] } : t)));
    api.getAdminLogs().then(setLogs).catch(() => {});
    api.getAdminOverview().then(setAnalytics).catch(() => {});
    notify(`Tool status updated to ${newStatus}`);
  };

  const toggleToolTrending = async (toolId: string, currentTrending: boolean) => {
    await api.updateAdminTool(toolId, { trending: !currentTrending });
    setTools((prev) => prev.map((t) => (t.id === toolId ? { ...t, trending: !currentTrending } : t)));
    api.getAdminLogs().then(setLogs).catch(() => {});
    notify('Updated trending spotlight');
  };

  const handleToggleMaintenance = async () => {
    const next = await api.setMaintenanceMode(!maintenanceMode);
    setMaintenanceMode(next);
    api.getAdminLogs().then(setLogs).catch(() => {});
    notify(next ? 'Maintenance mode enabled' : 'Maintenance mode disabled');
  };

  const handleUpdateUser = async (userId: string, updates: Partial<User>) => {
    const updated = await api.updateAdminUser(userId, updates);
    setUsers((prev) => prev.map((u) => (u.id === userId ? updated : u)));
    api.getAdminLogs().then(setLogs).catch(() => {});
    notify(`Updated ${updated.name}`);
  };

  const filteredTools = tools.filter(
    (t) =>
      t.name.toLowerCase().includes(searchTool.toLowerCase()) ||
      t.category.toLowerCase().includes(searchTool.toLowerCase())
  );

  return (
    <div id="admin-panel-view" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
              ToolVault Mission Control
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Global tool availability, user accounts, local metrics, and audit logs.
          </p>
        </div>

        {notificationMsg && (
          <div className="px-3.5 py-1.5 rounded-xl bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 text-xs font-bold animate-in fade-in">
            {notificationMsg}
          </div>
        )}
      </div>

      {/* Admin Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2 overflow-x-auto">
        {[
          { id: 'overview', label: 'Platform Overview', icon: Activity },
          { id: 'tools', label: 'Tool Manager', icon: Wrench },
          { id: 'users', label: 'User Directory', icon: Users },
          { id: 'payments', label: `UPI Payments (${payments.length})`, icon: QrCode },
          { id: 'logs', label: 'Audit Logs', icon: Settings }
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap ${
                active
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* 1. OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
              <span className="text-xs font-semibold text-slate-400">Total Tool Executions</span>
              <p className="text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums">
                {analytics?.totalToolExecutions?.toLocaleString() || '120'}
              </p>
              <span className="text-[11px] text-emerald-500 font-medium">Local session history</span>
            </div>

            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
              <span className="text-xs font-semibold text-slate-400">Active Profiles</span>
              <p className="text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums">
                {analytics?.activeUsers?.toLocaleString() || users.length}
              </p>
              <span className="text-[11px] text-indigo-500 font-medium">
                {analytics?.counts?.activeTools ?? tools.length}/{tools.length} tools active
              </span>
            </div>

            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
              <span className="text-xs font-semibold text-slate-400">Data Processed</span>
              <p className="text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums">
                {analytics?.dataProcessed || '14.0 MB'}
              </p>
              <span className="text-[11px] text-emerald-500 font-medium">100% in client memory</span>
            </div>

            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
              <span className="text-xs font-semibold text-slate-400">Execution Mode</span>
              <p className="text-2xl font-extrabold text-emerald-500 flex items-center gap-1.5">
                <CheckCircle2 className="w-5 h-5" />
                <span>Offline Ready</span>
              </p>
              <span className="text-[11px] text-slate-400 font-medium">Local Engine &middot; Zero APIs</span>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">System Controls</h3>
            <div className="flex items-center justify-between p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
              <div>
                <p className="text-xs font-bold text-slate-900 dark:text-white">Maintenance Mode</p>
                <p className="text-[11px] text-slate-400">Persists maintenance flag locally across sessions and logs changes.</p>
              </div>
              <button
                onClick={handleToggleMaintenance}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                  maintenanceMode ? 'bg-rose-600 text-white' : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                }`}
              >
                {maintenanceMode ? 'Active (Maintenance)' : 'Disabled (Online)'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. TOOLS MANAGER */}
      {activeTab === 'tools' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTool}
                onChange={(e) => setSearchTool(e.target.value)}
                placeholder="Search tools to configure..."
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white"
              />
            </div>
            <span className="text-xs text-slate-400 tabular-nums">
              {filteredTools.length} tools registered
            </span>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden divide-y divide-slate-100 dark:divide-slate-800">
            {filteredTools.map((tool) => (
              <div
                key={tool.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/40"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-slate-900 dark:text-white">{tool.name}</span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-500 capitalize">
                      {tool.category}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        tool.status === 'active'
                          ? 'bg-emerald-500/10 text-emerald-500'
                          : 'bg-amber-500/10 text-amber-500'
                      }`}
                    >
                      {tool.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">{tool.slug}</p>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-center">
                  <button
                    onClick={() => toggleToolTrending(tool.id, !!tool.trending)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1 ${
                      tool.trending
                        ? 'bg-amber-500/10 text-amber-500 border border-amber-500/20'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-400'
                    }`}
                  >
                    <TrendingUp className="w-3.5 h-3.5" />
                    <span>Trending</span>
                  </button>

                  <button
                    onClick={() => toggleToolStatus(tool.id, tool.status)}
                    className={`px-3 py-1 rounded-lg text-xs font-bold ${
                      tool.status === 'active'
                        ? 'bg-rose-50 text-rose-600 dark:bg-rose-950/40 hover:bg-rose-100'
                        : 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 hover:bg-emerald-100'
                    }`}
                  >
                    {tool.status === 'active' ? 'Set Maintenance' : 'Activate'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. USERS */}
      {activeTab === 'users' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
          {users.map((u) => (
            <div key={u.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src={u.avatar || u.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80'}
                  alt={u.name}
                  className="w-9 h-9 rounded-xl object-cover"
                />
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-slate-900 dark:text-white">{u.name}</span>
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 uppercase">
                      {u.role}
                    </span>
                  </div>
                  <span className="text-xs text-slate-400">{u.email}</span>
                </div>
              </div>

              <div className="flex items-center gap-2 self-end sm:self-center">
                <select
                  aria-label={`Role for ${u.name}`}
                  value={u.role}
                  onChange={(e) => handleUpdateUser(u.id, { role: e.target.value as User['role'] })}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
                >
                  <option value="user">user</option>
                  <option value="editor">editor</option>
                  <option value="super_admin">super_admin</option>
                </select>
                <select
                  aria-label={`Plan for ${u.name}`}
                  value={u.plan}
                  onChange={(e) => handleUpdateUser(u.id, { plan: e.target.value as User['plan'] })}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 capitalize"
                >
                  <option value="free">Free</option>
                  <option value="pro">Pro</option>
                  <option value="team">Team</option>
                </select>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 4. UPI PAYMENTS */}
      {activeTab === 'payments' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
          {payments.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-400">
              No UPI payments confirmed yet. Confirmed PhonePe/UPI QR upgrades appear here with their UTR reference IDs.
            </div>
          ) : (
            payments.map((p) => (
              <div key={p.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 tabular-nums">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-slate-900 dark:text-white">{p.planName}</span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 uppercase">
                      {p.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {p.payerEmail} &middot; UTR: <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">{p.utrNumber}</span>
                  </p>
                </div>
                <div className="text-left sm:text-right">
                  <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                    ₹{p.amount.toLocaleString('en-IN')} <span className="text-xs font-normal text-slate-400">({p.billingCycle})</span>
                  </p>
                  <p className="text-[11px] text-slate-400">{new Date(p.createdAt).toLocaleString()}</p>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* 5. AUDIT LOGS */}
      {activeTab === 'logs' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-2">
          {logs.map((log) => (
            <div key={log.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 font-mono text-xs flex items-center justify-between gap-3">
              <span className="text-indigo-500 font-bold shrink-0">[{log.action}]</span>
              <span className="text-slate-700 dark:text-slate-300 truncate flex-1">{log.details}</span>
              <span className="text-[10px] text-slate-400 shrink-0 tabular-nums">
                {new Date(log.timestamp).toLocaleTimeString()}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
