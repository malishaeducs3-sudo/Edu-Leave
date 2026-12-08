export type IpConnectionStatus = 'online' | 'offline';
export type IpDeviceKind = 'router' | 'pc' | 'subnet_node';

export interface OfficeIpNode {
  ip: string;
  officerName: string;
  ttlHint: string;
  kind: IpDeviceKind;
  status: IpConnectionStatus;
  firstActiveTime: string | null;
  stationId: string | null;
}

export const OFFICE_IP_STORAGE_KEY = 'edu_leave_office_ip_nodes_v1';

export function formatCurrentDhakaTime(): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Dhaka',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(new Date());
  } catch {
    return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
}

export const INITIAL_OFFICE_IP_NODES: OfficeIpNode[] = [
  {
    ip: '192.168.2.25',
    officerName: 'Tuhin',
    ttlHint: 'My PC · TTL 128',
    kind: 'pc',
    status: 'online',
    firstActiveTime: '08:12 AM',
    stationId: 'st-tuhin',
  },
  {
    ip: '192.168.2.7',
    officerName: 'Soumik',
    ttlHint: 'Likely PC · TTL 128',
    kind: 'pc',
    status: 'online',
    firstActiveTime: '08:14 AM',
    stationId: 'st-soumik',
  },
  {
    ip: '192.168.2.16',
    officerName: 'Ovi',
    ttlHint: 'Likely PC · TTL 128',
    kind: 'pc',
    status: 'online',
    firstActiveTime: '08:18 AM',
    stationId: 'st-ovi',
  },
  {
    ip: '192.168.2.38',
    officerName: 'Ramim',
    ttlHint: 'Likely PC · TTL 128',
    kind: 'pc',
    status: 'offline',
    firstActiveTime: null,
    stationId: 'st-ramim',
  },
  {
    ip: '192.168.2.1',
    officerName: 'Gateway / Router',
    ttlHint: 'Core Gateway',
    kind: 'router',
    status: 'online',
    firstActiveTime: '08:00 AM',
    stationId: null,
  },
  {
    ip: '192.168.2.5',
    officerName: '',
    ttlHint: 'Subnet Host',
    kind: 'subnet_node',
    status: 'offline',
    firstActiveTime: null,
    stationId: null,
  },
  {
    ip: '192.168.2.6',
    officerName: '',
    ttlHint: 'Subnet Host',
    kind: 'subnet_node',
    status: 'offline',
    firstActiveTime: null,
    stationId: null,
  },
  {
    ip: '192.168.2.8',
    officerName: '',
    ttlHint: 'Subnet Host',
    kind: 'subnet_node',
    status: 'offline',
    firstActiveTime: null,
    stationId: null,
  },
  {
    ip: '192.168.2.14',
    officerName: '',
    ttlHint: 'Subnet Host',
    kind: 'subnet_node',
    status: 'offline',
    firstActiveTime: null,
    stationId: null,
  },
  {
    ip: '192.168.2.17',
    officerName: '',
    ttlHint: 'Subnet Host',
    kind: 'subnet_node',
    status: 'offline',
    firstActiveTime: null,
    stationId: null,
  },
  {
    ip: '192.168.2.18',
    officerName: '',
    ttlHint: 'Subnet Host',
    kind: 'subnet_node',
    status: 'offline',
    firstActiveTime: null,
    stationId: null,
  },
  {
    ip: '192.168.2.21',
    officerName: '',
    ttlHint: 'Subnet Host',
    kind: 'subnet_node',
    status: 'offline',
    firstActiveTime: null,
    stationId: null,
  },
  {
    ip: '192.168.2.23',
    officerName: '',
    ttlHint: 'Subnet Host',
    kind: 'subnet_node',
    status: 'offline',
    firstActiveTime: null,
    stationId: null,
  },
  {
    ip: '192.168.2.24',
    officerName: '',
    ttlHint: 'Subnet Host',
    kind: 'subnet_node',
    status: 'offline',
    firstActiveTime: null,
    stationId: null,
  },
  {
    ip: '192.168.2.28',
    officerName: '',
    ttlHint: 'Subnet Host',
    kind: 'subnet_node',
    status: 'offline',
    firstActiveTime: null,
    stationId: null,
  },
  {
    ip: '192.168.2.30',
    officerName: '',
    ttlHint: 'Subnet Host',
    kind: 'subnet_node',
    status: 'offline',
    firstActiveTime: null,
    stationId: null,
  },
  {
    ip: '192.168.2.31',
    officerName: '',
    ttlHint: 'Subnet Host',
    kind: 'subnet_node',
    status: 'offline',
    firstActiveTime: null,
    stationId: null,
  },
  {
    ip: '192.168.2.32',
    officerName: '',
    ttlHint: 'Subnet Host',
    kind: 'subnet_node',
    status: 'offline',
    firstActiveTime: null,
    stationId: null,
  },
  {
    ip: '192.168.2.33',
    officerName: '',
    ttlHint: 'Subnet Host',
    kind: 'subnet_node',
    status: 'offline',
    firstActiveTime: null,
    stationId: null,
  },
  {
    ip: '192.168.2.36',
    officerName: '',
    ttlHint: 'Subnet Host',
    kind: 'subnet_node',
    status: 'offline',
    firstActiveTime: null,
    stationId: null,
  },
  {
    ip: '192.168.2.41',
    officerName: '',
    ttlHint: 'Subnet Host',
    kind: 'subnet_node',
    status: 'offline',
    firstActiveTime: null,
    stationId: null,
  },
  {
    ip: '192.168.2.53',
    officerName: '',
    ttlHint: 'Subnet Host',
    kind: 'subnet_node',
    status: 'offline',
    firstActiveTime: null,
    stationId: null,
  },
  {
    ip: '192.168.2.65',
    officerName: '',
    ttlHint: 'Subnet Host',
    kind: 'subnet_node',
    status: 'offline',
    firstActiveTime: null,
    stationId: null,
  },
  {
    ip: '192.168.2.69',
    officerName: '',
    ttlHint: 'Subnet Host',
    kind: 'subnet_node',
    status: 'offline',
    firstActiveTime: null,
    stationId: null,
  },
];

export function loadOfficeIpNodes(): OfficeIpNode[] {
  try {
    const raw = localStorage.getItem(OFFICE_IP_STORAGE_KEY);
    if (!raw) return INITIAL_OFFICE_IP_NODES;
    const parsed = JSON.parse(raw) as OfficeIpNode[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return INITIAL_OFFICE_IP_NODES;
    }
    const savedByIp = new Map(parsed.map((n) => [n.ip, n]));
    return INITIAL_OFFICE_IP_NODES.map((seed) => {
      const saved = savedByIp.get(seed.ip);
      if (!saved) return seed;
      const savedName = typeof saved.officerName === 'string' ? saved.officerName.trim() : '';
      const isLegacyOfficerPlaceholder =
        savedName === 'Officer 2' || savedName === 'Officer 3' || savedName === 'Officer 4';
      return {
        ...seed,
        officerName:
          savedName && !isLegacyOfficerPlaceholder ? saved.officerName : seed.officerName,
        status: saved.status === 'online' || saved.status === 'offline' ? saved.status : seed.status,
        firstActiveTime:
          saved.firstActiveTime === null || typeof saved.firstActiveTime === 'string'
            ? saved.firstActiveTime
            : seed.firstActiveTime,
        stationId:
          saved.stationId === null || typeof saved.stationId === 'string'
            ? saved.stationId
            : seed.stationId,
      };
    });
  } catch {
    return INITIAL_OFFICE_IP_NODES;
  }
}

export function saveOfficeIpNodes(nodes: OfficeIpNode[]): void {
  try {
    localStorage.setItem(OFFICE_IP_STORAGE_KEY, JSON.stringify(nodes));
  } catch {
    // Ignore storage errors
  }
}
