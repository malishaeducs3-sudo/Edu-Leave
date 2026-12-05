import { AttendanceRecord, Employee, LeaveRequest } from '../types/leave';
import { TODAY_ISO } from './seedData';

export type OfficeCameraPresetId =
  | 'overview'
  | 'it-room-1'
  | 'it-room-2'
  | 'it-room-3'
  | 'marketing-room'
  | 'video-kitchen';

export interface OfficeRoomSpec {
  id: string;
  label: string;
  /** Center X, Z in meters (-Z is Top/North, +Z is Bottom/South, -X is Left, +X is Right) */
  x: number;
  z: number;
  width: number;
  depth: number;
  furnished: boolean;
  accentColor: string;
}

export interface DeskStationSpec {
  id: string;
  roomId: 'it-room-1' | 'it-room-2' | 'it-room-3' | 'marketing-room' | 'video-editor-room';
  roomLabel: string;
  displayLabel: string;
  employeeId?: string;
  roleOverride?: string;
  isTeamLead?: boolean;
  isOpenDesk?: boolean;
  floorLevel?: 'upper' | 'lower';
  patrolRoaming?: boolean;
  /** Position of workstation desk group center (seat is placed in front of desk using facingYaw) */
  deskX: number;
  deskZ: number;
  /** Direction the seated employee faces in radians (0 = -Z/North, PI = +Z/South, PI/2 = -X/West, -PI/2 = +X/East) */
  facingYaw: number;
  /** Desk width along its local X axis */
  deskWidth: number;
  /** Desk depth along its local Z axis */
  deskDepth: number;
  /** Whether to draw dual monitor setup */
  dualMonitor?: boolean;
  /** Render female officer silhouette */
  isFemale?: boolean;
  /** Visual shirt/attire accent hex */
  shirtColor: number;
  /** Hair tone */
  hairColor: number;
  /** Shared cluster group key when multiple seats share one continuous long table */
  sharedSurfaceId?: string;
}

export interface LongTableSurfaceSpec {
  id: string;
  x: number;
  z: number;
  width: number;
  depth: number;
  isExecutive?: boolean;
  floorLevel?: 'upper' | 'lower';
}

export interface CameraPresetSpec {
  id: OfficeCameraPresetId;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
}

export const OFFICE_CAMERA_PRESETS: CameraPresetSpec[] = [
  {
    id: 'overview',
    label: 'Full Office',
    position: [0.0, 18.5, 16.2],
    target: [0.0, 0.35, 0.15],
  },
  {
    id: 'it-room-1',
    label: 'IT Room 1 (8)',
    position: [-9.0, 6.2, 0.4],
    target: [-9.1, 1.35, -6.2],
  },
  {
    id: 'it-room-2',
    label: 'IT Room 2 (5)',
    position: [-0.3, 6.4, -1.5],
    target: [-0.3, 1.35, -7.75],
  },
  {
    id: 'it-room-3',
    label: 'IT Room 3 (3)',
    position: [8.6, 6.4, -0.4],
    target: [8.6, 1.35, -6.8],
  },
  {
    id: 'marketing-room',
    label: 'Marketing & Meeting',
    position: [-4.4, 7.0, 6.4],
    target: [-10.2, 0.5, 2.2],
  },
  {
    id: 'video-kitchen',
    label: 'Video, Ovijit & Kitchen',
    position: [2.4, 7.6, 14.5],
    target: [7.2, 0.45, 6.5],
  },
];

/** Complete perimeter layout matching the user's hand-drawn floor plan (North = -Z, South = +Z) */
export const OFFICE_ROOMS: OfficeRoomSpec[] = [
  {
    id: 'belkuni-1',
    label: 'Belkuni',
    x: -9.1,
    z: -9.8,
    width: 5.8,
    depth: 1.6,
    furnished: true,
    accentColor: '#0284C7',
  },
  {
    id: 'it-room-1',
    label: 'IT Room 1',
    x: -9.1,
    z: -5.9,
    width: 5.8,
    depth: 6.2,
    furnished: true,
    accentColor: '#B45309',
  },
  {
    id: 'washroom-1',
    label: 'Washroom',
    x: -10.3,
    z: -3.5,
    width: 3.4,
    depth: 1.4,
    furnished: true,
    accentColor: '#0EA5E9',
  },
  {
    id: 'it-room-2',
    label: 'IT Room 2',
    x: -0.3,
    z: -7.75,
    width: 11.8,
    depth: 2.5,
    furnished: true,
    accentColor: '#1D4ED8',
  },
  {
    id: 'belkuni-2',
    label: 'Belkuni',
    x: 8.6,
    z: -10.1,
    width: 6.0,
    depth: 1.6,
    furnished: true,
    accentColor: '#0284C7',
  },
  {
    id: 'it-room-3',
    label: 'IT Room 3',
    x: 8.6,
    z: -6.8,
    width: 6.0,
    depth: 5.0,
    furnished: true,
    accentColor: '#0E7C5B',
  },
  {
    id: 'md-sir-room',
    label: 'MD Sir Room',
    x: 8.6,
    z: -2.05,
    width: 6.0,
    depth: 4.5,
    furnished: true,
    accentColor: '#059669',
  },
  {
    id: 'prayer-area',
    label: 'Prayer Area',
    x: -0.3,
    z: -3.2,
    width: 4.2,
    depth: 2.3,
    furnished: true,
    accentColor: '#1E40AF',
  },
  {
    id: 'marketing-room',
    label: 'Marketing Room',
    x: -10.6,
    z: 0.4,
    width: 2.8,
    depth: 6.4,
    furnished: true,
    accentColor: '#EA580C',
  },
  {
    id: 'meeting-room',
    label: 'Meeting Room',
    x: -9.8,
    z: 5.25,
    width: 4.4,
    depth: 3.3,
    furnished: true,
    accentColor: '#E11D48',
  },
  {
    id: 'washroom-2',
    label: 'Washroom',
    x: -9.8,
    z: 8.05,
    width: 4.4,
    depth: 2.3,
    furnished: true,
    accentColor: '#0EA5E9',
  },
  {
    id: 'stoor-room',
    label: 'Store Room',
    x: -4.4,
    z: 7.4,
    width: 6.4,
    depth: 3.6,
    furnished: true,
    accentColor: '#64748B',
  },
  {
    id: 'ovijit-room',
    label: 'Ovijit Room',
    x: 1.8,
    z: 7.4,
    width: 6.0,
    depth: 3.6,
    furnished: true,
    accentColor: '#16A34A',
  },
  {
    id: 'kitchen',
    label: 'Kitchen',
    x: 8.4,
    z: 8.2,
    width: 7.2,
    depth: 5.2,
    furnished: true,
    accentColor: '#0D9488',
  },
  {
    id: 'video-editor-room',
    label: 'Video Editor Room',
    x: 10.8,
    z: 2.9,
    width: 2.4,
    depth: 5.4,
    furnished: true,
    accentColor: '#7C3AED',
  },
  {
    id: 'reception',
    label: 'Reception',
    x: -2.2,
    z: 2.75,
    width: 2.6,
    depth: 2.4,
    furnished: true,
    accentColor: '#C49635',
  },
];

/** Continuous shared tables matching each room in the new floor plan */
export const LONG_TABLE_SURFACES: LongTableSurfaceSpec[] = [
  // IT Room 1 (Top-Left, Upper Terrace)
  { id: 'r1-left-bank', x: -11.42, z: -6.7, width: 0.85, depth: 3.7 },
  { id: 'r1-top-right-bank', x: -8.2, z: -8.42, width: 3.8, depth: 0.85 },
  { id: 'r1-right-bank', x: -6.72, z: -6.45, width: 0.82, depth: 2.1 },
  { id: 'r1-rakib-desk', x: -7.15, z: -4.15, width: 1.02, depth: 1.32, isExecutive: true },

  // IT Room 2 (Top-Center Horizontal, Upper Terrace)
  { id: 'r2-left-bank', x: -5.68, z: -7.75, width: 0.82, depth: 1.4 },
  { id: 'r2-west-north-bank', x: -2.95, z: -8.45, width: 3.2, depth: 0.82 },
  { id: 'r2-east-north-bank', x: 2.65, z: -8.45, width: 3.2, depth: 0.82 },

  // IT Room 3 (Top-Right, Upper Terrace)
  { id: 'r3-top-left-choity', x: 11.02, z: -8.0, width: 0.82, depth: 1.35 },
  { id: 'r3-west-bank', x: 6.18, z: -7.65, width: 0.82, depth: 1.2 },
  { id: 'r3-east-bank', x: 11.02, z: -5.65, width: 0.82, depth: 1.2 },

  // Marketing Room (Left-Middle Vertical, Lower Level: 3 West + 3 East PCs)
  { id: 'r-mkt-west-bank', x: -11.45, z: -0.35, width: 0.78, depth: 3.9, floorLevel: 'lower' },
  { id: 'r-mkt-east-bank', x: -9.75, z: -0.35, width: 0.78, depth: 3.9, floorLevel: 'lower' },

  // Video Editor Room (East Side Vertical, Lower Level: Tasrif & Ovijit)
  { id: 'r-vid-east-bank', x: 11.42, z: 2.7, width: 0.78, depth: 3.5, floorLevel: 'lower' },
];

/** Individual seated stations inside IT Rooms 1/2/3, Marketing Room & Video Editor Room.
 *  Local station frame: monitor/desk is toward -Z, seated chair & person are at +Z facing -Z.
 *  - +Math.PI/2 => chair on RIGHT (+X), person faces LEFT (-X)
 *  - -Math.PI/2 => chair on LEFT (-X), person faces RIGHT (+X)
 *  - 0          => chair BELOW (+Z), person faces UP (-Z)
 *  - Math.PI    => chair ABOVE (-Z), person faces DOWN (+Z)
 */
export const DESK_STATIONS: DeskStationSpec[] = [
  // --- IT ROOM 1 (8 Named + 1 Spare Desk in Top-Left Room) ---
  // Left wall vertical bench (Esrafil, Rahat, Mannan) facing LEFT (-X)
  {
    id: 'st-esrafil',
    roomId: 'it-room-1',
    roomLabel: 'IT Room 1',
    displayLabel: 'Esrafil',
    employeeId: 'EMP-014',
    deskX: -11.42,
    deskZ: -8.0,
    facingYaw: Math.PI / 2,
    deskWidth: 0.85,
    deskDepth: 0.95,
    shirtColor: 0x1e40af,
    hairColor: 0x18181b,
    sharedSurfaceId: 'r1-left-bank',
  },
  {
    id: 'st-rahat',
    roomId: 'it-room-1',
    roomLabel: 'IT Room 1',
    displayLabel: 'Rahat',
    employeeId: 'EMP-013',
    deskX: -11.42,
    deskZ: -6.7,
    facingYaw: Math.PI / 2,
    deskWidth: 0.85,
    deskDepth: 0.95,
    shirtColor: 0x0f766e,
    hairColor: 0x1f2937,
    sharedSurfaceId: 'r1-left-bank',
  },
  {
    id: 'st-mannan',
    roomId: 'it-room-1',
    roomLabel: 'IT Room 1',
    displayLabel: 'Mannan',
    employeeId: 'EMP-015',
    deskX: -11.42,
    deskZ: -5.4,
    facingYaw: Math.PI / 2,
    deskWidth: 0.85,
    deskDepth: 0.95,
    shirtColor: 0x334155,
    hairColor: 0x27272a,
    sharedSurfaceId: 'r1-left-bank',
  },

  // North horizontal bench (Spare Desk, Tuhin, Soumik) facing NORTH (-Z)
  {
    id: 'st-r1-open',
    roomId: 'it-room-1',
    roomLabel: 'IT Room 1',
    displayLabel: 'Spare Desk',
    isOpenDesk: true,
    deskX: -9.45,
    deskZ: -8.42,
    facingYaw: 0,
    deskWidth: 1.15,
    deskDepth: 0.85,
    shirtColor: 0x64748b,
    hairColor: 0x18181b,
    sharedSurfaceId: 'r1-top-right-bank',
  },
  {
    id: 'st-tuhin',
    roomId: 'it-room-1',
    roomLabel: 'IT Room 1',
    displayLabel: 'Tuhin',
    employeeId: 'EMP-012',
    deskX: -8.2,
    deskZ: -8.42,
    facingYaw: 0,
    deskWidth: 1.15,
    deskDepth: 0.85,
    dualMonitor: true,
    shirtColor: 0x1d4ed8,
    hairColor: 0x111827,
    sharedSurfaceId: 'r1-top-right-bank',
  },
  {
    id: 'st-soumik',
    roomId: 'it-room-1',
    roomLabel: 'IT Room 1',
    displayLabel: 'Soumik',
    employeeId: 'EMP-009',
    deskX: -6.95,
    deskZ: -8.42,
    facingYaw: 0,
    deskWidth: 1.15,
    deskDepth: 0.85,
    shirtColor: 0x047857,
    hairColor: 0x18181b,
    sharedSurfaceId: 'r1-top-right-bank',
  },

  // East vertical bench (Ramim, Ovi) facing EAST (+X)
  {
    id: 'st-ramim',
    roomId: 'it-room-1',
    roomLabel: 'IT Room 1',
    displayLabel: 'Ramim',
    employeeId: 'EMP-010',
    deskX: -6.72,
    deskZ: -7.0,
    facingYaw: -Math.PI / 2,
    deskWidth: 0.82,
    deskDepth: 0.88,
    shirtColor: 0x4338ca,
    hairColor: 0x18181b,
    sharedSurfaceId: 'r1-right-bank',
  },
  {
    id: 'st-ovi',
    roomId: 'it-room-1',
    roomLabel: 'IT Room 1',
    displayLabel: 'Ovi',
    employeeId: 'EMP-002',
    deskX: -6.72,
    deskZ: -5.9,
    facingYaw: -Math.PI / 2,
    deskWidth: 0.82,
    deskDepth: 0.88,
    shirtColor: 0x0369a1,
    hairColor: 0x1f2937,
    sharedSurfaceId: 'r1-right-bank',
  },

  // Rakib Sir Executive Desk (SE corner of IT Room 1 facing -X into the room)
  {
    id: 'st-rakib-sir',
    roomId: 'it-room-1',
    roomLabel: 'IT Room 1',
    displayLabel: 'Rakib Sir',
    roleOverride: 'IT Team Lead',
    isTeamLead: true,
    deskX: -7.15,
    deskZ: -4.15,
    facingYaw: Math.PI / 2,
    deskWidth: 1.02,
    deskDepth: 1.25,
    dualMonitor: true,
    shirtColor: 0x0f172a,
    hairColor: 0x18181b,
    sharedSurfaceId: 'r1-rakib-desk',
  },

  // --- IT ROOM 2 (5 Named Seats along Top-Center Horizontal Room) ---
  {
    id: 'st-arafat',
    roomId: 'it-room-2',
    roomLabel: 'IT Room 2',
    displayLabel: 'Arafat',
    employeeId: 'EMP-004',
    deskX: -5.68,
    deskZ: -7.75,
    facingYaw: Math.PI / 2,
    deskWidth: 0.82,
    deskDepth: 1.1,
    shirtColor: 0x047857,
    hairColor: 0x111827,
    sharedSurfaceId: 'r2-left-bank',
  },
  {
    id: 'st-aziz',
    roomId: 'it-room-2',
    roomLabel: 'IT Room 2',
    displayLabel: 'Aziz',
    employeeId: 'EMP-003',
    deskX: -3.75,
    deskZ: -8.45,
    facingYaw: 0,
    deskWidth: 1.25,
    deskDepth: 0.82,
    shirtColor: 0x0e7490,
    hairColor: 0x1f2937,
    sharedSurfaceId: 'r2-west-north-bank',
  },
  {
    id: 'st-sajid',
    roomId: 'it-room-2',
    roomLabel: 'IT Room 2',
    displayLabel: 'Sajid',
    employeeId: 'EMP-008',
    deskX: -2.15,
    deskZ: -8.45,
    facingYaw: 0,
    deskWidth: 1.25,
    deskDepth: 0.82,
    dualMonitor: true,
    shirtColor: 0x2563eb,
    hairColor: 0x18181b,
    sharedSurfaceId: 'r2-west-north-bank',
  },
  {
    id: 'st-bari',
    roomId: 'it-room-2',
    roomLabel: 'IT Room 2',
    displayLabel: 'Bari',
    employeeId: 'EMP-011',
    deskX: 1.85,
    deskZ: -8.45,
    facingYaw: 0,
    deskWidth: 1.35,
    deskDepth: 0.82,
    shirtColor: 0x1d4ed8,
    hairColor: 0x27272a,
    sharedSurfaceId: 'r2-east-north-bank',
  },
  {
    id: 'st-hadi',
    roomId: 'it-room-2',
    roomLabel: 'IT Room 2',
    displayLabel: 'Hadi',
    employeeId: 'EMP-005',
    deskX: 3.45,
    deskZ: -8.45,
    facingYaw: 0,
    deskWidth: 1.35,
    deskDepth: 0.82,
    shirtColor: 0x0f766e,
    hairColor: 0x18181b,
    sharedSurfaceId: 'r2-east-north-bank',
  },

  // --- IT ROOM 3 (3 Named Seats in Top-Right Room) ---
  {
    id: 'st-choity',
    roomId: 'it-room-3',
    roomLabel: 'IT Room 3',
    displayLabel: 'Choity',
    employeeId: 'EMP-007',
    isFemale: true,
    deskX: 11.02,
    deskZ: -8.0,
    facingYaw: -Math.PI / 2,
    deskWidth: 0.82,
    deskDepth: 1.3,
    shirtColor: 0x9d174d,
    hairColor: 0x18181b,
    sharedSurfaceId: 'r3-top-left-choity',
  },
  {
    id: 'st-roman',
    roomId: 'it-room-3',
    roomLabel: 'IT Room 3',
    displayLabel: 'Roman',
    employeeId: 'EMP-006',
    deskX: 6.18,
    deskZ: -7.65,
    facingYaw: Math.PI / 2,
    deskWidth: 0.82,
    deskDepth: 1.05,
    shirtColor: 0x1e40af,
    hairColor: 0x18181b,
    sharedSurfaceId: 'r3-west-bank',
  },
  {
    id: 'st-nehal',
    roomId: 'it-room-3',
    roomLabel: 'IT Room 3',
    displayLabel: 'Nehal',
    employeeId: 'EMP-001',
    deskX: 11.02,
    deskZ: -5.65,
    facingYaw: -Math.PI / 2,
    deskWidth: 0.82,
    deskDepth: 1.05,
    shirtColor: 0x0f766e,
    hairColor: 0x27272a,
    sharedSurfaceId: 'r3-east-bank',
  },

  // --- MARKETING ROOM (Lower Left: 6 PCs — 3 West + 3 East) ---
  {
    id: 'st-mkt-open-1',
    roomId: 'marketing-room',
    roomLabel: 'Marketing Room',
    displayLabel: 'Marketing PC 1',
    isOpenDesk: true,
    floorLevel: 'lower',
    deskX: -11.45,
    deskZ: -1.75,
    facingYaw: Math.PI / 2,
    deskWidth: 0.78,
    deskDepth: 1.0,
    shirtColor: 0x64748b,
    hairColor: 0x18181b,
    sharedSurfaceId: 'r-mkt-west-bank',
  },
  {
    id: 'st-mkt-open-2',
    roomId: 'marketing-room',
    roomLabel: 'Marketing Room',
    displayLabel: 'Marketing PC 2',
    isOpenDesk: true,
    floorLevel: 'lower',
    deskX: -11.45,
    deskZ: -0.35,
    facingYaw: Math.PI / 2,
    deskWidth: 0.78,
    deskDepth: 1.0,
    shirtColor: 0x64748b,
    hairColor: 0x18181b,
    sharedSurfaceId: 'r-mkt-west-bank',
  },
  {
    id: 'st-kamruzzaman',
    roomId: 'marketing-room',
    roomLabel: 'Marketing Room',
    displayLabel: 'Kamruzzaman',
    roleOverride: 'Marketing Executive',
    floorLevel: 'lower',
    deskX: -11.45,
    deskZ: 1.05,
    facingYaw: Math.PI / 2,
    deskWidth: 0.78,
    deskDepth: 1.0,
    shirtColor: 0xea580c,
    hairColor: 0x18181b,
    sharedSurfaceId: 'r-mkt-west-bank',
  },
  {
    id: 'st-hridoy',
    roomId: 'marketing-room',
    roomLabel: 'Marketing Room',
    displayLabel: 'Hridoy',
    roleOverride: 'Marketing Executive',
    floorLevel: 'lower',
    deskX: -9.75,
    deskZ: -1.75,
    facingYaw: -Math.PI / 2,
    deskWidth: 0.78,
    deskDepth: 1.0,
    shirtColor: 0x0284c7,
    hairColor: 0x1f2937,
    sharedSurfaceId: 'r-mkt-east-bank',
  },
  {
    id: 'st-shishir',
    roomId: 'marketing-room',
    roomLabel: 'Marketing Room',
    displayLabel: 'Shishir',
    roleOverride: 'Marketing Executive',
    floorLevel: 'lower',
    deskX: -9.75,
    deskZ: -0.35,
    facingYaw: -Math.PI / 2,
    deskWidth: 0.78,
    deskDepth: 1.0,
    shirtColor: 0x7c3aed,
    hairColor: 0x18181b,
    sharedSurfaceId: 'r-mkt-east-bank',
  },
  {
    id: 'st-mkt-open-3',
    roomId: 'marketing-room',
    roomLabel: 'Marketing Room',
    displayLabel: 'Marketing PC 3',
    isOpenDesk: true,
    floorLevel: 'lower',
    deskX: -9.75,
    deskZ: 1.05,
    facingYaw: -Math.PI / 2,
    deskWidth: 0.78,
    deskDepth: 1.0,
    shirtColor: 0x64748b,
    hairColor: 0x18181b,
    sharedSurfaceId: 'r-mkt-east-bank',
  },

  // --- VIDEO EDITOR ROOM (Lower East: 2 Seats — Tasrif & Ovijit) ---
  {
    id: 'st-tasrif',
    roomId: 'video-editor-room',
    roomLabel: 'Video Editor Room',
    displayLabel: 'Tasrif',
    roleOverride: 'Senior Video Editor',
    floorLevel: 'lower',
    dualMonitor: true,
    deskX: 11.42,
    deskZ: 1.6,
    facingYaw: -Math.PI / 2,
    deskWidth: 0.78,
    deskDepth: 1.2,
    shirtColor: 0x6d28d9,
    hairColor: 0x18181b,
    sharedSurfaceId: 'r-vid-east-bank',
  },
  {
    id: 'st-ovijit-seat',
    roomId: 'video-editor-room',
    roomLabel: 'Video Editor Room',
    displayLabel: 'Ovijit (Desk)',
    roleOverride: 'Office Sohayok · Assisting Rooms',
    floorLevel: 'lower',
    patrolRoaming: true,
    deskX: 11.42,
    deskZ: 3.8,
    facingYaw: -Math.PI / 2,
    deskWidth: 0.78,
    deskDepth: 1.1,
    shirtColor: 0x059669,
    hairColor: 0x1f2937,
    sharedSurfaceId: 'r-vid-east-bank',
  },
];

export type StationLiveStatus = 'working' | 'on_leave' | 'team_lead' | 'open';

export interface ResolvedDeskStation extends DeskStationSpec {
  employee?: Employee;
  liveStatus: StationLiveStatus;
  statusDetail: string;
}

export function resolveDeskStations(
  employees: Employee[],
  requests: LeaveRequest[],
  records: AttendanceRecord[]
): ResolvedDeskStation[] {
  const empById = new Map<string, Employee>();
  employees.forEach((emp) => empById.set(emp.id, emp));

  const now = new Date();
  const liveIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;

  return DESK_STATIONS.map((station) => {
    if (station.isOpenDesk) {
      return {
        ...station,
        liveStatus: 'open',
        statusDetail: 'Available Workstation',
      };
    }

    if (station.isTeamLead) {
      return {
        ...station,
        liveStatus: 'team_lead',
        statusDetail: 'Active · IT Team Leader',
      };
    }

    const employee = station.employeeId ? empById.get(station.employeeId) : undefined;
    if (!employee) {
      return {
        ...station,
        liveStatus: 'working',
        statusDetail: 'Active at Desk',
      };
    }

    const activeLeave = requests.find(
      (r) =>
        r.employeeId === employee.id &&
        r.status === 'approved' &&
        (r.dates.includes(liveIso) || r.dates.includes(TODAY_ISO))
    );

    if (activeLeave) {
      return {
        ...station,
        employee,
        liveStatus: 'on_leave',
        statusDetail: `On Approved ${activeLeave.leaveType.toUpperCase()} Leave`,
      };
    }

    const todayRec =
      records.find((r) => r.employeeId === employee.id && r.date === liveIso) ||
      records.find((r) => r.employeeId === employee.id && r.date === TODAY_ISO);

    if (todayRec?.inTime) {
      return {
        ...station,
        employee,
        liveStatus: 'working',
        statusDetail: `Checked In · ${todayRec.inTime}`,
      };
    }

    return {
      ...station,
      employee,
      liveStatus: 'working',
      statusDetail: 'Working at Desk',
    };
  });
}
