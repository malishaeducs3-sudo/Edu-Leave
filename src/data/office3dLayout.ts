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
    position: [0.0, 16.5, 12.8],
    target: [0.0, 0.35, -0.1],
  },
  {
    id: 'it-room-1',
    label: 'IT Room 1 (8)',
    position: [-6.4, 6.2, 0.4],
    target: [-6.5, 1.35, -6.2],
  },
  {
    id: 'it-room-2',
    label: 'IT Room 2 (6)',
    position: [-0.3, 6.0, -1.6],
    target: [-0.3, 1.35, -7.4],
  },
  {
    id: 'it-room-3',
    label: 'IT Room 3 (3)',
    position: [6.0, 6.4, -0.4],
    target: [6.0, 1.35, -6.8],
  },
  {
    id: 'marketing-room',
    label: 'Marketing & Meeting',
    position: [-4.2, 7.6, 6.8],
    target: [-10.2, 0.5, 2.6],
  },
  {
    id: 'video-kitchen',
    label: 'Video, Ovijit & Kitchen',
    position: [-0.2, 7.6, 14.5],
    target: [4.6, 0.45, 6.5],
  },
];

/** Complete perimeter layout matching the compact middle proportions (North = -Z, South = +Z) */
export const OFFICE_ROOMS: OfficeRoomSpec[] = [
  {
    id: 'belkuni-1',
    label: 'Belkuni',
    x: -6.5,
    z: -9.8,
    width: 5.8,
    depth: 1.6,
    furnished: true,
    accentColor: '#0284C7',
  },
  {
    id: 'it-room-1',
    label: 'IT Room 1',
    x: -6.5,
    z: -5.9,
    width: 5.8,
    depth: 6.2,
    furnished: true,
    accentColor: '#B45309',
  },
  {
    id: 'washroom-1',
    label: 'Washroom',
    x: -7.7,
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
    z: -7.4,
    width: 6.6,
    depth: 3.2,
    furnished: true,
    accentColor: '#1D4ED8',
  },
  {
    id: 'belkuni-2',
    label: 'Belkuni',
    x: 6.0,
    z: -10.1,
    width: 6.0,
    depth: 1.6,
    furnished: true,
    accentColor: '#0284C7',
  },
  {
    id: 'it-room-3',
    label: 'IT Room 3',
    x: 6.0,
    z: -6.8,
    width: 6.0,
    depth: 5.0,
    furnished: true,
    accentColor: '#0E7C5B',
  },
  {
    id: 'md-sir-room',
    label: 'MD Sir Room',
    x: 6.0,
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
    z: -2.85,
    width: 3.8,
    depth: 2.3,
    furnished: true,
    accentColor: '#1E40AF',
  },
  {
    id: 'marketing-room',
    label: 'Marketing Room',
    x: -10.8,
    z: 1.125,
    width: 2.8,
    depth: 4.95,
    furnished: true,
    accentColor: '#EA580C',
  },
  {
    id: 'meeting-room',
    label: 'Meeting Room',
    x: -10.0,
    z: 5.25,
    width: 4.4,
    depth: 3.3,
    furnished: true,
    accentColor: '#E11D48',
  },
  {
    id: 'washroom-2',
    label: 'Washroom',
    x: -10.0,
    z: 8.05,
    width: 4.4,
    depth: 2.3,
    furnished: true,
    accentColor: '#0EA5E9',
  },
  {
    id: 'stoor-room',
    label: 'Store Room',
    x: -3.2,
    z: 7.4,
    width: 3.6,
    depth: 3.6,
    furnished: true,
    accentColor: '#64748B',
  },
  {
    id: 'ovijit-room',
    label: 'Ovijit Room',
    x: 0.4,
    z: 7.4,
    width: 3.6,
    depth: 3.6,
    furnished: true,
    accentColor: '#16A34A',
  },
  {
    id: 'kitchen',
    label: 'Kitchen',
    x: 5.8,
    z: 8.2,
    width: 7.2,
    depth: 5.2,
    furnished: true,
    accentColor: '#0D9488',
  },
  {
    id: 'video-editor-room',
    label: 'Video Editor Room',
    x: 8.2,
    z: 2.9,
    width: 2.4,
    depth: 5.4,
    furnished: true,
    accentColor: '#7C3AED',
  },
  {
    id: 'reception',
    label: 'Reception',
    x: -5.25,
    z: -2.05,
    width: 2.2,
    depth: 1.5,
    furnished: true,
    accentColor: '#C49635',
  },
];

/** Continuous shared tables matching each room in the compact floor plan */
export const LONG_TABLE_SURFACES: LongTableSurfaceSpec[] = [
  // IT Room 1 (Top-Left, Upper Terrace)
  { id: 'r1-rakib-desk', x: -8.25, z: -8.25, width: 0.82, depth: 1.35, isExecutive: true },
  { id: 'r1-left-bank', x: -8.9, z: -6.52, width: 0.76, depth: 1.72 },
  { id: 'r1-south-bank', x: -7.62, z: -4.65, width: 3.15, depth: 0.76 },
  { id: 'r1-right-bank', x: -4.08, z: -7.3, width: 0.78, depth: 2.95 },

  // IT Room 2 (Top-Center U-Shape: 2 West PCs, 2 North PCs, 2 East PCs)
  { id: 'r2-west-bank', x: -3.02, z: -7.4, width: 0.78, depth: 2.35 },
  { id: 'r2-north-bank', x: -0.3, z: -8.45, width: 2.65, depth: 0.78 },
  { id: 'r2-east-bank', x: 2.42, z: -7.4, width: 0.78, depth: 2.35 },

  // IT Room 3 (Top-Right, Upper Terrace — West 2-person long table + East 3-PC bench)
  { id: 'r3-west-bank', x: 3.58, z: -7.15, width: 0.82, depth: 2.45 },
  { id: 'r3-east-bank', x: 8.42, z: -6.7, width: 0.82, depth: 3.35 },

  // Marketing Room (Outward West Wing below Main Door, Lower Level: 3 West + 3 East PCs)
  { id: 'r-mkt-west-bank', x: -11.65, z: 0.45, width: 0.78, depth: 3.35, floorLevel: 'lower' },
  { id: 'r-mkt-east-bank', x: -9.95, z: 0.45, width: 0.78, depth: 3.35, floorLevel: 'lower' },

  // Video Editor Room (East Side Vertical, Lower Level: Tasrif & Ovijit)
  { id: 'r-vid-east-bank', x: 8.82, z: 2.7, width: 0.78, depth: 3.5, floorLevel: 'lower' },
];

/** Individual seated stations inside IT Rooms 1/2/3, Marketing Room & Video Editor Room.
 *  Local station frame: monitor/desk is toward -Z, seated chair & person are at +Z facing -Z.
 *  - +Math.PI/2 => chair on RIGHT (+X), person faces LEFT (-X)
 *  - -Math.PI/2 => chair on LEFT (-X), person faces RIGHT (+X)
 *  - 0          => chair BELOW (+Z), person faces UP (-Z)
 *  - Math.PI    => chair ABOVE (-Z), person faces DOWN (+Z)
 */
export const DESK_STATIONS: DeskStationSpec[] = [
  // --- IT ROOM 1 (Shifted +2.6m for compact middle span) ---
  {
    id: 'st-rakib-sir',
    roomId: 'it-room-1',
    roomLabel: 'IT Room 1',
    displayLabel: 'Rakib Sir',
    roleOverride: 'IT Team Lead',
    isTeamLead: true,
    deskX: -8.25,
    deskZ: -8.25,
    facingYaw: -Math.PI / 2,
    deskWidth: 0.82,
    deskDepth: 1.32,
    dualMonitor: true,
    shirtColor: 0x0f172a,
    hairColor: 0x18181b,
    sharedSurfaceId: 'r1-rakib-desk',
  },
  {
    id: 'st-ovi',
    roomId: 'it-room-1',
    roomLabel: 'IT Room 1',
    displayLabel: 'Ovi',
    employeeId: 'EMP-002',
    deskX: -8.9,
    deskZ: -6.95,
    facingYaw: Math.PI / 2,
    deskWidth: 0.76,
    deskDepth: 0.84,
    shirtColor: 0x0369a1,
    hairColor: 0x1f2937,
    sharedSurfaceId: 'r1-left-bank',
  },
  {
    id: 'st-ramim',
    roomId: 'it-room-1',
    roomLabel: 'IT Room 1',
    displayLabel: 'Ramim',
    employeeId: 'EMP-010',
    deskX: -8.9,
    deskZ: -6.08,
    facingYaw: Math.PI / 2,
    deskWidth: 0.76,
    deskDepth: 0.84,
    shirtColor: 0x4338ca,
    hairColor: 0x18181b,
    sharedSurfaceId: 'r1-left-bank',
  },
  {
    id: 'st-soumik',
    roomId: 'it-room-1',
    roomLabel: 'IT Room 1',
    displayLabel: 'Soumik',
    employeeId: 'EMP-009',
    deskX: -8.68,
    deskZ: -4.65,
    facingYaw: Math.PI,
    deskWidth: 1.0,
    deskDepth: 0.76,
    shirtColor: 0x047857,
    hairColor: 0x18181b,
    sharedSurfaceId: 'r1-south-bank',
  },
  {
    id: 'st-tuhin',
    roomId: 'it-room-1',
    roomLabel: 'IT Room 1',
    displayLabel: 'Tuhin',
    employeeId: 'EMP-012',
    deskX: -7.62,
    deskZ: -4.65,
    facingYaw: Math.PI,
    deskWidth: 1.02,
    deskDepth: 0.76,
    dualMonitor: true,
    shirtColor: 0x1d4ed8,
    hairColor: 0x111827,
    sharedSurfaceId: 'r1-south-bank',
  },
  {
    id: 'st-r1-open',
    roomId: 'it-room-1',
    roomLabel: 'IT Room 1',
    displayLabel: 'Spare Desk',
    isOpenDesk: true,
    deskX: -6.56,
    deskZ: -4.65,
    facingYaw: Math.PI,
    deskWidth: 1.0,
    deskDepth: 0.76,
    shirtColor: 0x64748b,
    hairColor: 0x18181b,
    sharedSurfaceId: 'r1-south-bank',
  },
  {
    id: 'st-mannan',
    roomId: 'it-room-1',
    roomLabel: 'IT Room 1',
    displayLabel: 'Mannan',
    employeeId: 'EMP-015',
    deskX: -4.08,
    deskZ: -8.25,
    facingYaw: -Math.PI / 2,
    deskWidth: 0.78,
    deskDepth: 0.92,
    shirtColor: 0x334155,
    hairColor: 0x27272a,
    sharedSurfaceId: 'r1-right-bank',
  },
  {
    id: 'st-rahat',
    roomId: 'it-room-1',
    roomLabel: 'IT Room 1',
    displayLabel: 'Rahat',
    employeeId: 'EMP-013',
    deskX: -4.08,
    deskZ: -7.3,
    facingYaw: -Math.PI / 2,
    deskWidth: 0.78,
    deskDepth: 0.92,
    shirtColor: 0x0f766e,
    hairColor: 0x1f2937,
    sharedSurfaceId: 'r1-right-bank',
  },
  {
    id: 'st-esrafil',
    roomId: 'it-room-1',
    roomLabel: 'IT Room 1',
    displayLabel: 'Esrafil',
    employeeId: 'EMP-014',
    deskX: -4.08,
    deskZ: -6.35,
    facingYaw: -Math.PI / 2,
    deskWidth: 0.78,
    deskDepth: 0.92,
    shirtColor: 0x1e40af,
    hairColor: 0x18181b,
    sharedSurfaceId: 'r1-right-bank',
  },

  // --- IT ROOM 2 (West: Aziz & Sajid; Front/North: Bari & Hadi; East: Empty First + Arafat Second) ---
  {
    id: 'st-aziz',
    roomId: 'it-room-2',
    roomLabel: 'IT Room 2',
    displayLabel: 'Aziz',
    employeeId: 'EMP-003',
    deskX: -3.02,
    deskZ: -7.95,
    facingYaw: Math.PI / 2,
    deskWidth: 0.78,
    deskDepth: 1.05,
    shirtColor: 0x0e7490,
    hairColor: 0x1f2937,
    sharedSurfaceId: 'r2-west-bank',
  },
  {
    id: 'st-sajid',
    roomId: 'it-room-2',
    roomLabel: 'IT Room 2',
    displayLabel: 'Sajid',
    employeeId: 'EMP-008',
    deskX: -3.02,
    deskZ: -6.85,
    facingYaw: Math.PI / 2,
    deskWidth: 0.78,
    deskDepth: 1.05,
    dualMonitor: true,
    shirtColor: 0x2563eb,
    hairColor: 0x18181b,
    sharedSurfaceId: 'r2-west-bank',
  },
  {
    id: 'st-bari',
    roomId: 'it-room-2',
    roomLabel: 'IT Room 2',
    displayLabel: 'Bari',
    employeeId: 'EMP-011',
    deskX: -0.95,
    deskZ: -8.45,
    facingYaw: 0,
    deskWidth: 1.2,
    deskDepth: 0.78,
    shirtColor: 0x1d4ed8,
    hairColor: 0x27272a,
    sharedSurfaceId: 'r2-north-bank',
  },
  {
    id: 'st-hadi',
    roomId: 'it-room-2',
    roomLabel: 'IT Room 2',
    displayLabel: 'Hadi',
    employeeId: 'EMP-005',
    deskX: 0.35,
    deskZ: -8.45,
    facingYaw: 0,
    deskWidth: 1.2,
    deskDepth: 0.78,
    shirtColor: 0x0f766e,
    hairColor: 0x18181b,
    sharedSurfaceId: 'r2-north-bank',
  },
  {
    id: 'st-r2-open',
    roomId: 'it-room-2',
    roomLabel: 'IT Room 2',
    displayLabel: 'Spare PC',
    isOpenDesk: true,
    deskX: 2.42,
    deskZ: -7.95,
    facingYaw: -Math.PI / 2,
    deskWidth: 0.78,
    deskDepth: 1.05,
    shirtColor: 0x64748b,
    hairColor: 0x18181b,
    sharedSurfaceId: 'r2-east-bank',
  },
  {
    id: 'st-arafat',
    roomId: 'it-room-2',
    roomLabel: 'IT Room 2',
    displayLabel: 'Arafat',
    employeeId: 'EMP-004',
    deskX: 2.42,
    deskZ: -6.85,
    facingYaw: -Math.PI / 2,
    deskWidth: 0.78,
    deskDepth: 1.05,
    shirtColor: 0x047857,
    hairColor: 0x111827,
    sharedSurfaceId: 'r2-east-bank',
  },

  // --- IT ROOM 3 (East Bench: 2 Spare PCs top + Choity bottom; West Long Table: Roman & Nehal) ---
  {
    id: 'st-r3-open-1',
    roomId: 'it-room-3',
    roomLabel: 'IT Room 3',
    displayLabel: 'Spare PC 1',
    isOpenDesk: true,
    deskX: 8.42,
    deskZ: -7.8,
    facingYaw: -Math.PI / 2,
    deskWidth: 0.82,
    deskDepth: 1.05,
    shirtColor: 0x64748b,
    hairColor: 0x18181b,
    sharedSurfaceId: 'r3-east-bank',
  },
  {
    id: 'st-r3-open-2',
    roomId: 'it-room-3',
    roomLabel: 'IT Room 3',
    displayLabel: 'Spare PC 2',
    isOpenDesk: true,
    deskX: 8.42,
    deskZ: -6.7,
    facingYaw: -Math.PI / 2,
    deskWidth: 0.82,
    deskDepth: 1.05,
    shirtColor: 0x64748b,
    hairColor: 0x18181b,
    sharedSurfaceId: 'r3-east-bank',
  },
  {
    id: 'st-choity',
    roomId: 'it-room-3',
    roomLabel: 'IT Room 3',
    displayLabel: 'Choity',
    employeeId: 'EMP-007',
    isFemale: true,
    deskX: 8.42,
    deskZ: -5.6,
    facingYaw: -Math.PI / 2,
    deskWidth: 0.82,
    deskDepth: 1.05,
    shirtColor: 0x9d174d,
    hairColor: 0x18181b,
    sharedSurfaceId: 'r3-east-bank',
  },
  {
    id: 'st-roman',
    roomId: 'it-room-3',
    roomLabel: 'IT Room 3',
    displayLabel: 'Roman',
    employeeId: 'EMP-006',
    deskX: 3.58,
    deskZ: -7.75,
    facingYaw: Math.PI / 2,
    deskWidth: 0.82,
    deskDepth: 1.15,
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
    deskX: 3.58,
    deskZ: -6.55,
    facingYaw: Math.PI / 2,
    deskWidth: 0.82,
    deskDepth: 1.15,
    shirtColor: 0x0f766e,
    hairColor: 0x27272a,
    sharedSurfaceId: 'r3-west-bank',
  },

  // --- MARKETING ROOM (Outward West Wing below Main Door: 6 PCs — 3 West + 3 East) ---
  {
    id: 'st-mkt-open-1',
    roomId: 'marketing-room',
    roomLabel: 'Marketing Room',
    displayLabel: 'Marketing PC 1',
    isOpenDesk: true,
    floorLevel: 'lower',
    deskX: -11.65,
    deskZ: -0.7,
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
    deskX: -11.65,
    deskZ: 0.45,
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
    deskX: -11.65,
    deskZ: 1.6,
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
    deskX: -9.95,
    deskZ: -0.7,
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
    deskX: -9.95,
    deskZ: 0.45,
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
    deskX: -9.95,
    deskZ: 1.6,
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
    deskX: 8.82,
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
    deskX: 8.82,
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
