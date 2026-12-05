import React, { useMemo, useState } from 'react';
import {
  Check,
  Clock,
  Crosshair,
  Edit3,
  Monitor,
  Power,
  RotateCcw,
  Router,
  Search,
  SlidersHorizontal,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { DESK_STATIONS } from '../data/office3dLayout';
import {
  formatCurrentDhakaTime,
  INITIAL_OFFICE_IP_NODES,
  OfficeIpNode,
} from '../data/officeIpNodes';

type IpFilterMode = 'all' | 'online' | 'offline';

interface OfficeIpMonitorPanelProps {
  nodes: OfficeIpNode[];
  onChangeNodes: React.Dispatch<React.SetStateAction<OfficeIpNode[]>>;
  onFocusStation?: (stationId: string) => void;
  compactTitle?: string;
}

const ASSIGNABLE_DESKS = DESK_STATIONS.filter((s) => !s.patrolRoaming).map((s) => ({
  id: s.id,
  label: `${s.roomLabel} · ${s.displayLabel}`,
}));

export const OfficeIpMonitorPanel: React.FC<OfficeIpMonitorPanelProps> = ({
  nodes,
  onChangeNodes,
  onFocusStation,
  compactTitle = 'HR Live IP Monitor',
}) => {
  const [filter, setFilter] = useState<IpFilterMode>('all');
  const [search, setSearch] = useState('');
  const [demoOpen, setDemoOpen] = useState(true);
  const [demoIp, setDemoIp] = useState<string>('192.168.2.25');
  const [editingIp, setEditingIp] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editStationId, setEditStationId] = useState<string>('');

  const stationLabelMap = useMemo(() => {
    const map = new Map<string, string>();
    DESK_STATIONS.forEach((s) => map.set(s.id, `${s.roomLabel} · ${s.displayLabel}`));
    return map;
  }, []);

  const stats = useMemo(() => {
    const onlineAll = nodes.filter((n) => n.status === 'online').length;
    const offlineAll = nodes.length - onlineAll;
    const onlineOfficers = nodes.filter(
      (n) => n.kind !== 'router' && n.status === 'online'
    ).length;
    return {
      total: nodes.length,
      onlineAll,
      offlineAll,
      onlineOfficers,
    };
  }, [nodes]);

  const filteredNodes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return nodes.filter((node) => {
      if (filter === 'online' && node.status !== 'online') return false;
      if (filter === 'offline' && node.status !== 'offline') return false;
      if (q) {
        const deskName = node.stationId ? (stationLabelMap.get(node.stationId) || '') : '';
        return (
          node.ip.toLowerCase().includes(q) ||
          node.officerName.toLowerCase().includes(q) ||
          node.ttlHint.toLowerCase().includes(q) ||
          deskName.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [nodes, filter, search, stationLabelMap]);

  const selectedDemoNode = useMemo(
    () => nodes.find((n) => n.ip === demoIp) || nodes[0],
    [nodes, demoIp]
  );

  const toggleStatus = (ip: string) => {
    const nowTime = formatCurrentDhakaTime();
    onChangeNodes((prev) =>
      prev.map((node) => {
        if (node.ip !== ip) return node;
        const nextStatus = node.status === 'online' ? 'offline' : 'online';
        return {
          ...node,
          status: nextStatus,
          firstActiveTime:
            nextStatus === 'online'
              ? node.firstActiveTime || nowTime
              : node.firstActiveTime,
        };
      })
    );
  };

  const updateNodeDetails = (
    ip: string,
    nextName: string,
    nextStationId: string | null
  ) => {
    onChangeNodes((prev) =>
      prev.map((node) => {
        if (node.ip === ip) {
          return {
            ...node,
            officerName: nextName.trim(),
            stationId: nextStationId || null,
            kind: nextStationId && node.kind === 'subnet_node' ? 'pc' : node.kind,
          };
        }
        // Keep 1-to-1 desk ownership clean if assigning a desk already held by another IP
        if (nextStationId && node.stationId === nextStationId) {
          return { ...node, stationId: null };
        }
        return node;
      })
    );
  };

  const startInlineEdit = (node: OfficeIpNode) => {
    setEditingIp(node.ip);
    setEditName(node.officerName);
    setEditStationId(node.stationId || '');
  };

  const saveInlineEdit = (ip: string) => {
    updateNodeDetails(ip, editName, editStationId || null);
    setEditingIp(null);
  };

  const applyDemoQuickToggleAll = (mode: 'named_online' | 'all_offline' | 'reset') => {
    if (mode === 'reset') {
      onChangeNodes(INITIAL_OFFICE_IP_NODES);
      return;
    }
    const nowTime = formatCurrentDhakaTime();
    onChangeNodes((prev) =>
      prev.map((node) => {
        if (mode === 'all_offline') {
          return {
            ...node,
            status: node.kind === 'router' ? 'online' : 'offline',
          };
        }
        // named_online: turn ON all mapped PCs / named officers
        const shouldBeOn = node.kind !== 'subnet_node' || Boolean(node.stationId || node.officerName);
        if (!shouldBeOn) return node;
        return {
          ...node,
          status: 'online',
          firstActiveTime: node.firstActiveTime || nowTime,
        };
      })
    );
  };

  return (
    <aside
      aria-label="HR Live Network Presence Panel"
      className="w-full xl:w-[390px] shrink-0 border-t xl:border-t-0 xl:border-l border-[#E2E8F0] bg-[#F8FAFC] flex flex-col"
    >
      {/* Top HR Summary Header */}
      <div className="px-4 py-3 bg-white border-b border-[#E2E8F0]">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#061A3A] flex items-center gap-1.5">
              <Wifi className="w-3.5 h-3.5 text-[#0E7C5B]" />
              {compactTitle}
            </div>
            <div className="text-[11px] text-[#64748B] mt-0.5 tabular-nums">
              192.168.2.x Subnet · {stats.total} Scanned Nodes
            </div>
          </div>

          <div className="flex items-center gap-1.5 tabular-nums">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] text-[11px] font-bold">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              {stats.onlineOfficers} PCs ON
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#F1F5F9] border border-[#CBD5E1] text-[#334155] text-[11px] font-semibold">
              {stats.onlineAll}/{stats.total}
            </span>
          </div>
        </div>

        {/* All / Online / Offline Filter Tabs + Quick Search */}
        <div className="mt-2.5 flex items-center gap-2">
          <div className="flex items-center bg-[#F1F5F9] p-0.5 rounded-lg border border-[#E2E8F0] shrink-0">
            {(
              [
                { id: 'all', label: `All (${stats.total})` },
                { id: 'online', label: `Online (${stats.onlineAll})` },
                { id: 'offline', label: `Offline (${stats.offlineAll})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  filter === tab.id
                    ? 'bg-[#061A3A] text-white shadow-xs'
                    : 'text-[#475569] hover:text-[#061A3A]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative flex-1 min-w-0">
            <Search className="w-3.5 h-3.5 text-[#94A3B8] absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="IP or name..."
              className="w-full pl-7 pr-2 py-1 text-[11.5px] bg-white border border-[#CBD5E1] rounded-md text-[#0F1E36] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#061A3A]"
            />
          </div>
        </div>
      </div>

      {/* Collapsible Demo Controls Bar */}
      <div className="px-4 py-2.5 bg-[#FFFDF7] border-b border-[#E5DEC9]">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => setDemoOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-[#9A6B16] cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Demo Controls ({demoOpen ? 'Open' : 'Hidden'})
          </button>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => applyDemoQuickToggleAll('named_online')}
              className="px-1.5 py-0.5 rounded bg-[#ECFDF5] hover:bg-[#D1FAE5] text-[#065F46] border border-[#A7F3D0] text-[10px] font-semibold cursor-pointer"
              title="Turn ON all assigned officer PCs"
            >
              PCs ON
            </button>
            <button
              type="button"
              onClick={() => applyDemoQuickToggleAll('all_offline')}
              className="px-1.5 py-0.5 rounded bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[#991B1B] border border-[#FECACA] text-[10px] font-semibold cursor-pointer"
              title="Set all officer PCs offline"
            >
              All OFF
            </button>
            <button
              type="button"
              onClick={() => applyDemoQuickToggleAll('reset')}
              className="p-1 rounded bg-white hover:bg-[#F1F5F9] text-[#475569] border border-[#CBD5E1] cursor-pointer"
              title="Reset demo state"
            >
              <RotateCcw className="w-3 h-3" />
            </button>
          </div>
        </div>

        {demoOpen && selectedDemoNode && (
          <div className="mt-2 space-y-1.5">
            <div className="flex items-center gap-1.5">
              <select
                value={selectedDemoNode.ip}
                onChange={(e) => setDemoIp(e.target.value)}
                aria-label="Select IP to demo"
                className="flex-1 min-w-0 px-2 py-1 text-[11.5px] font-mono font-semibold bg-white border border-[#CBD5E1] rounded-md text-[#061A3A] focus:outline-none focus:border-[#061A3A]"
              >
                {nodes.map((n) => (
                  <option key={n.ip} value={n.ip}>
                    {n.ip} — {n.officerName || 'Unassigned'} ({n.status.toUpperCase()})
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => toggleStatus(selectedDemoNode.ip)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer transition-colors shrink-0 ${
                  selectedDemoNode.status === 'online'
                    ? 'bg-[#0E7C5B] hover:bg-[#0B664B] text-white'
                    : 'bg-[#DC2626] hover:bg-[#B91C1C] text-white'
                }`}
              >
                <Power className="w-3 h-3" />
                {selectedDemoNode.status === 'online' ? 'Set Offline' : 'Set Online'}
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={selectedDemoNode.officerName}
                onChange={(e) =>
                  updateNodeDetails(
                    selectedDemoNode.ip,
                    e.target.value,
                    selectedDemoNode.stationId
                  )
                }
                placeholder="Type officer name..."
                className="w-[125px] px-2 py-1 text-[11.5px] bg-white border border-[#CBD5E1] rounded-md text-[#0F1E36] focus:outline-none focus:border-[#061A3A]"
              />
              <select
                value={selectedDemoNode.stationId || ''}
                onChange={(e) => {
                  const nextDesk = e.target.value || null;
                  updateNodeDetails(
                    selectedDemoNode.ip,
                    selectedDemoNode.officerName,
                    nextDesk
                  );
                  if (nextDesk && onFocusStation) {
                    onFocusStation(nextDesk);
                  }
                }}
                aria-label="Assign 3D Desk"
                className="flex-1 min-w-0 px-2 py-1 text-[11px] bg-white border border-[#CBD5E1] rounded-md text-[#334155] focus:outline-none focus:border-[#061A3A]"
              >
                <option value="">No 3D Desk Linked</option>
                {ASSIGNABLE_DESKS.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}
      </div>

      {/* Scrollable Scanned IPs & Officer Mapping List */}
      <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5 max-h-[380px] xl:max-h-[430px]">
        {filteredNodes.length === 0 ? (
          <div className="py-8 text-center text-[12px] text-[#64748B]">
            No scanned IP addresses match the current filter.
          </div>
        ) : (
          filteredNodes.map((node) => {
            const isOnline = node.status === 'online';
            const isRouter = node.kind === 'router';
            const isEditing = editingIp === node.ip;
            const linkedDeskLabel = node.stationId
              ? stationLabelMap.get(node.stationId) || node.stationId
              : null;

            return (
              <div
                key={node.ip}
                className={`rounded-lg border px-2.5 py-2 transition-colors ${
                  isOnline
                    ? 'bg-white border-[#BBF7D0] shadow-[0_2px_6px_-2px_rgba(16,185,129,0.12)]'
                    : 'bg-[#FFFFFF]/75 border-[#E2E8F0]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${
                          isOnline ? 'bg-emerald-500' : 'bg-slate-300'
                        }`}
                      />
                      <span className="font-mono text-[11.5px] font-bold text-[#061A3A]">
                        {node.ip}
                      </span>
                      <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded bg-[#F1F5F9] text-[#475569]">
                        {node.ttlHint}
                      </span>
                    </div>

                    {isEditing ? (
                      <div className="mt-1.5 space-y-1.5">
                        <input
                          type="text"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          placeholder="Officer / Device Name"
                          autoFocus
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') saveInlineEdit(node.ip);
                            if (e.key === 'Escape') setEditingIp(null);
                          }}
                          className="w-full px-2 py-1 text-[11.5px] bg-white border border-[#061A3A] rounded text-[#0F1E36] focus:outline-none"
                        />
                        <div className="flex items-center gap-1">
                          <select
                            value={editStationId}
                            onChange={(e) => setEditStationId(e.target.value)}
                            className="flex-1 min-w-0 px-1.5 py-1 text-[11px] bg-white border border-[#CBD5E1] rounded text-[#334155]"
                          >
                            <option value="">No 3D Desk Linked</option>
                            {ASSIGNABLE_DESKS.map((d) => (
                              <option key={d.id} value={d.id}>
                                {d.label}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => saveInlineEdit(node.ip)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#061A3A] text-white text-[11px] font-semibold cursor-pointer"
                          >
                            <Check className="w-3 h-3" />
                            Save
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="mt-1 flex items-center gap-1.5 text-[12px] font-semibold text-[#0F1E36]">
                          {isRouter ? (
                            <Router className="w-3.5 h-3.5 text-[#C49635] shrink-0" />
                          ) : (
                            <Monitor className="w-3.5 h-3.5 text-[#64748B] shrink-0" />
                          )}
                          <span className={node.officerName ? 'text-[#061A3A]' : 'text-[#94A3B8] italic'}>
                            {node.officerName || 'Unassigned · Edit name'}
                          </span>
                        </div>

                        <div className="mt-1 flex items-center gap-2 flex-wrap text-[10.5px] text-[#64748B] tabular-nums">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3 h-3 text-[#94A3B8]" />
                            {node.firstActiveTime
                              ? `First active: ${node.firstActiveTime}`
                              : 'Not active yet'}
                          </span>
                          {linkedDeskLabel && (
                            <span className="px-1.5 py-0.2 rounded bg-[#EFF6FF] text-[#1D4ED8] font-medium truncate max-w-[160px]">
                              {linkedDeskLabel}
                            </span>
                          )}
                        </div>
                      </>
                    )}
                  </div>

                  {/* Action Controls: Toggle Online/Offline, Edit, Focus 3D */}
                  {!isEditing && (
                    <div className="flex items-center gap-1 shrink-0">
                      {node.stationId && onFocusStation && (
                        <button
                          type="button"
                          onClick={() => onFocusStation(node.stationId!)}
                          title="Focus desk in 3D office"
                          className="p-1 rounded border border-[#E2E8F0] bg-white hover:border-[#061A3A] text-[#475569] hover:text-[#061A3A] cursor-pointer"
                        >
                          <Crosshair className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => startInlineEdit(node)}
                        title="Edit officer name & 3D desk"
                        className="p-1 rounded border border-[#E2E8F0] bg-white hover:border-[#061A3A] text-[#475569] hover:text-[#061A3A] cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleStatus(node.ip)}
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10.5px] font-bold border transition-colors cursor-pointer ${
                          isOnline
                            ? 'bg-[#ECFDF5] border-[#6EE7B7] text-[#065F46] hover:bg-[#D1FAE5]'
                            : 'bg-[#F8FAFC] border-[#CBD5E1] text-[#64748B] hover:border-[#94A3B8]'
                        }`}
                      >
                        {isOnline ? (
                          <>
                            <Wifi className="w-3 h-3" />
                            Online
                          </>
                        ) : (
                          <>
                            <WifiOff className="w-3 h-3" />
                            Offline
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
};
