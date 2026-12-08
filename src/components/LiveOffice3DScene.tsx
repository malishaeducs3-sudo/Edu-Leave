import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  Cctv,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Eye,
  MapPin,
  Monitor,
  RotateCcw,
  Search,
  User,
  Users,
  Utensils,
  X,
} from 'lucide-react';
import { AttendanceRecord, Employee, LeaveRequest } from '../types/leave';
import {
  LONG_TABLE_SURFACES,
  OFFICE_CAMERA_PRESETS,
  OFFICE_ROOMS,
  OfficeCameraPresetId,
  ResolvedDeskStation,
  resolveDeskStations,
} from '../data/office3dLayout';
import { OfficeIpNode } from '../data/officeIpNodes';

interface LiveOffice3DSceneProps {
  employees: Employee[];
  requests: LeaveRequest[];
  records: AttendanceRecord[];
  currentEmployee: Employee;
  branchName?: string;
  ipNodes?: OfficeIpNode[];
  focusedStationRequest?: { stationId: string; nonce: number } | null;
}

interface LabelProjection {
  id: string;
  x: number;
  y: number;
  visible: boolean;
}

interface AnimatedOfficerRef {
  stationId: string;
  displayLabel: string;
  roomLabel: string;
  deskX: number;
  deskY: number;
  deskZ: number;
  facingYaw: number;
  phaseOffset: number;
  headGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  torsoMesh: THREE.Mesh;
  ringMesh: THREE.Mesh;
  beaconMat: THREE.MeshStandardMaterial;
  personGroup: THREE.Group | null;
  chairGroup: THREE.Group;
  screenMeshes: THREE.Mesh[];
  activeScreenMat: THREE.MeshStandardMaterial;
  lunchPlateGroup: THREE.Group | null;
}

type WalkerAction = 'walk' | 'sign' | 'finger' | 'pray' | 'plate' | 'wash' | 'rice' | 'curry';

interface RouteWaypoint {
  x: number;
  y: number;
  z: number;
  pause?: number;
  action?: WalkerAction;
  faceYaw?: number;
  roomName?: string;
  activityText?: string;
}

interface RouteSegment {
  tStart: number;
  tEnd: number;
  ax: number;
  ay: number;
  az: number;
  bx: number;
  by: number;
  bz: number;
  action: WalkerAction;
  yaw: number;
  roomName?: string;
  activityText?: string;
}

interface ArticulatedWalker {
  personId: string;
  displayLabel: string;
  baseRoomLabel: string;
  startDelay: number;
  root: THREE.Group;
  body: THREE.Group;
  upperBody: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  headGroup: THREE.Group;
  handPlateGroup?: THREE.Group;
  handRiceMesh?: THREE.Mesh;
  handCurryMesh?: THREE.Mesh;
  segments: RouteSegment[];
  totalDuration: number;
  endYaw: number;
  endX: number;
  endY: number;
  endZ: number;
}

type OfficeScheduleMode = 'live' | 'active' | 'prayer' | 'lunch' | 'closing';
type ResolvedOfficePhase = 'active' | 'prayer' | 'lunch' | 'closing';
type ViewPovMode = 'overview' | 'room' | 'eye' | 'cctv';

interface CctvCameraSpec {
  id: string;
  roomLabel: string;
  mountPos: [number, number, number];
  mountYaw: number;
  lensPos: [number, number, number];
  lookAt: [number, number, number];
  fov: number;
}

const CCTV_CAMERAS: CctvCameraSpec[] = [
  {
    id: 'cctv-it1',
    roomLabel: 'IT Room 1',
    mountPos: [-3.72, 0.8 + 1.76, -4.25],
    mountYaw: -Math.PI * 0.72,
    lensPos: [-3.82, 0.8 + 1.72, -4.35],
    lookAt: [-6.8, 0.8 + 0.55, -6.5],
    fov: 74,
  },
  {
    id: 'cctv-it2',
    roomLabel: 'IT Room 2',
    mountPos: [0.35, 0.8 + 1.76, -5.88],
    mountYaw: Math.PI * 0.96,
    lensPos: [0.3, 0.8 + 1.72, -5.96],
    lookAt: [-0.45, 0.8 + 0.55, -7.8],
    fov: 78,
  },
  {
    id: 'cctv-it3',
    roomLabel: 'IT Room 3',
    mountPos: [3.12, 0.8 + 1.76, -4.4],
    mountYaw: Math.PI * 0.72,
    lensPos: [3.22, 0.8 + 1.72, -4.5],
    lookAt: [6.4, 0.8 + 0.55, -7.0],
    fov: 74,
  },
  {
    id: 'cctv-md',
    roomLabel: 'MD Sir Room',
    mountPos: [3.12, 0.8 + 1.76, -1.72],
    mountYaw: Math.PI * 0.68,
    lensPos: [3.22, 0.8 + 1.72, -1.8],
    lookAt: [6.3, 0.8 + 0.55, -1.9],
    fov: 70,
  },
  {
    id: 'cctv-prayer',
    roomLabel: 'Prayer Area',
    mountPos: [2.88, 0.8 + 1.76, -0.35],
    mountYaw: -Math.PI * 0.7,
    lensPos: [2.75, 0.8 + 1.72, -0.45],
    lookAt: [-0.8, 0.8 + 0.45, -2.85],
    fov: 74,
  },
  {
    id: 'cctv-reception',
    roomLabel: 'Reception & Main Door',
    mountPos: [-9.28, 1.82, -1.62],
    mountYaw: Math.PI * 0.44,
    lensPos: [-9.18, 1.78, -1.68],
    lookAt: [-5.1, 0.72, -1.9],
    fov: 74,
  },
  {
    id: 'cctv-marketing',
    roomLabel: 'Marketing Room',
    mountPos: [-9.52, 1.76, 3.22],
    mountYaw: -Math.PI * 0.76,
    lensPos: [-9.62, 1.72, 3.1],
    lookAt: [-10.9, 0.55, 0.55],
    fov: 76,
  },
  {
    id: 'cctv-meeting',
    roomLabel: 'Meeting Room',
    mountPos: [-7.92, 1.76, 5.55],
    mountYaw: -Math.PI * 0.55,
    lensPos: [-8.02, 1.72, 5.5],
    lookAt: [-10.5, 0.55, 5.2],
    fov: 74,
  },
  {
    id: 'cctv-stoor',
    roomLabel: 'Store Room',
    mountPos: [-2.55, 1.76, 5.7],
    mountYaw: 0.25,
    lensPos: [-2.6, 1.72, 5.8],
    lookAt: [-3.3, 0.55, 7.8],
    fov: 72,
  },
  {
    id: 'cctv-ovijit',
    roomLabel: 'Ovijit Room',
    mountPos: [1.65, 1.76, 9.1],
    mountYaw: -Math.PI * 0.82,
    lensPos: [1.55, 1.72, 8.98],
    lookAt: [0.15, 0.5, 6.95],
    fov: 72,
  },
  {
    id: 'cctv-kitchen',
    roomLabel: 'Kitchen',
    mountPos: [4.55, 1.76, 5.7],
    mountYaw: 0.22,
    lensPos: [4.62, 1.72, 5.82],
    lookAt: [5.65, 0.6, 9.0],
    fov: 78,
  },
  {
    id: 'cctv-video',
    roomLabel: 'Video Editor Room',
    mountPos: [7.12, 1.76, 0.45],
    mountYaw: Math.PI * 0.22,
    lensPos: [7.22, 1.72, 0.55],
    lookAt: [8.35, 0.55, 3.25],
    fov: 74,
  },
];
type DirectoryTone = 'emerald' | 'amber' | 'violet' | 'rose' | 'sky' | 'slate';

interface DirectoryPersonEntry {
  id: string;
  name: string;
  role: string;
  baseRoom: string;
  floorLevel: 'upper' | 'lower';
  stationId?: string;
  isTeamLead?: boolean;
  isFemale?: boolean;
  isOnLeave?: boolean;
  ipLabel?: string;
  ipOnline?: boolean;
}

interface LivePersonRuntimeStatus {
  currentRoom: string;
  activity: string;
  tone: DirectoryTone;
}

// Reusable module-scoped math & color helpers to avoid GC inside the animation loop
const _projVec = new THREE.Vector3();
const _targetCamPos = new THREE.Vector3();
const _targetControlsLook = new THREE.Vector3();
const _eyeVecTmp = new THREE.Vector3();
const _lookVecTmp = new THREE.Vector3();
const _dayBgColor = new THREE.Color(0xf4f6f9);
const _nightBgColor = new THREE.Color(0x0b1220);
const _dayKeyColor = new THREE.Color(0xfff6e9);
const _nightKeyColor = new THREE.Color(0x475569);

const OFFICE_OPEN_MIN = 8 * 60 + 15; // 8:15 AM
const PRAYER_START_MIN = 13 * 60; // 1:00 PM
const LUNCH_START_MIN = 13 * 60 + 8; // 1:08 PM
const LUNCH_END_MIN = 13 * 60 + 30; // 1:30 PM
const OFFICE_CLOSE_MIN = 16 * 60 + 15; // 4:15 PM

function getDhakaClockInfo(): {
  totalMinutes: number;
  formatted: string;
  autoPhase: ResolvedOfficePhase;
  isOfficeOpen: boolean;
  isKhalaCooking: boolean;
} {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Dhaka',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).formatToParts(new Date());
    const h24Parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Dhaka',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(new Date());
    const h24 = Number(h24Parts.find((p) => p.type === 'hour')?.value ?? 12) % 24;
    const min = Number(h24Parts.find((p) => p.type === 'minute')?.value ?? 0);
    const totalMinutes = h24 * 60 + min;
    const formatted = parts.map((p) => p.value).join('');
    const isOfficeOpen = totalMinutes >= OFFICE_OPEN_MIN && totalMinutes < OFFICE_CLOSE_MIN;
    const autoPhase: ResolvedOfficePhase = !isOfficeOpen
      ? 'closing'
      : totalMinutes >= PRAYER_START_MIN && totalMinutes < LUNCH_START_MIN
      ? 'prayer'
      : totalMinutes >= LUNCH_START_MIN && totalMinutes < LUNCH_END_MIN
      ? 'lunch'
      : 'active';
    const isKhalaCooking = totalMinutes >= 11 * 60 && totalMinutes < PRAYER_START_MIN;
    return { totalMinutes, formatted, autoPhase, isOfficeOpen, isKhalaCooking };
  } catch {
    const now = new Date();
    const totalMinutes = now.getHours() * 60 + now.getMinutes();
    const isOfficeOpen = totalMinutes >= OFFICE_OPEN_MIN && totalMinutes < OFFICE_CLOSE_MIN;
    const autoPhase: ResolvedOfficePhase = !isOfficeOpen
      ? 'closing'
      : totalMinutes >= PRAYER_START_MIN && totalMinutes < LUNCH_START_MIN
      ? 'prayer'
      : totalMinutes >= LUNCH_START_MIN && totalMinutes < LUNCH_END_MIN
      ? 'lunch'
      : 'active';
    const isKhalaCooking = totalMinutes >= 11 * 60 && totalMinutes < PRAYER_START_MIN;
    return {
      totalMinutes,
      formatted: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      autoPhase,
      isOfficeOpen,
      isKhalaCooking,
    };
  }
}

// Split-level duplex vertical offset (0.80m raised upper terrace for IT Rooms 1/2/3, MD Sir Room & Prayer Area)
const UPPER_Y = 0.8;
const UPPER_ROOM_IDS = new Set([
  'belkuni-1',
  'it-room-1',
  'washroom-1',
  'it-room-2',
  'belkuni-2',
  'it-room-3',
  'md-sir-room',
  'prayer-area',
]);

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

function createProceduralTileTexture(
  baseHex: string,
  lineHex: string,
  cells: number,
  repeat: number,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, size, size);

    const step = size / cells;
    for (let gx = 0; gx < cells; gx++) {
      for (let gy = 0; gy < cells; gy++) {
        const shade = ((gx * 7 + gy * 13) % 5) * 2 - 4;
        ctx.fillStyle = shade > 0 ? 'rgba(255,255,255,0.03)' : 'rgba(15,23,42,0.015)';
        ctx.fillRect(gx * step, gy * step, step, step);
      }
    }

    ctx.strokeStyle = lineHex;
    ctx.lineWidth = 2;
    for (let i = 0; i <= cells; i++) {
      const p = i * step;
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(size, p);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createWoodPlankTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#E5D3BA';
    ctx.fillRect(0, 0, size, size);

    const planks = 8;
    const h = size / planks;
    for (let i = 0; i < planks; i++) {
      const tone = i % 3 === 0 ? '#DFCAAE' : i % 3 === 1 ? '#EAD9C2' : '#E3CEB3';
      ctx.fillStyle = tone;
      ctx.fillRect(0, i * h, size, h - 1.5);

      ctx.fillStyle = 'rgba(120, 82, 42, 0.08)';
      for (let g = 0; g < 6; g++) {
        ctx.fillRect(0, i * h + g * (h / 6), size, 1);
      }

      ctx.fillStyle = 'rgba(105, 70, 35, 0.22)';
      ctx.fillRect(0, (i + 1) * h - 1.5, size, 1.5);
      const seamX = ((i * 197 + 90) % size);
      ctx.fillRect(seamX, i * h, 1.5, h);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createMarbleFloorTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#F3F5F8';
    ctx.fillRect(0, 0, size, size);

    const tiles = 4;
    const step = size / tiles;
    const slabPalette = ['#F9FAFB', '#F3F4F6', '#F8F7F4', '#EEF2F6'];

    for (let tx = 0; tx < tiles; tx++) {
      for (let ty = 0; ty < tiles; ty++) {
        const x0 = tx * step;
        const y0 = ty * step;
        ctx.fillStyle = slabPalette[(tx * 3 + ty * 5) % slabPalette.length];
        ctx.fillRect(x0 + 2, y0 + 2, step - 4, step - 4);

        ctx.save();
        ctx.beginPath();
        ctx.rect(x0 + 2, y0 + 2, step - 4, step - 4);
        ctx.clip();

        // Diagonal primary marble veins
        const seed = tx * 31 + ty * 17;
        for (let v = 0; v < 4; v++) {
          ctx.beginPath();
          const startX = x0 + ((seed * 19 + v * 67) % step);
          const startY = y0 + (v % 2 === 0 ? 0 : ((seed * 13 + v * 43) % step));
          ctx.moveTo(startX, startY);
          const cp1x = x0 + ((seed * 23 + v * 89) % step);
          const cp1y = y0 + ((seed * 29 + v * 53) % step);
          const cp2x = x0 + ((seed * 41 + v * 71) % step);
          const cp2y = y0 + ((seed * 37 + v * 97) % step);
          const endX = x0 + ((seed * 59 + v * 109) % step);
          const endY = y0 + step;
          ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, endX, endY);
          ctx.strokeStyle =
            v % 3 === 0 ? 'rgba(180, 154, 112, 0.18)' : 'rgba(148, 163, 184, 0.24)';
          ctx.lineWidth = v === 0 ? 2.4 : 1.25;
          ctx.stroke();
        }

        // Secondary delicate wispy mineral veins
        for (let w = 0; w < 5; w++) {
          ctx.beginPath();
          const wx = x0 + ((seed * 11 + w * 47) % step);
          const wy = y0 + ((seed * 17 + w * 61) % step);
          ctx.moveTo(wx, wy);
          ctx.quadraticCurveTo(
            wx + ((w % 2 === 0 ? 1 : -1) * 48),
            wy + 34,
            wx + ((w % 3 === 0 ? -1 : 1) * 76),
            wy + 72
          );
          ctx.strokeStyle = 'rgba(100, 116, 139, 0.14)';
          ctx.lineWidth = 0.9;
          ctx.stroke();
        }
        ctx.restore();

        // Subtle inner bevel highlight
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x0 + 3, y0 + 3, step - 6, step - 6);
      }
    }

    // Precision architectural marble grout lines
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 3;
    for (let i = 0; i <= tiles; i++) {
      const p = i * step;
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(size, p);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3.2, 3.2);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createMonitorScreenTexture(accent: string, maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 144;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0B162C';
    ctx.fillRect(0, 0, 256, 144);
    ctx.fillStyle = '#132547';
    ctx.fillRect(0, 0, 256, 18);
    ctx.fillStyle = accent;
    ctx.fillRect(8, 5, 42, 8);

    // Simulated IDE / Dashboard panels
    ctx.fillStyle = '#152A4E';
    ctx.fillRect(10, 26, 56, 108);
    ctx.fillStyle = '#10203D';
    ctx.fillRect(74, 26, 172, 108);

    const lineColors = ['#38BDF8', '#34D399', '#FBBF24', '#94A3B8', '#60A5FA'];
    for (let r = 0; r < 11; r++) {
      ctx.fillStyle = lineColors[r % lineColors.length];
      const w = 48 + ((r * 37) % 105);
      ctx.fillRect(84 + (r % 3) * 8, 35 + r * 9, w, 4);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createSignageTexture(title: string, subtitle: string, maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, 512, 160);
    ctx.strokeStyle = '#C49635';
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, 496, 144);

    ctx.fillStyle = '#061A3A';
    ctx.font = 'bold 44px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, 256, 78);

    ctx.fillStyle = '#1E5B3A';
    ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(subtitle, 256, 118);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createDoorSignTexture(
  label: string,
  accentHex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#061A3A';
    ctx.fillRect(0, 0, 256, 64);
    ctx.fillStyle = accentHex;
    ctx.fillRect(0, 0, 14, 64);
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 3;
    ctx.strokeRect(2, 2, 252, 60);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 23px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label.toUpperCase(), 134, 33);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createPrayerCarpetTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Rich Royal Blue Prayer Carpet Base
    ctx.fillStyle = '#1D4ED8';
    ctx.fillRect(0, 0, 512, 256);

    // Subtle woven fabric texture lines
    ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
    for (let y = 0; y < 256; y += 4) {
      ctx.fillRect(0, y, 512, 1.5);
    }

    // Outer double gold architectural border
    ctx.strokeStyle = '#FDE047';
    ctx.lineWidth = 6;
    ctx.strokeRect(10, 10, 492, 236);
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 2;
    ctx.strokeRect(18, 18, 476, 220);

    // 4 neat individual prayer mat arch bays (pointing left toward Qibla)
    const bayH = 212 / 4;
    for (let i = 0; i < 4; i++) {
      const top = 22 + i * bayH;
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.72)';
      ctx.lineWidth = 2;
      ctx.strokeRect(26, top + 3, 460, bayH - 6);

      // Subtle mihrab arch motif on left side of each bay
      ctx.beginPath();
      ctx.moveTo(78, top + 7);
      ctx.lineTo(42, top + bayH / 2);
      ctx.lineTo(78, top + bayH - 7);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createBlueMadurTexture(
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1,
  withBorder = true
): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Rich Royal & Sapphire Blue Madur Base
    ctx.fillStyle = '#1E40AF';
    ctx.fillRect(0, 0, size, size);

    // Fine woven reed horizontal ribs for sharp madur texture at any zoom
    for (let y = 0; y < size; y += 5) {
      ctx.fillStyle = y % 10 === 0 ? '#2563EB' : '#1D4ED8';
      ctx.fillRect(0, y, size, 2.5);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
      ctx.fillRect(0, y + 2.5, size, 1.2);
    }

    // Fine vertical woven warp threads
    ctx.fillStyle = 'rgba(191, 219, 254, 0.09)';
    for (let x = 0; x < size; x += 28) {
      ctx.fillRect(x, 0, 2, size);
    }

    // Traditional cream + gold + sky-blue woven side border
    if (withBorder) {
      ctx.strokeStyle = '#DBEAFE';
      ctx.lineWidth = 14;
      ctx.strokeRect(14, 14, size - 28, size - 28);

      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 6;
      ctx.strokeRect(28, 28, size - 56, size - 56);

      ctx.strokeStyle = '#60A5FA';
      ctx.lineWidth = 3;
      ctx.strokeRect(38, 38, size - 76, size - 76);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createKhataPageTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#FFFDF5';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#061A3A';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText('OUT REGISTER', 24, 28);
    ctx.strokeStyle = '#93C5FD';
    ctx.lineWidth = 2;
    for (let y = 44; y < 240; y += 22) {
      ctx.beginPath();
      ctx.moveTo(16, y);
      ctx.lineTo(240, y);
      ctx.stroke();
      ctx.fillStyle = '#334155';
      ctx.fillRect(24, y - 8, 60 + ((y * 17) % 80), 3);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createBiometricScreenTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#071B2E';
    ctx.fillRect(0, 0, 256, 192);
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 5;
    ctx.strokeRect(6, 6, 244, 180);
    ctx.fillStyle = '#38BDF8';
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('BIOMETRIC', 128, 62);
    ctx.fillStyle = '#34D399';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('FINGER SCAN', 128, 108);
    ctx.fillStyle = '#94A3B8';
    ctx.font = '16px sans-serif';
    ctx.fillText('OUT: 4:15 PM', 128, 150);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createStripedFrostedGlassTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 256, 512);
    const band = 18;
    for (let y = 0; y < 512; y += band) {
      // Frosted horizontal louver strip
      ctx.fillStyle = 'rgba(232, 240, 248, 0.84)';
      ctx.fillRect(0, y, 256, 12);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.fillRect(0, y, 256, 2);
      // Clear narrow horizontal gap
      ctx.fillStyle = 'rgba(186, 214, 238, 0.22)';
      ctx.fillRect(0, y + 12, 256, 6);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createGreenTurfTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#14532D';
    ctx.fillRect(0, 0, 256, 256);
    const greens = ['#166534', '#15803D', '#052E16', '#22C55E', '#16A34A'];
    for (let i = 0; i < 4200; i++) {
      ctx.fillStyle = greens[i % greens.length];
      const gx = (i * 73) % 256;
      const gy = (i * 139 + ((i >> 3) * 19)) % 256;
      ctx.fillRect(gx, gy, 2, 3);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createRoundMedallionTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(128, 128, 118, 0, Math.PI * 2);
    ctx.stroke();

    // Swooping navy arrow mark
    ctx.strokeStyle = '#0B1F44';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(58, 108);
    ctx.quadraticCurveTo(125, 134, 186, 72);
    ctx.stroke();
    ctx.fillStyle = '#0B1F44';
    ctx.beginPath();
    ctx.moveTo(194, 64);
    ctx.lineTo(170, 70);
    ctx.lineTo(186, 88);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 28px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('MalishaEdu', 128, 162);
    ctx.fillStyle = '#334155';
    ctx.font = '600 13px sans-serif';
    ctx.fillText('The Chinese Education Expert', 128, 184);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createLogoBackdropGridTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(0, 0, 512, 256);

    // Top 3 Royal Navy Service Header Boards
    const headers = ['Malisha Foundation', 'MalishaEdu · Admission Process', 'Belt & Road Center'];
    headers.forEach((hText, idx) => {
      const hx = idx * 170 + 4;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(hx, 4, 164, 24);
      ctx.fillStyle = '#0B1F44';
      ctx.font = 'bold 11px sans-serif';
      ctx.fillText(hText, hx + 8, 20);
      ctx.fillStyle = '#1E3A8A';
      ctx.fillRect(hx, 28, 164, 42);
      ctx.fillStyle = '#E2E8F0';
      for (let line = 0; line < 4; line++) {
        ctx.fillRect(hx + 8, 34 + line * 9, 130 - line * 12, 3);
      }
    });

    // Step-and-repeat tile grid (MalishaEdu, BRCC red flag, Malisha Foundation, EASY@LINK)
    const cols = 6;
    const rows = 4;
    const cw = 512 / cols;
    const ch = (256 - 78) / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const tx = c * cw;
        const ty = 78 + r * ch;
        ctx.strokeStyle = '#E2E8F0';
        ctx.lineWidth = 1;
        ctx.strokeRect(tx, ty, cw, ch);
        const kind = (r + c) % 4;
        if (kind === 0) {
          ctx.fillStyle = '#0B1F44';
          ctx.font = 'bold 10px sans-serif';
          ctx.fillText('MalishaEdu', tx + 8, ty + 25);
        } else if (kind === 1) {
          ctx.fillStyle = '#DC2626';
          ctx.fillRect(tx + 8, ty + 12, 20, 14);
          ctx.fillStyle = '#1E3A8A';
          ctx.font = 'bold 9px sans-serif';
          ctx.fillText('BRCC', tx + 32, ty + 23);
        } else if (kind === 2) {
          ctx.fillStyle = '#16A34A';
          ctx.beginPath();
          ctx.arc(tx + 15, ty + 20, 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#1E293B';
          ctx.font = 'bold 8.5px sans-serif';
          ctx.fillText('Foundation', tx + 25, ty + 23);
        } else {
          ctx.fillStyle = '#0284C7';
          ctx.font = 'bold 9.5px sans-serif';
          ctx.fillText('EASY@LINK', tx + 8, ty + 25);
        }
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createStudyInChinaTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(0, 0, 512, 320);

    // Subtle red Chinese hanging lanterns at top corners
    [85, 425, 455].forEach((lx) => {
      ctx.fillStyle = '#DC2626';
      ctx.beginPath();
      ctx.arc(lx, 42, 11, 0, Math.PI * 2);
      ctx.fill();
    });

    // Title
    ctx.fillStyle = '#0B1F44';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('STUDY IN CHINA', 256, 48);

    // Colorful Degree Pills Fan
    const pills = [
      { label: 'CHINESE LANGUAGE', color: '#DC2626' },
      { label: 'DIPLOMA', color: '#7C3AED' },
      { label: 'BACHELOR', color: '#1E3A8A' },
      { label: 'MBBS', color: '#3B82F6' },
      { label: 'MASTERS', color: '#D97706' },
      { label: 'PhD', color: '#65A30D' },
      { label: 'SUMMER CAMP', color: '#2563EB' },
    ];
    pills.forEach((p, i) => {
      const py = 80 + i * 26;
      const px = 68 + Math.abs(3 - i) * 14;
      ctx.fillStyle = p.color;
      ctx.fillRect(px, py, 165, 20);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(p.label, px + 82, py + 14);
    });

    // Right circular MalishaEdu badge
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(365, 168, 66, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#0B1F44';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('MalishaEdu', 365, 174);

    // Golden pagoda silhouette at bottom right
    ctx.fillStyle = '#D97706';
    [340, 390, 440].forEach((gx, idx) => {
      const h = 30 + idx * 14;
      ctx.fillRect(gx, 305 - h, 24, h);
      ctx.fillRect(gx - 6, 305 - h, 36, 5);
    });
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createWoodOneStopWallTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Rich warm teak wood-paneled bottom section ("kater dewal er motho")
    ctx.fillStyle = '#A1622D';
    ctx.fillRect(0, 86, 512, 234);
    for (let x = 0; x < 512; x += 6) {
      ctx.fillStyle = x % 12 === 0 ? 'rgba(69,26,3,0.12)' : 'rgba(255,215,170,0.06)';
      ctx.fillRect(x, 86, 3, 234);
    }
    // Vertical door panel seams + metallic lever handle
    ctx.fillStyle = '#5C3312';
    ctx.fillRect(156, 86, 4, 234);
    ctx.fillRect(320, 86, 4, 234);
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(298, 205, 12, 5);

    // Top White Strip + Deep Navy Header "MALISHA GROUP ONE-STOP SERVICE IN CHINA"
    ctx.fillStyle = '#1E3A8A';
    ctx.fillRect(12, 10, 488, 26);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('MALISHA GROUP ONE-STOP SERVICE IN CHINA', 256, 28);

    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(12, 36, 488, 46);
    for (let c = 0; c < 6; c++) {
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 1;
      ctx.strokeRect(18 + c * 80, 40, 74, 38);
      ctx.fillStyle = '#1E3A8A';
      ctx.fillRect(24 + c * 80, 45, 22, 8);
      ctx.fillStyle = '#475569';
      ctx.fillRect(24 + c * 80, 58, 56, 3);
      ctx.fillRect(24 + c * 80, 65, 44, 3);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createAuthLettersTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#991B1B';
    ctx.fillRect(0, 0, 512, 192);
    ctx.strokeStyle = '#FCA5A5';
    ctx.lineWidth = 3;
    ctx.strokeRect(4, 4, 504, 184);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Some of Our Authorization Letter', 256, 28);

    // 2x5 framed university authorization certificates
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 5; c++) {
        const cx = 20 + c * 96;
        const cy = 40 + r * 72;
        ctx.fillStyle = '#78350F';
        ctx.fillRect(cx, cy, 82, 62);
        ctx.fillStyle = '#FFFDF7';
        ctx.fillRect(cx + 5, cy + 5, 72, 52);
        ctx.fillStyle = '#DC2626';
        ctx.fillRect(cx + 12, cy + 12, 58, 5);
        ctx.fillStyle = '#64748B';
        ctx.fillRect(cx + 12, cy + 23, 52, 3);
        ctx.fillRect(cx + 12, cy + 30, 44, 3);
        ctx.fillRect(cx + 12, cy + 37, 50, 3);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createGrowthChartTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(0, 0, 512, 384);
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Growth of MalishaEdu', 256, 36);

    // Top Chart: Student
    ctx.fillStyle = '#334155';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('Student', 256, 62);
    const studHeights = [4, 6, 8, 12, 16, 56, 64, 72, 34, 28, 24, 52, 92];
    studHeights.forEach((h, i) => {
      ctx.fillStyle = i === studHeights.length - 1 ? '#84CC16' : '#1E3A8A';
      ctx.fillRect(46 + i * 33, 174 - h, 20, h);
    });
    ctx.strokeStyle = '#94A3B8';
    ctx.beginPath();
    ctx.moveTo(40, 174);
    ctx.lineTo(476, 174);
    ctx.stroke();

    // Bottom Chart: University
    ctx.fillStyle = '#334155';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('University', 256, 204);
    const univHeights = [4, 8, 12, 22, 32, 48, 66, 78, 70, 62, 66, 82, 96];
    univHeights.forEach((h, i) => {
      ctx.fillStyle = i === univHeights.length - 1 ? '#991B1B' : '#15803D';
      ctx.fillRect(46 + i * 33, 320 - h, 20, h);
    });
    ctx.beginPath();
    ctx.moveTo(40, 320);
    ctx.lineTo(476, 320);
    ctx.stroke();

    // Colorful architectural horizon along bottom
    const skylineColors = ['#1E3A8A', '#15803D', '#D97706', '#DC2626', '#0284C7'];
    for (let s = 0; s < 14; s++) {
      ctx.fillStyle = skylineColors[s % skylineColors.length];
      ctx.fillRect(36 + s * 32, 345 - (s % 3) * 7, 22, 24 + (s % 3) * 7);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createWelcomeStatsTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 288;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(0, 0, 512, 288);

    ctx.fillStyle = '#DC2626';
    ctx.font = 'bold 24px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('WELCOME · 欢迎光临', 256, 38);

    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText('To MalishaEdu | 玛里莎', 256, 76);

    ctx.fillStyle = '#334155';
    ctx.font = '600 18px sans-serif';
    ctx.fillText('The Chinese Education Expert', 256, 104);

    // 6 Royal Blue KPI Tiles
    const stats = [
      ['12+', 'YEARS EXP'],
      ['23K+', 'STUDENTS'],
      ['17+', 'BRANCHES'],
      ['210+', 'UNIVERSITIES'],
      ['86', 'COUNTRIES'],
      ['95+', 'TEAM MEMBERS'],
    ];
    stats.forEach(([num, lbl], idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const bx = 24 + col * 158;
      const by = 122 + row * 74;
      ctx.fillStyle = '#24478F';
      ctx.fillRect(bx, by, 146, 62);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 26px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(num, bx + 12, by + 34);
      ctx.font = 'bold 11px sans-serif';
      ctx.fillText(lbl, bx + 12, by + 51);
    });
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createArchBannerTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#DC2626';
    ctx.fillRect(0, 0, 512, 64);
    ctx.strokeStyle = '#FCA5A5';
    ctx.lineWidth = 3;
    ctx.strokeRect(3, 3, 506, 58);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('THE JOURNEY OF A THOUSAND MILES STARTS WITH A SINGLE STEP', 256, 38);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createReceptionFrontPlateTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 512, 256);
    grad.addColorStop(0, '#334E7B');
    grad.addColorStop(0.5, '#476594');
    grad.addColorStop(1, '#1E3A5F');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    // 4 silver mounting bolts
    ctx.fillStyle = '#E2E8F0';
    [
      [18, 18],
      [494, 18],
      [18, 238],
      [494, 238],
    ].forEach(([bx, by]) => {
      ctx.beginPath();
      ctx.arc(bx, by, 6, 0, Math.PI * 2);
      ctx.fill();
    });

    // Dark sculpted arrow emblem
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(155, 86);
    ctx.quadraticCurveTo(256, 128, 342, 52);
    ctx.stroke();

    ctx.fillStyle = '#0B172A';
    ctx.font = 'bold 54px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('MalishaEdu', 256, 178);
    ctx.font = '600 24px sans-serif';
    ctx.fillText('Let your dream come true', 256, 218);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createChineseScrollTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#A3A847';
    ctx.fillRect(0, 0, 128, 256);
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(16, 26, 96, 198);
    // Ink landscape brush wash
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.moveTo(22, 200);
    ctx.lineTo(52, 95);
    ctx.lineTo(84, 145);
    ctx.lineTo(106, 85);
    ctx.lineTo(106, 210);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(26, 40, 10, 44);
    ctx.fillStyle = '#DC2626';
    ctx.fillRect(28, 88, 7, 7);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createRedFuCircleTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 128, 128);
    ctx.fillStyle = '#DC2626';
    ctx.beginPath();
    ctx.arc(64, 64, 58, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FDE047';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = '#FDE047';
    ctx.font = 'bold 58px serif';
    ctx.textAlign = 'center';
    ctx.fillText('福', 64, 84);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createGroupPhotoStripTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(0, 0, 512, 64);
    const attire = ['#1E293B', '#334155', '#7F1D1D', '#1E3A8A', '#0F766E', '#475569'];
    for (let i = 0; i < 30; i++) {
      const x = 10 + i * 16.5;
      ctx.fillStyle = attire[i % attire.length];
      ctx.fillRect(x, 22, 11, 38);
      ctx.fillStyle = '#E5B88B';
      ctx.beginPath();
      ctx.arc(x + 5.5, 16, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createWalnutDeskTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#5B3B26';
    ctx.fillRect(0, 0, size, size);
    for (let y = 0; y < size; y += 3) {
      ctx.fillStyle = y % 9 === 0 ? 'rgba(38, 22, 12, 0.28)' : 'rgba(138, 92, 58, 0.14)';
      ctx.fillRect(0, y, size, 1.8);
    }
    for (let s = 0; s < 16; s++) {
      ctx.fillStyle = s % 2 === 0 ? 'rgba(32, 18, 10, 0.16)' : 'rgba(155, 106, 68, 0.1)';
      ctx.fillRect(0, s * 32 + (s % 3) * 4, size, 6);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createCalligraphyFrameTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#18181B';
    ctx.fillRect(0, 0, 256, 320);
    ctx.fillStyle = '#F3F4F6';
    ctx.fillRect(18, 20, 220, 280);
    ctx.strokeStyle = '#D1D5DB';
    ctx.lineWidth = 3;
    ctx.strokeRect(40, 44, 176, 232);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(46, 50, 164, 220);

    // Ornate circular silver-grey Islamic calligraphy medallion
    ctx.strokeStyle = '#9CA3AF';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(128, 160, 56, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#6B7280';
    ctx.font = 'bold 58px serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('الله', 128, 162);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createMustCheckPosterTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 360;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(0, 0, 256, 360);
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 2;
    ctx.strokeRect(2, 2, 252, 356);

    // Red circle badge "11"
    ctx.fillStyle = '#DC2626';
    ctx.beginPath();
    ctx.arc(218, 42, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('11', 218, 47);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#1E293B';
    ctx.font = 'bold 21px sans-serif';
    ctx.fillText('MUST CHECK', 20, 44);
    ctx.fillText('BEFORE', 20, 68);
    ctx.fillStyle = '#DC2626';
    ctx.fillText('SUBMIT', 20, 92);

    const items = [
      'Full Name',
      'Nationality',
      'Passport',
      'Sex',
      'Marital Status',
      'Date of Birth',
      'Place of Birth',
      'Home Address & Tel',
      'Highest Academic',
      'Document Check',
    ];
    items.forEach((lbl, idx) => {
      const ry = 122 + idx * 22;
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(18, ry + 6);
      ctx.lineTo(238, ry + 6);
      ctx.stroke();
      ctx.fillStyle = '#334155';
      ctx.font = '600 11px sans-serif';
      ctx.fillText(lbl, 22, ry);
      ctx.strokeStyle = '#94A3B8';
      ctx.strokeRect(222, ry - 9, 10, 10);
    });
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createWallRosterSheetTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 360;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(0, 0, 256, 360);
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 2;
    ctx.strokeRect(2, 2, 252, 356);

    ctx.fillStyle = '#EA580C';
    ctx.fillRect(14, 18, 228, 16);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 9px sans-serif';
    ctx.fillText('LIST / SCHEDULE REFERENCE', 20, 29);

    for (let r = 0; r < 24; r++) {
      const y = 42 + r * 12.5;
      ctx.fillStyle = r % 2 === 0 ? '#F1F5F9' : '#FFFFFF';
      ctx.fillRect(14, y, 228, 11);
      ctx.fillStyle = '#475569';
      ctx.fillRect(18, y + 4, 48, 3);
      ctx.fillRect(78, y + 4, 62, 3);
      ctx.fillRect(154, y + 4, 34, 3);
      ctx.fillRect(198, y + 4, 38, 3);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createPartexTissueTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(0, 0, 256, 256);

    // Colorful Partex curved wave ribbons
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(40, 220, 95, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0EA5E9';
    ctx.beginPath();
    ctx.arc(215, 210, 90, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#EC4899';
    ctx.beginPath();
    ctx.arc(235, 75, 55, 0, Math.PI * 2);
    ctx.fill();

    // Red PARTEX brand pill
    ctx.fillStyle = '#DC2626';
    ctx.fillRect(68, 72, 120, 36);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 22px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PARTEX', 128, 98);
    ctx.fillStyle = '#334155';
    ctx.font = 'italic 600 18px sans-serif';
    ctx.fillText('Clean', 128, 134);
    ctx.font = '600 14px sans-serif';
    ctx.fillText('Hand Towel', 128, 158);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createApplePenHolderTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#7DD3FC';
    ctx.fillRect(0, 0, 256, 256);

    // Repeated navy apple icons across cylinder wrap
    ctx.fillStyle = '#1E3A8A';
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 5; col++) {
        const ax = 24 + col * 48 + (row % 2) * 18;
        const ay = 32 + row * 56;
        ctx.beginPath();
        ctx.arc(ax, ay, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0369A1';
        ctx.fillRect(ax - 1, ay - 16, 3, 6);
        ctx.fillStyle = '#1E3A8A';
      }
    }

    // Small peach sticky note label ("PP-19")
    ctx.fillStyle = '#FDBA74';
    ctx.fillRect(102, 108, 52, 34);
    ctx.strokeStyle = '#9A3412';
    ctx.lineWidth = 2;
    ctx.strokeRect(102, 108, 52, 34);
    ctx.fillStyle = '#1E293B';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PP-19', 128, 130);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createMalishaMugTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(96, 56);
    ctx.quadraticCurveTo(128, 72, 160, 42);
    ctx.stroke();
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('MalishaEdu', 128, 86);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createTuhinMonitorScreenTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 288;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Browser / IDE outer dark frame
    ctx.fillStyle = '#111827';
    ctx.fillRect(0, 0, 512, 288);
    // Top browser tabs bar
    ctx.fillStyle = '#1F2937';
    ctx.fillRect(0, 0, 512, 20);
    // Left dark IDE chat panel
    ctx.fillStyle = '#161B26';
    ctx.fillRect(0, 20, 128, 248);
    ctx.fillStyle = '#374151';
    ctx.fillRect(10, 34, 108, 22);
    ctx.fillRect(10, 68, 94, 16);
    ctx.fillRect(10, 96, 108, 36);
    ctx.fillRect(10, 146, 86, 14);
    // Main white Edu-Leave app viewport
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(132, 22, 376, 244);
    // Gold Edu-Leave badge & red notice banner
    ctx.fillStyle = '#B88928';
    ctx.fillRect(142, 30, 46, 12);
    ctx.fillStyle = '#B91C1C';
    ctx.fillRect(194, 48, 72, 12);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(194, 66, 300, 174);
    // Simulated 3D blue-floor office inside preview frame
    ctx.fillStyle = '#93C5FD';
    ctx.fillRect(216, 118, 256, 102);
    ctx.fillStyle = '#1E3A8A';
    ctx.fillRect(236, 152, 46, 28);
    ctx.fillRect(318, 152, 46, 28);
    ctx.fillRect(398, 152, 46, 28);
    // Windows 11 taskbar at bottom
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(0, 268, 512, 20);
    ctx.fillStyle = '#2563EB';
    ctx.fillRect(210, 273, 10, 10);
    ctx.fillStyle = '#0EA5E9';
    ctx.fillRect(226, 273, 10, 10);
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(242, 273, 10, 10);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export const LiveOffice3DScene: React.FC<LiveOffice3DSceneProps> = ({
  employees,
  requests,
  records,
  currentEmployee,
  branchName = 'Mohakhali Branch',
  ipNodes,
  focusedStationRequest,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const roomLabelRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const staffLabelRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const cctvLabelRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const khataLabelRef = useRef<HTMLDivElement | null>(null);
  const khataTextRef = useRef<HTMLSpanElement | null>(null);
  const fingerLabelRef = useRef<HTMLDivElement | null>(null);
  const fingerTextRef = useRef<HTMLSpanElement | null>(null);

  const [activePreset, setActivePreset] = useState<OfficeCameraPresetId>('overview');
  const [selectedPersonId, setSelectedPersonId] = useState<string | null>(null);
  const [selectedStationId, setSelectedStationId] = useState<string | null>(null);
  const [selectedCctvId, setSelectedCctvId] = useState<string | null>(null);
  const [hoveredStationId, setHoveredStationId] = useState<string | null>(null);
  const [povMode, setPovMode] = useState<ViewPovMode>('overview');
  const [povFollowing, setPovFollowing] = useState(true);
  const [showDirectory, setShowDirectory] = useState(false);
  const [personSearch, setPersonSearch] = useState('');
  const [dockCollapsed, setDockCollapsed] = useState(true);
  const [scheduleMode, setScheduleMode] = useState<OfficeScheduleMode>('live');
  const [dhakaClock, setDhakaClock] = useState(() => getDhakaClockInfo());
  const [phaseReplaySeed, setPhaseReplaySeed] = useState(0);
  const [ovijitRoundNonce, setOvijitRoundNonce] = useState(0);
  const [liveDirectoryStatus, setLiveDirectoryStatus] = useState<
    Record<string, LivePersonRuntimeStatus>
  >({});

  useEffect(() => {
    const id = window.setInterval(() => {
      setDhakaClock(getDhakaClockInfo());
    }, 5000);
    return () => window.clearInterval(id);
  }, []);

  const resolvedPhase: ResolvedOfficePhase =
    scheduleMode === 'live' ? dhakaClock.autoPhase : scheduleMode;
  const isClosingActive = resolvedPhase === 'closing';
  const isPrayerActive = resolvedPhase === 'prayer';
  const isLunchActive = resolvedPhase === 'lunch';
  const isKhalaCookingNow =
    resolvedPhase === 'active' &&
    (scheduleMode === 'live' ? dhakaClock.isKhalaCooking : true);

  const stations = useMemo(
    () => resolveDeskStations(employees, requests, records),
    [employees, requests, records]
  );

  const ipByStationMap = useMemo(() => {
    const map = new Map<string, OfficeIpNode>();
    if (ipNodes) {
      ipNodes.forEach((n) => {
        if (n.stationId) {
          map.set(n.stationId, n);
        }
      });
    }
    return map;
  }, [ipNodes]);

  const directoryEntries = useMemo<DirectoryPersonEntry[]>(() => {
    const list: DirectoryPersonEntry[] = [];
    stations.forEach((st) => {
      if (st.isOpenDesk || st.patrolRoaming) return;
      const mappedIp = ipByStationMap.get(st.id);
      const displayName =
        mappedIp && mappedIp.officerName.trim()
          ? mappedIp.officerName.trim()
          : st.displayLabel;
      list.push({
        id: st.id,
        name: displayName,
        role: st.employee?.title || st.roleOverride || 'Officer',
        baseRoom: st.roomLabel,
        floorLevel: st.floorLevel === 'lower' ? 'lower' : 'upper',
        stationId: st.id,
        isTeamLead: st.isTeamLead,
        isFemale: st.isFemale,
        isOnLeave: st.liveStatus === 'on_leave',
        ipLabel: mappedIp ? mappedIp.ip.replace('192.168.2.', '.') : undefined,
        ipOnline: mappedIp ? mappedIp.status === 'online' : undefined,
      });
    });
    list.push(
      {
        id: 'actor-ovijit',
        name: 'Ovijit',
        role: 'Office Sohayok',
        baseRoom: 'Video Editor / Lounge',
        floorLevel: 'lower',
      },
      {
        id: 'actor-khala',
        name: 'Khala',
        role: 'Kitchen Chef',
        baseRoom: 'Kitchen',
        floorLevel: 'lower',
        isFemale: true,
      }
    );
    return list;
  }, [stations, ipByStationMap]);

  const selectedPersonEntry = useMemo(
    () => directoryEntries.find((p) => p.id === selectedPersonId) || null,
    [directoryEntries, selectedPersonId]
  );

  const selectedCctvSpec = useMemo(
    () => CCTV_CAMERAS.find((c) => c.id === selectedCctvId) || null,
    [selectedCctvId]
  );

  const selectedStation = useMemo(
    () => stations.find((s) => s.id === selectedStationId) || null,
    [stations, selectedStationId]
  );

  const liveStats = useMemo(() => {
    const itNamed = stations.filter(
      (s) =>
        !s.isOpenDesk &&
        (s.roomId === 'it-room-1' || s.roomId === 'it-room-2' || s.roomId === 'it-room-3')
    );
    const active = itNamed.filter((s) => s.liveStatus !== 'on_leave').length;
    const onLeave = itNamed.filter((s) => s.liveStatus === 'on_leave').length;
    return { total: itNamed.length, active, onLeave };
  }, [stations]);

  // Refs synced to Three.js render loop so React state never tears down WebGL
  const stationsRef = useRef<ResolvedDeskStation[]>(stations);
  stationsRef.current = stations;
  const directoryEntriesRef = useRef<DirectoryPersonEntry[]>(directoryEntries);
  directoryEntriesRef.current = directoryEntries;
  const ipByStationRef = useRef<Map<string, OfficeIpNode>>(ipByStationMap);
  ipByStationRef.current = ipByStationMap;
  const currentEmpIdRef = useRef<string>(currentEmployee.id);
  currentEmpIdRef.current = currentEmployee.id;
  const selectedIdRef = useRef<string | null>(selectedStationId);
  selectedIdRef.current = selectedStationId;
  const selectedPersonIdRef = useRef<string | null>(selectedPersonId);
  selectedPersonIdRef.current = selectedPersonId;
  const selectedCctvIdRef = useRef<string | null>(selectedCctvId);
  selectedCctvIdRef.current = selectedCctvId;
  const povModeRef = useRef<ViewPovMode>(povMode);
  povModeRef.current = povMode;
  const povFollowingRef = useRef<boolean>(povFollowing);
  povFollowingRef.current = povFollowing;
  const hoveredIdRef = useRef<string | null>(hoveredStationId);
  hoveredIdRef.current = hoveredStationId;
  const resolvedPhaseRef = useRef<ResolvedOfficePhase>(resolvedPhase);
  resolvedPhaseRef.current = resolvedPhase;
  const khalaCookingRef = useRef<boolean>(isKhalaCookingNow);
  khalaCookingRef.current = isKhalaCookingNow;
  const phaseReplaySeedRef = useRef<number>(phaseReplaySeed);
  phaseReplaySeedRef.current = phaseReplaySeed;
  const ovijitRoundNonceRef = useRef<number>(ovijitRoundNonce);
  ovijitRoundNonceRef.current = ovijitRoundNonce;
  const liveDirectoryRef = useRef<Record<string, LivePersonRuntimeStatus>>({});
  const actorCameraTargetRef = useRef<
    Record<
      string,
      {
        eyeX: number;
        eyeY: number;
        eyeZ: number;
        fwdX: number;
        fwdZ: number;
        lookX: number;
        lookY: number;
        lookZ: number;
        roomOrbitX: number;
        roomOrbitY: number;
        roomOrbitZ: number;
      }
    >
  >({});
  const eyeFovRef = useRef<number>(74);
  const eyeSnapNonceRef = useRef<number>(0);
  const cctvFovRef = useRef<number>(74);
  const cctvSnapNonceRef = useRef<number>(0);

  // Periodically sync throttled runtime status for Side Directory UI (4Hz, zero WebGL overhead)
  useEffect(() => {
    const id = window.setInterval(() => {
      const next = liveDirectoryRef.current;
      if (Object.keys(next).length > 0) {
        setLiveDirectoryStatus({ ...next });
      }
    }, 280);
    return () => window.clearInterval(id);
  }, []);

  // Imperative camera transition trigger stored in ref
  const cameraGoalRef = useRef<{
    active: boolean;
    pos: [number, number, number];
    target: [number, number, number];
  }>({
    active: false,
    pos: OFFICE_CAMERA_PRESETS[0].position,
    target: OFFICE_CAMERA_PRESETS[0].target,
  });

  const handleSelectPreset = (presetId: OfficeCameraPresetId) => {
    setActivePreset(presetId);
    setSelectedStationId(null);
    setSelectedPersonId(null);
    setSelectedCctvId(null);
    setPovMode('overview');
    setPovFollowing(false);
    const found = OFFICE_CAMERA_PRESETS.find((p) => p.id === presetId) || OFFICE_CAMERA_PRESETS[0];
    cameraGoalRef.current = {
      active: true,
      pos: found.position,
      target: found.target,
    };
  };

  const handleSelectCctv = (cctvId: string) => {
    const camSpec = CCTV_CAMERAS.find((c) => c.id === cctvId);
    if (!camSpec) return;
    setSelectedCctvId(camSpec.id);
    setSelectedPersonId(null);
    setSelectedStationId(null);
    setPovMode('cctv');
    setPovFollowing(false);
    cctvFovRef.current = camSpec.fov;
    cctvSnapNonceRef.current += 1;
    cameraGoalRef.current.active = false;
  };

  const handleStepCctv = (dir: -1 | 1) => {
    const curIdx = selectedCctvId ? CCTV_CAMERAS.findIndex((c) => c.id === selectedCctvId) : 0;
    const nextIdx = (curIdx + dir + CCTV_CAMERAS.length) % CCTV_CAMERAS.length;
    handleSelectCctv(CCTV_CAMERAS[nextIdx].id);
  };

  const handleSelectDirectoryPerson = (
    entry: DirectoryPersonEntry,
    requestedPov: ViewPovMode = 'eye'
  ) => {
    setSelectedCctvId(null);
    setSelectedPersonId(entry.id);
    setSelectedStationId(entry.stationId || null);
    setPovMode(requestedPov);
    setPovFollowing(true);

    if (requestedPov === 'eye') {
      eyeFovRef.current = 74;
      eyeSnapNonceRef.current += 1;
    }

    const anchor = actorCameraTargetRef.current[entry.id];
    if (anchor) {
      if (requestedPov === 'eye') {
        const fx = anchor.fwdX || 0;
        const fz = anchor.fwdZ || -1;
        // Stationary inside eye head point (0.025m orbit sphere around eye) so 360-deg rotation never clips walls
        cameraGoalRef.current = {
          active: true,
          pos: [anchor.eyeX - fx * 0.025, anchor.eyeY, anchor.eyeZ - fz * 0.025],
          target: [anchor.eyeX, anchor.eyeY - 0.004, anchor.eyeZ],
        };
      } else {
        cameraGoalRef.current = {
          active: true,
          pos: [anchor.roomOrbitX, anchor.roomOrbitY, anchor.roomOrbitZ],
          target: [anchor.eyeX, Math.max(0.55, anchor.eyeY - 0.35), anchor.eyeZ],
        };
      }
      return;
    }

    if (entry.stationId) {
      const foundStation = stations.find((s) => s.id === entry.stationId);
      if (foundStation) {
        const stationBaseY = foundStation.floorLevel === 'lower' ? 0 : UPPER_Y;
        const seatX = foundStation.deskX + Math.sin(foundStation.facingYaw) * 0.53;
        const seatZ = foundStation.deskZ + Math.cos(foundStation.facingYaw) * 0.53;
        const fwdX = -Math.sin(foundStation.facingYaw);
        const fwdZ = -Math.cos(foundStation.facingYaw);
        cameraGoalRef.current =
          requestedPov === 'eye'
            ? {
                active: true,
                pos: [seatX - fwdX * 0.025, stationBaseY + 1.09, seatZ - fwdZ * 0.025],
                target: [seatX, stationBaseY + 1.086, seatZ],
              }
            : {
                active: true,
                pos: [
                  foundStation.deskX + Math.sin(foundStation.facingYaw) * 2.1 + 0.5,
                  stationBaseY + 2.25,
                  foundStation.deskZ + Math.cos(foundStation.facingYaw) * 2.1 + 0.5,
                ],
                target: [foundStation.deskX, stationBaseY + 0.72, foundStation.deskZ],
              };
      }
    }
  };

  const handleFocusStation = (station: ResolvedDeskStation) => {
    setSelectedCctvId(null);
    const matchedEntry = directoryEntries.find((d) => d.stationId === station.id);
    if (matchedEntry) {
      handleSelectDirectoryPerson(matchedEntry, 'eye');
      return;
    }
    setSelectedStationId(station.id);
    setSelectedPersonId(null);
    setPovMode('room');
    setPovFollowing(false);

    const stationBaseY = station.floorLevel === 'lower' ? 0 : UPPER_Y;
    const camDist = 2.6;
    const camHeight = stationBaseY + 2.35;
    const offsetX = Math.sin(station.facingYaw) * camDist * 0.8 + 0.65;
    const offsetZ = Math.cos(station.facingYaw) * camDist * 0.8 + 0.75;
    cameraGoalRef.current = {
      active: true,
      pos: [station.deskX + offsetX, camHeight, station.deskZ + offsetZ],
      target: [station.deskX, stationBaseY + 0.72, station.deskZ],
    };
  };

  useEffect(() => {
    if (!focusedStationRequest) return;
    const targetStation = stationsRef.current.find(
      (s) => s.id === focusedStationRequest.stationId
    );
    if (targetStation) {
      handleFocusStation(targetStation);
    }
  }, [focusedStationRequest]);

  // Initialize Three.js Digital Twin Scene once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const disposables: Array<{ dispose: () => void }> = [];
    const track = <T extends { dispose: () => void }>(item: T): T => {
      disposables.push(item);
      return item;
    };

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf4f6f9);
    scene.fog = new THREE.Fog(0xf4f6f9, 28, 52);

    const width = container.clientWidth || 960;
    const height = container.clientHeight || 520;

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.08, 90);
    camera.position.set(...OFFICE_CAMERA_PRESETS[0].position);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy() || 1);

    // Studio reflection environment
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();
    disposables.push(envTarget);

    // OrbitControls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...OFFICE_CAMERA_PRESETS[0].target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.065;
    controls.minDistance = 2.6;
    controls.maxDistance = 30;
    controls.maxPolarAngle = Math.PI * 0.455;
    controls.minPolarAngle = 0.18;
    controls.update();

    const onControlStart = () => {
      cameraGoalRef.current.active = false;
      if (povModeRef.current === 'eye') {
        const pid = selectedPersonIdRef.current;
        const anc = pid ? actorCameraTargetRef.current[pid] : undefined;
        if (anc) {
          // Lock pivot onto eye point immediately so 360-deg look stays stationary inside own room
          const offset = camera.position.clone().sub(controls.target);
          if (offset.lengthSq() < 1e-6) {
            offset.set(-(anc.fwdX || 0), 0, -(anc.fwdZ || -1));
          }
          offset.normalize().multiplyScalar(0.025);
          controls.target.set(anc.eyeX, anc.eyeY, anc.eyeZ);
          camera.position.copy(controls.target).add(offset);
          controls.update();
        }
        return;
      }
      if (povModeRef.current === 'cctv') {
        const cid = selectedCctvIdRef.current;
        const cSpec = cid ? CCTV_CAMERAS.find((c) => c.id === cid) : undefined;
        if (cSpec) {
          const offset = camera.position.clone().sub(controls.target);
          if (offset.lengthSq() < 1e-6) {
            offset.set(0, 0.25, 0.25);
          }
          offset.normalize().multiplyScalar(0.025);
          controls.target.set(...cSpec.lensPos);
          camera.position.copy(controls.target).add(offset);
          controls.update();
        }
        return;
      }
      povFollowingRef.current = false;
      setPovFollowing(false);
    };
    controls.addEventListener('start', onControlStart);

    const handleEyeWheelZoom = (e: WheelEvent) => {
      if (povModeRef.current === 'eye') {
        e.preventDefault();
        eyeFovRef.current = THREE.MathUtils.clamp(
          eyeFovRef.current + Math.sign(e.deltaY) * 4,
          46,
          88
        );
      } else if (povModeRef.current === 'cctv') {
        e.preventDefault();
        cctvFovRef.current = THREE.MathUtils.clamp(
          cctvFovRef.current + Math.sign(e.deltaY) * 4,
          38,
          88
        );
      }
    };
    renderer.domElement.addEventListener('wheel', handleEyeWheelZoom, { passive: false });

    // Warm/Cool Architectural Lighting Rig (1 Shadow-Casting Key Light)
    const hemiLight = new THREE.HemisphereLight(0xf8fafc, 0xcbd5e1, 0.78);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff6e9, 1.75);
    keyLight.position.set(11, 20, 14);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 48;
    keyLight.shadow.camera.left = -16;
    keyLight.shadow.camera.right = 16;
    keyLight.shadow.camera.top = 14;
    keyLight.shadow.camera.bottom = -14;
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.normalBias = 0.025;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xdbeafe, 0.55);
    fillLight.position.set(-14, 12, -10);
    scene.add(fillLight);

    // Subtle localized warm ceiling pools over IT Rooms 1/2/3, Marketing & Video Editor (turn OFF at 4:15 PM)
    const officeCeilingLights: THREE.PointLight[] = [];
    [
      [-6.5, UPPER_Y + 2.9, -5.9],
      [-0.3, UPPER_Y + 2.9, -7.4],
      [6.0, UPPER_Y + 2.9, -6.8],
      [-10.8, 2.2, 1.125],
      [8.2, 2.2, 2.9],
    ].forEach(([lx, ly, lz]) => {
      const roomLight = new THREE.PointLight(0xfffbeb, 1.8, 10.5, 1.5);
      roomLight.position.set(lx, ly, lz);
      scene.add(roomLight);
      officeCeilingLights.push(roomLight);
    });

    // Evening lamp at Reception Khata & green biometric pulse light at Main Exit Door
    const receptionNightLight = new THREE.PointLight(0xfde68a, 0.0, 6.5, 1.5);
    receptionNightLight.position.set(-5.25, 2.1, -2.05);
    scene.add(receptionNightLight);

    const fingerPulseLight = new THREE.PointLight(0x34d399, 0.0, 4.2, 1.6);
    fingerPulseLight.position.set(-8.8, 1.35, -2.55);
    scene.add(fingerPulseLight);

    // Procedural PBR Textures
    const mainTileTex = track(createProceduralTileTexture('#ECEFF4', '#DCE2EC', 6, 6, maxAnisotropy));
    const marbleTileTex = track(createMarbleFloorTexture(maxAnisotropy));
    const blueMadurTileTex = track(createBlueMadurTexture(maxAnisotropy, 3, 3, false));
    const blueMadurMatTex = track(createBlueMadurTexture(maxAnisotropy, 1, 1, true));
    const monitorScreenTex = track(createMonitorScreenTexture('#38BDF8', maxAnisotropy));
    const leadMonitorTex = track(createMonitorScreenTexture('#F59E0B', maxAnisotropy));

    // Shared Architectural Materials
    const mainFloorMat = track(
      new THREE.MeshStandardMaterial({ map: mainTileTex, roughness: 0.72, metalness: 0.04 })
    );
    const marbleFloorMat = track(
      new THREE.MeshStandardMaterial({
        map: marbleTileTex,
        roughness: 0.22,
        metalness: 0.08,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );
    const blueMadurMat = track(
      new THREE.MeshStandardMaterial({
        map: blueMadurTileTex,
        roughness: 0.86,
        metalness: 0.02,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );
    const blueMadurFramedMat = track(
      new THREE.MeshStandardMaterial({
        map: blueMadurMatTex,
        roughness: 0.86,
        metalness: 0.02,
      })
    );
    const wallMat = track(
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.82, metalness: 0.04 })
    );
    const wallCapMat = track(
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.55 })
    );
    const glassMat = track(
      new THREE.MeshPhysicalMaterial({
        color: 0xdbeafe,
        transparent: true,
        opacity: 0.28,
        roughness: 0.08,
        metalness: 0.1,
        depthWrite: false,
      })
    );
    const deskTopMat = track(
      new THREE.MeshStandardMaterial({ color: 0xd6bfa3, roughness: 0.56, metalness: 0.05 })
    );
    const execDeskMat = track(
      new THREE.MeshStandardMaterial({ color: 0x7c5338, roughness: 0.48, metalness: 0.08 })
    );
    const metalFrameMat = track(
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.38, metalness: 0.78 })
    );
    const aluminumMat = track(
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.26, metalness: 0.88 })
    );
    const fabricMat = track(
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.88, metalness: 0.04 })
    );
    const skinMat = track(
      new THREE.MeshStandardMaterial({ color: 0xefc39c, roughness: 0.65, metalness: 0.02 })
    );
    const pantsMat = track(
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.84, metalness: 0.04 })
    );
    const ceramicMat = track(
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2, metalness: 0.08 })
    );
    const screenMat = track(
      new THREE.MeshStandardMaterial({
        map: monitorScreenTex,
        emissiveMap: monitorScreenTex,
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 0.48,
        roughness: 0.22,
        metalness: 0.1,
      })
    );
    const leadScreenMat = track(
      new THREE.MeshStandardMaterial({
        map: leadMonitorTex,
        emissiveMap: leadMonitorTex,
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 0.52,
        roughness: 0.22,
        metalness: 0.1,
      })
    );
    const screenOffMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x05080f,
        roughness: 0.35,
        metalness: 0.25,
      })
    );

    // Base Ground Slab & Lower Floor Wings (-Z = North/Top, +Z = South/Bottom)
    const groundPlate = new THREE.Mesh(
      track(new THREE.BoxGeometry(36, 0.24, 30)),
      track(new THREE.MeshStandardMaterial({ color: 0xe8edf3, roughness: 0.9, metalness: 0.0 }))
    );
    groundPlate.position.set(0, -0.14, 0.2);
    groundPlate.receiveShadow = true;
    scene.add(groundPlate);

    const lowerMainFloor = new THREE.Mesh(track(new THREE.PlaneGeometry(18.8, 12.0)), mainFloorMat);
    lowerMainFloor.rotation.x = -Math.PI / 2;
    lowerMainFloor.position.set(0, 0, 3.2);
    lowerMainFloor.receiveShadow = true;
    scene.add(lowerMainFloor);

    // Outward West Wing Floor Extension (Marketing, Meeting & Washroom 2: X: -12.2..-9.4, Z: -1.35..+9.2)
    const marketingWingFloor = new THREE.Mesh(
      track(new THREE.PlaneGeometry(2.8, 10.55)),
      mainFloorMat
    );
    marketingWingFloor.rotation.x = -Math.PI / 2;
    marketingWingFloor.position.set(-10.8, 0.001, 3.925);
    marketingWingFloor.receiveShadow = true;
    scene.add(marketingWingFloor);

    // South Back Pocket Walkway + Kitchen South Wing (X: -1.4..+9.4, Z: +9.2..+10.8)
    const pocketKitchenFloor = new THREE.Mesh(
      track(new THREE.PlaneGeometry(10.8, 1.6)),
      mainFloorMat
    );
    pocketKitchenFloor.rotation.x = -Math.PI / 2;
    pocketKitchenFloor.position.set(4.0, 0.002, 10.0);
    pocketKitchenFloor.receiveShadow = true;
    scene.add(pocketKitchenFloor);

    // Raised Upper Duplex Slabs (+0.80m: Belkuni 1, IT 1, IT 2, Upper Terrace, Belkuni 2, IT 3, MD Sir)
    const addUpperSlab = (x: number, z: number, w: number, d: number, tileFloor = true) => {
      const slab = new THREE.Mesh(track(new THREE.BoxGeometry(w, UPPER_Y, d)), wallMat);
      slab.position.set(x, UPPER_Y / 2, z);
      slab.castShadow = true;
      slab.receiveShadow = true;
      scene.add(slab);
      if (tileFloor) {
        const top = new THREE.Mesh(
          track(new THREE.PlaneGeometry(w - 0.08, d - 0.08)),
          mainFloorMat
        );
        top.rotation.x = -Math.PI / 2;
        top.position.set(x, UPPER_Y + 0.004, z);
        top.receiveShadow = true;
        scene.add(top);
      }
    };

    addUpperSlab(-6.5, -9.8, 5.8, 1.6);   // Belkuni 1 (Top-Left)
    addUpperSlab(-6.5, -5.9, 5.8, 6.2);   // IT Room 1 + NW Washroom 1
    addUpperSlab(-0.3, -7.4, 6.6, 3.2);   // IT Room 2 (Compact U-Shape)
    // Upper part Mezzanine & Prayer Area split around recessed Siri Stairwell (X:+1.5..+3.0, Z:-1.6..+0.2)
    addUpperSlab(-0.3, -3.7, 6.6, 4.2);    // North Mezzanine (Z:-5.8..-1.6)
    addUpperSlab(-1.05, -0.7, 5.1, 1.8);   // South-West Mezzanine (X:-3.6..+1.5, Z:-1.6..+0.2)
    addUpperSlab(6.0, -10.1, 6.0, 1.6);    // Belkuni 2 (Top-Right)
    addUpperSlab(6.0, -4.55, 6.0, 9.5);    // IT Room 3 + MD Sir Room (equal width 6.0m)

    // Helper: Fitted Royal Blue Woven Madur Mat on any floor level
    const addBlueMadurMat = (x: number, y: number, z: number, w: number, d: number) => {
      const mat = new THREE.Mesh(
        track(new THREE.BoxGeometry(w, 0.016, d)),
        blueMadurFramedMat
      );
      mat.position.set(x, y + 0.01, z);
      mat.receiveShadow = true;
      scene.add(mat);
    };

    // Helper: Polished Marble Stone Floor for IT Room 1, IT Room 3, Ovijit Room & Kitchen
    const addMarbleStoneFloor = (x: number, y: number, z: number, w: number, d: number) => {
      const tile = new THREE.Mesh(track(new THREE.PlaneGeometry(w, d)), marbleFloorMat);
      tile.rotation.x = -Math.PI / 2;
      tile.position.set(x, y + 0.008, z);
      tile.receiveShadow = true;
      scene.add(tile);
    };

    // Marble Stone Floors (No Blue Carpet) in IT Room 1, IT Room 3, Ovijit Room & Kitchen
    addMarbleStoneFloor(-6.5, UPPER_Y, -6.6, 5.64, 4.66); // IT Room 1
    addMarbleStoneFloor(-5.38, UPPER_Y, -3.5, 3.44, 1.28); // IT Room 1 Vestibule
    addMarbleStoneFloor(6.0, UPPER_Y, -6.8, 5.84, 4.84);  // IT Room 3
    addMarbleStoneFloor(0.4, 0, 7.4, 3.44, 3.44);        // Ovijit Room
    addMarbleStoneFloor(5.8, 0, 8.2, 7.04, 5.04);        // Kitchen (Ranna Ghor)

    // Royal Blue Madur Laid Across Remaining Rooms
    addBlueMadurMat(-0.3, UPPER_Y, -7.4, 6.1, 2.85);    // IT Room 2
    addBlueMadurMat(6.0, UPPER_Y, -2.05, 5.55, 4.05);   // MD Sir Room
    addBlueMadurMat(-0.3, UPPER_Y, -3.65, 6.0, 3.85);   // Upper part Mezzanine (North)
    addBlueMadurMat(-1.0, UPPER_Y, -0.92, 4.6, 1.62);   // Upper part Mezzanine (South-West beside stairs)
    addBlueMadurMat(-10.8, 0, 1.125, 2.45, 4.55);       // Marketing Room (Outward West Wing)
    addBlueMadurMat(-10.0, 0, 5.25, 3.95, 2.95);        // Meeting Room (Outward West Wing)
    addBlueMadurMat(-6.45, 0, 6.45, 2.45, 5.1);         // Lower Hall West Alcove (Outside Meeting/Washroom)
    addBlueMadurMat(-3.2, 0, 7.4, 3.2, 3.2);            // Store Room
    addBlueMadurMat(8.2, 0, 2.9, 2.05, 5.0);            // Video Editor Room
    addBlueMadurMat(-0.4, 0, 2.75, 12.4, 5.1);          // Lower part Hall
    addBlueMadurMat(-6.7, 0, -1.9, 4.8, 1.45);          // Main Door & Reception Foyer

    // Blue Woven Namaz / Prayer Carpet centered in Upper Part (-0.35, -2.92)
    const prayerTex = track(createPrayerCarpetTexture(maxAnisotropy));
    const prayerMat = track(
      new THREE.MeshStandardMaterial({ map: prayerTex, roughness: 0.88, metalness: 0.02 })
    );
    const prayerCarpet = new THREE.Mesh(track(new THREE.BoxGeometry(3.8, 0.022, 2.3)), prayerMat);
    prayerCarpet.position.set(-0.35, UPPER_Y + 0.025, -2.92);
    prayerCarpet.receiveShadow = true;
    scene.add(prayerCarpet);

    // Helper: Add Architectural Cutaway Wall Segment with top trim cap
    const addWall = (
      x: number,
      z: number,
      w: number,
      d: number,
      h = 1.65,
      isGlassCorridor = false,
      baseY = 0
    ) => {
      const grp = new THREE.Group();
      if (isGlassCorridor) {
        const kneeWall = new THREE.Mesh(track(new THREE.BoxGeometry(w, 0.62, d)), wallMat);
        kneeWall.position.set(x, baseY + 0.31, z);
        kneeWall.castShadow = true;
        kneeWall.receiveShadow = true;
        grp.add(kneeWall);

        const glassH = h - 0.68;
        const glassPane = new THREE.Mesh(
          track(new THREE.BoxGeometry(Math.max(0.03, w * 0.99), glassH, Math.max(0.03, d * 0.35))),
          glassMat
        );
        glassPane.position.set(x, baseY + 0.62 + glassH / 2, z);
        grp.add(glassPane);

        const topRail = new THREE.Mesh(track(new THREE.BoxGeometry(w, 0.06, d)), wallCapMat);
        topRail.position.set(x, baseY + h - 0.03, z);
        grp.add(topRail);
      } else {
        const wall = new THREE.Mesh(track(new THREE.BoxGeometry(w, h, d)), wallMat);
        wall.position.set(x, baseY + h / 2, z);
        wall.castShadow = true;
        wall.receiveShadow = true;
        grp.add(wall);

        const cap = new THREE.Mesh(
          track(new THREE.BoxGeometry(w + 0.01, 0.05, d + 0.01)),
          wallCapMat
        );
        cap.position.set(x, baseY + h + 0.025, z);
        grp.add(cap);
      }
      scene.add(grp);
    };

    // --- COMPLETE ARCHITECTURAL WALLS MATCHING COMPACT FLOOR PLAN ---
    // 1) North Outer Walls, Windows & Two Balconies (Belkuni 1 & Belkuni 2)
    // IT1 North Wall at Z=-9.0 with Belkuni-1 door gap X:-7.2..-6.1
    addWall(-8.3, -9.0, 2.2, 0.16, 1.72, false, UPPER_Y);
    addWall(-4.85, -9.0, 2.5, 0.16, 1.72, false, UPPER_Y);
    // IT2 North Exterior Wall at Z=-9.0 with panoramic "window" (X: -1.6..+1.0)
    addWall(-2.6, -9.0, 2.0, 0.16, 1.72, false, UPPER_Y);
    addWall(-0.3, -9.0, 2.6, 0.16, 1.72, true, UPPER_Y);  // IT2 North Window
    addWall(2.0, -9.0, 2.0, 0.16, 1.72, false, UPPER_Y);
    // IT3 North Wall at Z=-9.3 with Belkuni-2 door gap X:+5.45..+6.55
    addWall(4.225, -9.3, 2.45, 0.16, 1.72, false, UPPER_Y);
    addWall(7.775, -9.3, 2.45, 0.16, 1.72, false, UPPER_Y);

    // 2) West Perimeter Wall: IT1 (X=-9.4), Main Door gap (Z:-2.75..-1.45), Outward Marketing/Meeting/Washroom 2 West (X=-12.2)
    addWall(-9.4, -7.175, 0.16, 3.65, 1.72, false, UPPER_Y);
    addWall(-9.4, -4.9, 0.16, 0.9, 1.72, true, UPPER_Y);   // IT1 West Window beside Soumik
    addWall(-9.4, -3.6, 0.16, 1.7, 1.72, false, UPPER_Y);
    // Main Door opening at X=-9.4, Z:-2.75..-1.45 (Lower Level Y=0)
    addWall(-12.2, 3.925, 0.16, 10.55, 1.72, false, 0);  // Outward West Wing outer wall

    // 3) East Perimeter Walls
    addWall(9.0, -4.55, 0.16, 9.5, 1.72, false, UPPER_Y); // IT3 + MD Sir East (X=+9.0)
    addWall(9.2, 0.2, 0.4, 0.14, 1.65, false, 0);         // Step from MD Sir East to Video Editor
    addWall(9.4, 5.5, 0.16, 10.6, 1.72, false, 0);        // Video Editor & Kitchen East (X=+9.4)

    // 4) South Perimeter Walls (Washroom 2 + Lower Alcove, Store, Ovijit Room, Pocket & Kitchen)
    addWall(-8.6, 9.2, 7.2, 0.16, 1.72, false, 0);  // Washroom 2 South + Lower Alcove (X:-12.2..-5.0)
    addWall(-3.2, 9.2, 3.6, 0.16, 1.72, false, 0);  // Store Room South
    addWall(-0.4, 9.2, 2.0, 0.16, 1.65, false, 0);  // Ovijit Room South West
    addWall(1.95, 9.2, 0.5, 0.16, 1.65, false, 0);  // Ovijit Room South East (door at X:+0.6..+1.7)
    addWall(-1.4, 10.0, 0.14, 1.6, 1.45, false, 0); // South Pocket Enclosure West
    addWall(4.0, 10.8, 10.8, 0.16, 1.65, false, 0); // South Pocket + Kitchen South

    // 5) Upper Room Partitions (IT1, Washroom 1, E-Waste Hardware Storage, IT2, IT3, MD Sir Room)
    // IT1 East Wall at X=-3.6 with East Door right below Esrafil at Z:-5.35..-4.25
    addWall(-3.6, -7.175, 0.14, 3.65, 1.7, false, UPPER_Y);
    addWall(-3.6, -3.525, 0.14, 1.45, 1.7, false, UPPER_Y);
    // Bottom strip inside IT1 (Z:-4.2..-2.8): Washroom (X:-9.4..-6.0), Vestibule + Washroom Door (X:-6.0..-4.75), Broken PC Storage ("khali jaiga", X:-4.75..-3.6)
    addWall(-7.7, -4.2, 3.4, 0.14, 1.65, false, UPPER_Y);  // Washroom North wall
    addWall(-4.175, -4.2, 1.15, 0.14, 1.65, false, UPPER_Y); // Khali jaiga storage North wall
    // Washroom East wall at X=-6.0 with Washroom Door opening at Z:-3.95..-3.15
    addWall(-6.0, -4.075, 0.14, 0.25, 1.65, false, UPPER_Y);
    addWall(-6.0, -2.975, 0.14, 0.35, 1.65, false, UPPER_Y);
    // Partition nib separating Vestibule & Broken Hardware Storage at X=-4.75 (open door gap Z:-4.05..-3.25)
    addWall(-4.75, -3.025, 0.14, 0.45, 1.65, false, UPPER_Y);
    // IT1 South Wall at Z=-2.8: Completely SOLID wall across X:-9.4..-3.6 (no stairs/doorway)
    addWall(-6.5, -2.8, 5.8, 0.14, 1.7 + UPPER_Y, false, 0);
    // Solid dividing wall behind Reception along Upper Terrace West edge (X=-3.6, Z:-2.8..+0.2)
    addWall(-3.6, -1.3, 0.14, 3.0, 1.7 + UPPER_Y, false, 0);

    // MAIN EXIT / ENTRANCE DOOR Vestibule right below Washroom 1 (X:-9.4..-7.2, Z:-2.75..-1.35, Y=0)
    const doorStep = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.45, 0.06, 1.24)),
      track(new THREE.MeshStandardMaterial({ color: 0xc49635, roughness: 0.4, metalness: 0.35 }))
    );
    doorStep.position.set(-9.58, 0.03, -2.08);
    scene.add(doorStep);

    const teakWoodMat = track(
      new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.52, metalness: 0.06 })
    );
    const teakTrimMat = track(
      new THREE.MeshStandardMaterial({ color: 0x5c3a1a, roughness: 0.56, metalness: 0.08 })
    );
    const mainDoorLintel = new THREE.Mesh(track(new THREE.BoxGeometry(0.2, 0.16, 1.32)), teakTrimMat);
    mainDoorLintel.position.set(-9.4, 1.74, -2.08);
    scene.add(mainDoorLintel);
    const exitSignMesh = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.05, 0.16, 0.34)),
      track(
        new THREE.MeshStandardMaterial({
          color: 0x10b981,
          emissive: new THREE.Color(0x22c55e),
          emissiveIntensity: 0.95,
          roughness: 0.25,
        })
      )
    );
    exitSignMesh.position.set(-9.3, 1.9, -2.08);
    scene.add(exitSignMesh);

    [
      { hingeZ: -2.68, spanZ: 0.58, angle: 0.25 },
      { hingeZ: -1.48, spanZ: -0.58, angle: -1.18 },
    ].forEach((leaf) => {
      const dGrp = new THREE.Group();
      dGrp.position.set(-9.4, 0, leaf.hingeZ);
      dGrp.rotation.y = leaf.angle;
      const panel = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 1.66, 0.56)), teakWoodMat);
      panel.position.set(0, 0.83, leaf.spanZ / 2);
      panel.castShadow = true;
      dGrp.add(panel);
      [0.45, 1.15].forEach((cy) => {
        const carve = new THREE.Mesh(
          track(new THREE.BoxGeometry(0.075, 0.34, 0.34)),
          teakTrimMat
        );
        carve.position.set(0, cy, leaf.spanZ / 2);
        carve.rotation.x = Math.PI / 4;
        dGrp.add(carve);
      });
      scene.add(dGrp);
    });

    // IT Room 2 South Glass Wall (Z = -5.8, door gap X:-0.9..+0.3)
    addWall(-2.25, -5.8, 2.7, 0.14, 1.65, true, UPPER_Y);
    addWall(1.65, -5.8, 2.7, 0.14, 1.65, true, UPPER_Y);

    // IT Room 3 & MD Sir Room Partitions (West wall X=+3.0; MD Sir door at Z:-2.65..-1.65 clear of recessed stairs)
    addWall(6.0, -4.3, 6.0, 0.14, 1.68, false, UPPER_Y);
    addWall(3.0, -7.4, 0.14, 3.8, 1.68, true, UPPER_Y);
    addWall(3.0, -4.4, 0.14, 0.2, 1.68, true, UPPER_Y);
    addWall(3.0, -3.475, 0.14, 1.65, 1.68, true, UPPER_Y);
    addWall(3.0, -0.725, 0.14, 1.85, 1.68, true, UPPER_Y);
    addWall(6.0, 0.2, 6.0, 0.16, 1.68 + UPPER_Y, false, 0);

    // 6) Lower Outward West Wing Partitions (Marketing X:-12.2..-9.4, Meeting & Washroom 2 X:-12.2..-7.8)
    addWall(-10.8, -1.35, 2.8, 0.14, 1.68, false, 0); // Marketing North Wall (outside Main Door)
    // Marketing East Glass Wall at X=-9.4 (door at Z:+2.15..+3.25)
    addWall(-9.4, 0.365, 0.14, 3.57, 1.65, true, 0);
    addWall(-9.4, 3.425, 0.14, 0.35, 1.65, true, 0);
    // Marketing <-> Meeting & Meeting North divider at Z=+3.6 (X:-12.2..-7.8)
    addWall(-10.0, 3.6, 4.4, 0.14, 1.65, false, 0);
    // Meeting <-> Washroom 2 divider at Z=+6.9 (X:-12.2..-7.8)
    addWall(-10.0, 6.9, 4.4, 0.14, 1.65, false, 0);
    // Meeting & Washroom 2 East Wall at X=-7.8 (Meeting door Z:+4.5..+5.6, Washroom 2 door Z:+7.55..+8.55)
    addWall(-7.8, 4.05, 0.14, 0.9, 1.65, false, 0);
    addWall(-7.8, 6.575, 0.14, 1.95, 1.65, false, 0);
    addWall(-7.8, 8.875, 0.14, 0.65, 1.65, false, 0);

    // 7) Lower Bottom Rooms: Store Room, Ovijit Room & Enlarged Kitchen (Z=+5.6..+10.8)
    // Store Room North Wall at Z=+5.6 (door at X:-3.7..-2.5)
    addWall(-4.35, 5.6, 1.3, 0.14, 1.65, false, 0);
    addWall(-1.95, 5.6, 1.1, 0.14, 1.65, false, 0);
    // Store Room <-> Ovijit Room divider at X=-1.4
    addWall(-1.4, 7.4, 0.14, 3.6, 1.65, false, 0);
    // Ovijit Room North Wall at Z=+5.6 (solid — door is on South wall leading to Kitchen pocket)
    addWall(0.4, 5.6, 3.6, 0.14, 1.65, false, 0);
    // Divider between Ovijit Room & Kitchen at X=+2.2 with "kitchen inside pocket door" at Z:+9.5..+10.5
    addWall(2.2, 7.55, 0.14, 3.9, 1.65, false, 0);
    addWall(2.2, 10.65, 0.14, 0.3, 1.65, false, 0);
    // Kitchen North Wall at Z=+5.6 with wide main door at X:+4.5..+5.8
    addWall(3.35, 5.6, 2.3, 0.14, 1.65, false, 0);
    addWall(7.6, 5.6, 3.6, 0.14, 1.65, false, 0);

    // Procedural Textures for Photo-Accurate Interiors
    const stripedGlassTex = track(createStripedFrostedGlassTexture(maxAnisotropy));
    const stripedGlassMat = track(
      new THREE.MeshPhysicalMaterial({
        map: stripedGlassTex,
        transparent: true,
        opacity: 0.9,
        roughness: 0.18,
        metalness: 0.08,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const turfWallTex = track(createGreenTurfTexture(maxAnisotropy));
    const roundLogoTex = track(createRoundMedallionTexture(maxAnisotropy));
    const logoBackdropTex = track(createLogoBackdropGridTexture(maxAnisotropy));
    const studyInChinaTex = track(createStudyInChinaTexture(maxAnisotropy));
    const woodOneStopTex = track(createWoodOneStopWallTexture(maxAnisotropy));
    const authLettersTex = track(createAuthLettersTexture(maxAnisotropy));
    const growthChartTex = track(createGrowthChartTexture(maxAnisotropy));
    const welcomeStatsTex = track(createWelcomeStatsTexture(maxAnisotropy));
    const archBannerTex = track(createArchBannerTexture(maxAnisotropy));
    const recFrontPlateTex = track(createReceptionFrontPlateTexture(maxAnisotropy));
    const scrollTex = track(createChineseScrollTexture(maxAnisotropy));
    const redFuTex = track(createRedFuCircleTexture(maxAnisotropy));
    const groupPhotoTex = track(createGroupPhotoStripTexture(maxAnisotropy));

    // --- VIDEO EDITOR ROOM (East Lower: X=+7.0..+9.4, Z:+0.2..+5.6) ---
    // West partition along X=+7.0:
    // 1) South half wood-paneled "MALISHA GROUP ONE-STOP SERVICE IN CHINA" (Z: +2.6..+5.6)
    addWall(7.0, 4.1, 0.14, 3.0, 1.72, false, 0);
    const woodOneStopPanel = new THREE.Mesh(
      track(new THREE.PlaneGeometry(2.9, 1.65)),
      track(new THREE.MeshStandardMaterial({ map: woodOneStopTex, roughness: 0.55 }))
    );
    woodOneStopPanel.rotation.y = -Math.PI / 2;
    woodOneStopPanel.position.set(6.91, 0.88, 4.1);
    scene.add(woodOneStopPanel);

    // 2) Horizontal-striped frosted glass partition & open sliding door (Z: +0.2..+2.6)
    const vidBaseRail = new THREE.Mesh(track(new THREE.BoxGeometry(0.1, 0.08, 1.25)), aluminumMat);
    vidBaseRail.position.set(7.0, 0.04, 2.025);
    scene.add(vidBaseRail);
    const vidGlassWall = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.035, 1.56, 1.22)),
      stripedGlassMat
    );
    vidGlassWall.position.set(7.0, 0.84, 2.025);
    scene.add(vidGlassWall);
    const vidTopRail = new THREE.Mesh(track(new THREE.BoxGeometry(0.11, 0.07, 2.4)), aluminumMat);
    vidTopRail.position.set(7.0, 1.64, 1.4);
    scene.add(vidTopRail);
    [0.24, 1.38, 2.6].forEach((mz) => {
      const mPost = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 1.66, 0.06)), aluminumMat);
      mPost.position.set(7.0, 0.83, mz);
      scene.add(mPost);
    });
    const vidOpenDoorLeaf = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.035, 1.56, 0.65)),
      stripedGlassMat
    );
    vidOpenDoorLeaf.position.set(6.94, 0.84, 1.72);
    scene.add(vidOpenDoorLeaf);

    const authBoard = new THREE.Mesh(
      track(new THREE.PlaneGeometry(2.35, 0.52)),
      track(new THREE.MeshStandardMaterial({ map: authLettersTex, roughness: 0.42 }))
    );
    authBoard.rotation.y = -Math.PI / 2;
    authBoard.position.set(6.92, 1.94, 1.4);
    scene.add(authBoard);

    // Tall wooden wardrobe inside South end of Video Editor Room
    const vidWardrobe = new THREE.Mesh(track(new THREE.BoxGeometry(0.6, 1.52, 0.8)), teakWoodMat);
    vidWardrobe.position.set(8.95, 0.76, 5.05);
    vidWardrobe.castShadow = true;
    scene.add(vidWardrobe);

    // Emerald Turf Corner Accent & MalishaEdu Medallion on North end of Video Editor
    const turfBacking = new THREE.Mesh(
      track(new THREE.BoxGeometry(1.55, 1.62, 0.06)),
      track(new THREE.MeshStandardMaterial({ map: turfWallTex, roughness: 0.92 }))
    );
    turfBacking.position.set(8.2, 0.84, 0.34);
    scene.add(turfBacking);
    const logoMedallion = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.35, 0.35, 0.04, 28)),
      track(
        new THREE.MeshStandardMaterial({
          map: roundLogoTex,
          emissive: new THREE.Color(0xffffff),
          emissiveIntensity: 0.18,
          roughness: 0.25,
        })
      )
    );
    logoMedallion.rotation.x = Math.PI / 2;
    logoMedallion.position.set(8.2, 1.12, 0.39);
    scene.add(logoMedallion);

    // Feature Brand Murals on Lower Ovijit/Store North Wall (facing Main Hall & Sofa, clear of Store door)
    const studyMural = new THREE.Mesh(
      track(new THREE.PlaneGeometry(2.2, 1.15)),
      track(new THREE.MeshStandardMaterial({ map: studyInChinaTex, roughness: 0.38 }))
    );
    studyMural.rotation.y = Math.PI;
    studyMural.position.set(0.95, 1.05, 5.51);
    scene.add(studyMural);

    const brandBackdrop = new THREE.Mesh(
      track(new THREE.PlaneGeometry(2.2, 1.24)),
      track(new THREE.MeshStandardMaterial({ map: logoBackdropTex, roughness: 0.34 }))
    );
    brandBackdrop.rotation.y = Math.PI;
    brandBackdrop.position.set(-1.35, 0.94, 5.51);
    scene.add(brandBackdrop);

    // RED ARCH BANNER PRINT MATERIAL & HANGING LANTERNS BY MAIN DOOR
    const redArchMat = track(
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.42, metalness: 0.08 })
    );

    // Hanging Red Chinese Lanterns near Main Door Entrance
    const lanternGoldMat = track(
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.3, metalness: 0.75 })
    );
    const addRedLantern = (lx: number, ly: number, lz: number) => {
      const lGrp = new THREE.Group();
      lGrp.position.set(lx, ly, lz);
      const cord = new THREE.Mesh(track(new THREE.CylinderGeometry(0.008, 0.008, 0.2, 6)), redArchMat);
      cord.position.y = 0.18;
      lGrp.add(cord);
      const body = new THREE.Mesh(track(new THREE.BoxGeometry(0.2, 0.26, 0.2)), redArchMat);
      body.castShadow = true;
      lGrp.add(body);
      const topCap = new THREE.Mesh(track(new THREE.BoxGeometry(0.22, 0.03, 0.22)), lanternGoldMat);
      topCap.position.y = 0.135;
      lGrp.add(topCap);
      const tassel = new THREE.Mesh(track(new THREE.CylinderGeometry(0.012, 0.025, 0.22, 8)), redArchMat);
      tassel.position.y = -0.22;
      lGrp.add(tassel);
      scene.add(lGrp);
    };
    addRedLantern(-9.15, 1.52, -2.52);
    addRedLantern(-9.15, 1.52, -1.55);

    // RECEPTION TABLE IN FORMER STAIR SPACE (-5.25, 0, -2.05) FACING MAIN DOOR (-X) + RED KHATA + LIME CHAIR
    const whiteDeskMat = track(
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45, metalness: 0.05 })
    );
    const recCounter = new THREE.Mesh(track(new THREE.BoxGeometry(0.56, 1.0, 1.42)), whiteDeskMat);
    recCounter.position.set(-5.25, 0.5, -2.05);
    recCounter.castShadow = true;
    recCounter.receiveShadow = true;
    scene.add(recCounter);
    const recCounterTop = new THREE.Mesh(track(new THREE.BoxGeometry(0.64, 0.055, 1.48)), whiteDeskMat);
    recCounterTop.position.set(-5.25, 1.028, -2.05);
    scene.add(recCounterTop);
    const recSideWing = new THREE.Mesh(track(new THREE.BoxGeometry(0.54, 0.86, 0.42)), whiteDeskMat);
    recSideWing.position.set(-5.0, 0.43, -1.25);
    scene.add(recSideWing);
    const sugBox = new THREE.Mesh(track(new THREE.BoxGeometry(0.26, 0.26, 0.26)), whiteDeskMat);
    sugBox.position.set(-5.0, 0.99, -1.25);
    sugBox.castShadow = true;
    scene.add(sugBox);
    const sugSlot = new THREE.Mesh(track(new THREE.BoxGeometry(0.03, 0.015, 0.14)), metalFrameMat);
    sugSlot.position.set(-5.0, 1.125, -1.25);
    scene.add(sugSlot);

    const recPlate = new THREE.Mesh(
      track(new THREE.PlaneGeometry(1.2, 0.6)),
      track(
        new THREE.MeshStandardMaterial({
          map: recFrontPlateTex,
          roughness: 0.35,
          metalness: 0.42,
        })
      )
    );
    recPlate.rotation.y = -Math.PI / 2;
    recPlate.position.set(-5.54, 0.56, -2.05);
    scene.add(recPlate);

    const limeChairMat = track(
      new THREE.MeshStandardMaterial({ color: 0x84cc16, roughness: 0.42, metalness: 0.06 })
    );
    const limeChairGrp = new THREE.Group();
    limeChairGrp.position.set(-4.65, 0, -2.05);
    limeChairGrp.rotation.y = Math.PI / 2;
    [
      [-0.17, -0.17],
      [0.17, -0.17],
      [-0.17, 0.17],
      [0.17, 0.17],
    ].forEach(([lx, lz]) => {
      const cLeg = new THREE.Mesh(track(new THREE.CylinderGeometry(0.02, 0.015, 0.42, 8)), teakWoodMat);
      cLeg.position.set(lx, 0.21, lz);
      limeChairGrp.add(cLeg);
    });
    const limeSeat = new THREE.Mesh(track(new THREE.BoxGeometry(0.42, 0.055, 0.42)), limeChairMat);
    limeSeat.position.set(0, 0.44, 0);
    limeSeat.castShadow = true;
    limeChairGrp.add(limeSeat);
    const limeBack = new THREE.Mesh(track(new THREE.BoxGeometry(0.4, 0.42, 0.05)), limeChairMat);
    limeBack.position.set(0, 0.68, 0.18);
    limeBack.castShadow = true;
    limeChairGrp.add(limeBack);
    scene.add(limeChairGrp);

    // Reception Attendance Sign-Out Register ("Red Khata") on Counter (-5.25, 1.07, -1.85)
    const khataGrp = new THREE.Group();
    khataGrp.position.set(-5.25, 1.07, -1.85);
    khataGrp.rotation.y = Math.PI / 2;
    const khataCover = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.42, 0.022, 0.3)),
      track(new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.58 }))
    );
    khataGrp.add(khataCover);
    const khataPageTex = track(createKhataPageTexture(maxAnisotropy));
    const khataPageMat = track(
      new THREE.MeshStandardMaterial({ map: khataPageTex, roughness: 0.78 })
    );
    [-0.098, 0.098].forEach((px, pIdx) => {
      const page = new THREE.Mesh(track(new THREE.BoxGeometry(0.185, 0.012, 0.27)), khataPageMat);
      page.position.set(px, 0.014, 0);
      page.rotation.z = pIdx === 0 ? 0.04 : -0.04;
      khataGrp.add(page);
    });
    const khataPen = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.008, 0.008, 0.16, 8)),
      track(new THREE.MeshStandardMaterial({ color: 0xd4a024, roughness: 0.3, metalness: 0.7 }))
    );
    khataPen.rotation.z = Math.PI / 2;
    khataPen.rotation.y = 0.45;
    khataPen.position.set(0.1, 0.028, 0.03);
    khataGrp.add(khataPen);
    scene.add(khataGrp);
    const khataLabelWorldPos = new THREE.Vector3(-5.25, 1.48, -1.85);

    // "WELCOME To MalishaEdu" + Printed Red Gate Arch Frame on Solid Wall Behind Reception (-3.69 facing -X Main Door)
    const welcomeBoard = new THREE.Mesh(
      track(new THREE.PlaneGeometry(2.14, 1.16)),
      track(new THREE.MeshStandardMaterial({ map: welcomeStatsTex, roughness: 0.35 }))
    );
    welcomeBoard.rotation.y = -Math.PI / 2;
    welcomeBoard.position.set(-3.69, 1.08, -1.02);
    scene.add(welcomeBoard);

    // Printed Red Entrance Gate Mural framing & topping the Welcome Board on Reception Back Wall
    [-2.14, 0.1].forEach((az) => {
      const pillarPrint = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.024, 1.72, 0.1)),
        redArchMat
      );
      pillarPrint.position.set(-3.685, 1.24, az);
      scene.add(pillarPrint);
    });
    const archWallBacking = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.024, 0.38, 2.34)),
      redArchMat
    );
    archWallBacking.position.set(-3.685, 1.94, -1.02);
    scene.add(archWallBacking);
    const archWallBannerPrint = new THREE.Mesh(
      track(new THREE.PlaneGeometry(2.26, 0.31)),
      track(new THREE.MeshStandardMaterial({ map: archBannerTex, roughness: 0.35 }))
    );
    archWallBannerPrint.rotation.y = -Math.PI / 2;
    archWallBannerPrint.position.set(-3.7, 1.94, -1.02);
    scene.add(archWallBannerPrint);

    const growthChartMesh = new THREE.Mesh(
      track(new THREE.PlaneGeometry(1.9, 1.42)),
      track(new THREE.MeshStandardMaterial({ map: growthChartTex, roughness: 0.35 }))
    );
    growthChartMesh.position.set(-7.9, 1.05, -2.7);
    scene.add(growthChartMesh);

    // 3 Standing Flags Behind Reception Desk against Solid Back Wall
    [
      { x: -4.06, z: -2.62, flagHex: 0x006a4e, discHex: 0xf42a41 },
      { x: -4.06, z: -2.42, flagHex: 0xde2910, discHex: 0xfde047 },
      { x: -4.06, z: -2.22, flagHex: 0xf8fafc, discHex: 0x1e3a8a },
    ].forEach((fl) => {
      const fBase = new THREE.Mesh(track(new THREE.CylinderGeometry(0.095, 0.115, 0.05, 12)), teakWoodMat);
      fBase.position.set(fl.x, 0.025, fl.z);
      scene.add(fBase);
      const pole = new THREE.Mesh(track(new THREE.CylinderGeometry(0.013, 0.013, 1.48, 8)), aluminumMat);
      pole.position.set(fl.x, 0.76, fl.z);
      scene.add(pole);
      const finial = new THREE.Mesh(track(new THREE.SphereGeometry(0.026, 8, 8)), lanternGoldMat);
      finial.position.set(fl.x, 1.52, fl.z);
      scene.add(finial);
      const cloth = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.038, 0.66, 0.28)),
        track(new THREE.MeshStandardMaterial({ color: fl.flagHex, roughness: 0.78 }))
      );
      cloth.position.set(fl.x - 0.05, 1.08, fl.z + 0.08);
      cloth.rotation.y = -0.35;
      scene.add(cloth);
      const emblem = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.072, 0.072, 0.044, 12)),
        track(new THREE.MeshStandardMaterial({ color: fl.discHex, roughness: 0.7 }))
      );
      emblem.rotation.z = Math.PI / 2;
      emblem.rotation.y = -0.35;
      emblem.position.set(fl.x - 0.05, 1.1, fl.z + 0.08);
      scene.add(emblem);
    });

    // Wall-Mounted Biometric Fingerprint Attendance Machine Right Beside Main Exit Door (-9.28, 1.15, -2.72)
    const fingerMachineGrp = new THREE.Group();
    fingerMachineGrp.position.set(-9.28, 1.15, -2.72);
    const fmBody = new THREE.Mesh(track(new THREE.BoxGeometry(0.17, 0.26, 0.08)), metalFrameMat);
    fmBody.castShadow = true;
    fingerMachineGrp.add(fmBody);

    const fmScreenTex = track(createBiometricScreenTexture(maxAnisotropy));
    const fmScreen = new THREE.Mesh(
      track(new THREE.PlaneGeometry(0.12, 0.095)),
      track(
        new THREE.MeshStandardMaterial({
          map: fmScreenTex,
          emissiveMap: fmScreenTex,
          emissive: new THREE.Color(0x38bdf8),
          emissiveIntensity: 0.55,
          roughness: 0.25,
        })
      )
    );
    fmScreen.position.set(0, 0.055, 0.042);
    fingerMachineGrp.add(fmScreen);

    const fingerPadMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: new THREE.Color(0x10b981),
        emissiveIntensity: 0.8,
        roughness: 0.2,
      })
    );
    const fingerPad = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.06, 0.065, 0.025)),
      fingerPadMat
    );
    fingerPad.position.set(0, -0.055, 0.042);
    fingerMachineGrp.add(fingerPad);
    scene.add(fingerMachineGrp);
    const fingerLabelWorldPos = new THREE.Vector3(-9.0, 1.65, -2.62);

    // Upper Mezzanine Tempered Glass Railing along South Edge (Z=+0.2, X:-3.6..+1.5) leaving X:+1.5..+3.0 for Siri Stairs
    const railGlassSouth = new THREE.Mesh(
      track(new THREE.BoxGeometry(5.1, 0.72, 0.04)),
      glassMat
    );
    railGlassSouth.position.set(-1.05, UPPER_Y + 0.36, 0.18);
    scene.add(railGlassSouth);

    const railCapSouth = new THREE.Mesh(
      track(new THREE.BoxGeometry(5.14, 0.045, 0.065)),
      aluminumMat
    );
    railCapSouth.position.set(-1.05, UPPER_Y + 0.74, 0.18);
    scene.add(railCapSouth);

    const balconyPostGeo = track(new THREE.CylinderGeometry(0.024, 0.024, 0.74, 10));
    [-3.55, -2.3, -1.05, 0.2, 1.48].forEach((px) => {
      const post = new THREE.Mesh(balconyPostGeo, metalFrameMat);
      post.position.set(px, UPPER_Y + 0.37, 0.18);
      scene.add(post);
    });

    // 5-Step Wide Staircase ("siri") recessed INWARD into Upper Mezzanine beside MD Sir Room (X:+1.5..+2.95, Z:-1.6..+0.2)
    const stairGroup = new THREE.Group();
    const stairCenterX = 2.225;
    const stairWidthX = 1.42;
    const stairTopZ = -1.6;
    const stepRunZ = 0.36;
    const stepRiseY = 0.16;

    for (let s = 0; s < 5; s++) {
      const h = (s + 1) * stepRiseY;
      const sz = stairTopZ + (4 - s + 0.5) * stepRunZ;

      const riser = new THREE.Mesh(
        track(new THREE.BoxGeometry(stairWidthX, h - 0.03, stepRunZ)),
        wallMat
      );
      riser.position.set(stairCenterX, (h - 0.03) / 2, sz);
      riser.castShadow = true;
      riser.receiveShadow = true;
      stairGroup.add(riser);

      const tread = new THREE.Mesh(
        track(new THREE.BoxGeometry(stairWidthX + 0.02, 0.035, stepRunZ + 0.03)),
        deskTopMat
      );
      tread.position.set(stairCenterX, h - 0.015, sz + 0.012);
      tread.castShadow = true;
      tread.receiveShadow = true;
      stairGroup.add(tread);

      const nosing = new THREE.Mesh(
        track(new THREE.BoxGeometry(stairWidthX + 0.02, 0.012, 0.022)),
        metalFrameMat
      );
      nosing.position.set(stairCenterX, h + 0.002, sz + stepRunZ / 2 + 0.016);
      stairGroup.add(nosing);
    }

    const stairPostGeo = track(new THREE.CylinderGeometry(0.022, 0.022, 0.68, 10));
    const stairSlopeLen = Math.hypot(5 * stepRunZ, 5 * stepRiseY);
    const stairSlopePitch = Math.atan2(5 * stepRiseY, 5 * stepRunZ);

    [stairCenterX - stairWidthX / 2 + 0.04, stairCenterX + stairWidthX / 2 - 0.04].forEach(
      (sideX) => {
        [0, 2, 4].forEach((sIdx) => {
          const pz = stairTopZ + (4 - sIdx + 0.5) * stepRunZ;
          const py = (sIdx + 1) * stepRiseY + 0.34;
          const post = new THREE.Mesh(stairPostGeo, metalFrameMat);
          post.position.set(sideX, py, pz);
          stairGroup.add(post);
        });

        const handrail = new THREE.Mesh(
          track(new THREE.BoxGeometry(0.045, 0.04, stairSlopeLen + 0.1)),
          aluminumMat
        );
        handrail.position.set(sideX, 0.46 + 0.68, stairTopZ + 2.5 * stepRunZ);
        handrail.rotation.x = stairSlopePitch;
        stairGroup.add(handrail);
      }
    );

    // Upper Mezzanine Safety Glass Balustrade along West edge of recessed stairwell (X:+1.50, Z:-1.60..+0.20)
    const stairWestGuardGlass = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.04, 0.72, 1.82)),
      glassMat
    );
    stairWestGuardGlass.position.set(1.5, UPPER_Y + 0.36, -0.7);
    stairGroup.add(stairWestGuardGlass);

    const stairWestGuardCap = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.065, 0.045, 1.86)),
      aluminumMat
    );
    stairWestGuardCap.position.set(1.5, UPPER_Y + 0.74, -0.7);
    stairGroup.add(stairWestGuardCap);

    [-1.58, -0.7].forEach((pz) => {
      const gPost = new THREE.Mesh(balconyPostGeo, metalFrameMat);
      gPost.position.set(1.5, UPPER_Y + 0.37, pz);
      stairGroup.add(gPost);
    });

    // Striped Frosted Glass Stair Portal & Sliding Door flush at Lower Entrance (Z=+0.18, beside Cream Sofa)
    const stairPortalLintel = new THREE.Mesh(
      track(new THREE.BoxGeometry(1.52, 0.075, 0.1)),
      aluminumMat
    );
    stairPortalLintel.position.set(stairCenterX, 1.72, 0.18);
    stairGroup.add(stairPortalLintel);

    [1.5, 2.18, 2.95].forEach((px) => {
      const pFrame = new THREE.Mesh(track(new THREE.BoxGeometry(0.065, 1.74, 0.085)), aluminumMat);
      pFrame.position.set(px, 0.87, 0.18);
      stairGroup.add(pFrame);
    });

    const stairRightGlass = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.68, 1.66, 0.032)),
      stripedGlassMat
    );
    stairRightGlass.position.set(2.56, 0.85, 0.18);
    stairGroup.add(stairRightGlass);

    scene.add(stairGroup);

    // --- North Balconies: Belkuni 1 (Top-Left IT1) & Belkuni 2 (Top-Right IT3) Railings, Doors & AC Units ---
    const addBelkuniRailings = (xMin: number, xMax: number, zEdge: number, zRoomWall: number) => {
      const w = xMax - xMin;
      const cx = (xMin + xMax) / 2;
      const d = Math.abs(zRoomWall - zEdge);
      const cz = (zRoomWall + zEdge) / 2;

      const northGlass = new THREE.Mesh(track(new THREE.BoxGeometry(w, 0.72, 0.04)), glassMat);
      northGlass.position.set(cx, UPPER_Y + 0.36, zEdge);
      scene.add(northGlass);
      const northCap = new THREE.Mesh(
        track(new THREE.BoxGeometry(w + 0.04, 0.045, 0.065)),
        aluminumMat
      );
      northCap.position.set(cx, UPPER_Y + 0.74, zEdge);
      scene.add(northCap);

      [xMin, cx, xMax].forEach((bx) => {
        const bPost = new THREE.Mesh(balconyPostGeo, metalFrameMat);
        bPost.position.set(bx, UPPER_Y + 0.37, zEdge);
        scene.add(bPost);
      });

      [xMin + 0.02, xMax - 0.02].forEach((sx) => {
        const sGlass = new THREE.Mesh(track(new THREE.BoxGeometry(0.04, 0.72, d)), glassMat);
        sGlass.position.set(sx, UPPER_Y + 0.36, cz);
        scene.add(sGlass);
        const sCap = new THREE.Mesh(
          track(new THREE.BoxGeometry(0.065, 0.045, d + 0.02)),
          aluminumMat
        );
        sCap.position.set(sx, UPPER_Y + 0.74, cz);
        scene.add(sCap);
      });
    };

    addBelkuniRailings(-9.36, -3.64, -10.58, -9.0); // Belkuni 1
    addBelkuniRailings(3.04, 8.96, -10.88, -9.3);   // Belkuni 2

    // Hinged Glass Doors Opening Out to Belkuni 1 (X:-6.65, Z:-9.0) & Belkuni 2 (X:+6.0, Z:-9.3)
    [
      { doorX: -6.65, wallZ: -9.0 },
      { doorX: 6.0, wallZ: -9.3 },
    ].forEach(({ doorX, wallZ }) => {
      const sill = new THREE.Mesh(track(new THREE.BoxGeometry(1.1, 0.03, 0.18)), aluminumMat);
      sill.position.set(doorX, UPPER_Y + 0.015, wallZ);
      scene.add(sill);

      const leafGrp = new THREE.Group();
      leafGrp.position.set(doorX - 0.5, UPPER_Y, wallZ - 0.05);
      leafGrp.rotation.y = 0.65;
      const leafGlass = new THREE.Mesh(track(new THREE.BoxGeometry(0.95, 1.62, 0.045)), glassMat);
      leafGlass.position.set(0.475, 0.81, 0);
      leafGrp.add(leafGlass);
      const leafTrim = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.96, 0.05, 0.06)),
        metalFrameMat
      );
      leafTrim.position.set(0.475, 1.62, 0);
      leafGrp.add(leafTrim);
      scene.add(leafGrp);
    });

    // Split-AC Outdoor Condenser Fan Units on Both Balconies
    const acBodyMat = track(
      new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.42, metalness: 0.25 })
    );
    const acGrilleMat = track(
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5, metalness: 0.6 })
    );
    const acFanRotors: THREE.Group[] = [];

    const addAcOutdoorUnit = (x: number, z: number) => {
      const acGrp = new THREE.Group();
      acGrp.position.set(x, UPPER_Y, z);
      acGrp.rotation.y = Math.PI; // Fan faces North (-Z) outside balcony

      [-0.32, 0.32].forEach((fx) => {
        const foot = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 0.05, 0.34)), metalFrameMat);
        foot.position.set(fx, 0.025, 0);
        acGrp.add(foot);
      });

      const box = new THREE.Mesh(track(new THREE.BoxGeometry(0.88, 0.62, 0.34)), acBodyMat);
      box.position.set(0, 0.36, 0);
      box.castShadow = true;
      box.receiveShadow = true;
      acGrp.add(box);

      const lid = new THREE.Mesh(track(new THREE.BoxGeometry(0.91, 0.03, 0.37)), aluminumMat);
      lid.position.set(0, 0.68, 0);
      acGrp.add(lid);

      const shroud = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.24, 0.24, 0.03, 24)),
        acGrilleMat
      );
      shroud.rotation.x = Math.PI / 2;
      shroud.position.set(-0.1, 0.36, 0.165);
      acGrp.add(shroud);

      const rotor = new THREE.Group();
      rotor.position.set(-0.1, 0.36, 0.182);
      const hub = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.045, 0.045, 0.02, 12)),
        aluminumMat
      );
      hub.rotation.x = Math.PI / 2;
      rotor.add(hub);
      for (let b = 0; b < 3; b++) {
        const blade = new THREE.Mesh(
          track(new THREE.BoxGeometry(0.055, 0.19, 0.008)),
          aluminumMat
        );
        const ang = (b * Math.PI * 2) / 3;
        blade.position.set(Math.sin(ang) * 0.11, Math.cos(ang) * 0.11, 0);
        blade.rotation.z = -ang;
        rotor.add(blade);
      }
      acGrp.add(rotor);
      acFanRotors.push(rotor);

      [-0.12, 0, 0.12].forEach((gy) => {
        const slat = new THREE.Mesh(
          track(new THREE.BoxGeometry(0.42, 0.014, 0.012)),
          metalFrameMat
        );
        slat.position.set(-0.1, 0.36 + gy, 0.192);
        acGrp.add(slat);
      });

      const ctrlPanel = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.18, 0.42, 0.02)),
        aluminumMat
      );
      ctrlPanel.position.set(0.28, 0.36, 0.17);
      acGrp.add(ctrlPanel);

      const pipe = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.022, 0.022, 0.26, 8)),
        metalFrameMat
      );
      pipe.rotation.x = Math.PI / 2;
      pipe.position.set(0.32, 0.22, -0.25);
      acGrp.add(pipe);

      scene.add(acGrp);
    };

    addAcOutdoorUnit(-4.9, -9.38);
    addAcOutdoorUnit(-8.6, -9.38);
    addAcOutdoorUnit(4.0, -9.68);
    addAcOutdoorUnit(7.9, -9.68);

    // Lower Lounge Sofas:
    // 1) Cream/Beige 3-Seater ("sada sofa") directly beside Siri Staircase & MD Sir Room south wall
    // 2) Grey Cloth-Draped 3-Seater + Dark Smoked-Glass Coffee Table beside Brand Walls
    const creamSofaMat = track(
      new THREE.MeshStandardMaterial({ color: 0xdfd3be, roughness: 0.62, metalness: 0.04 })
    );
    const espressoTrimMat = track(
      new THREE.MeshStandardMaterial({ color: 0x2b211b, roughness: 0.54, metalness: 0.08 })
    );
    const greyClothMat = track(
      new THREE.MeshStandardMaterial({ color: 0x525a66, roughness: 0.92, metalness: 0.02 })
    );
    const smokedGlassMat = track(
      new THREE.MeshPhysicalMaterial({
        color: 0x0f172a,
        transparent: true,
        opacity: 0.72,
        roughness: 0.1,
        metalness: 0.2,
      })
    );
    const sofaPillowMat = track(
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.78, metalness: 0.05 })
    );
    const sofaCoralPillowMat = track(
      new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.78, metalness: 0.05 })
    );

    const addLoungeSofaSet = (
      x: number,
      z: number,
      yaw: number,
      variant: 'cream' | 'grey'
    ) => {
      const grp = new THREE.Group();
      grp.position.set(x, 0, z);
      grp.rotation.y = yaw;
      const bodyMat = variant === 'cream' ? creamSofaMat : greyClothMat;

      const base = new THREE.Mesh(track(new THREE.BoxGeometry(2.05, 0.24, 0.84)), bodyMat);
      base.position.set(0, 0.14, 0);
      base.castShadow = true;
      base.receiveShadow = true;
      grp.add(base);

      [-0.62, 0, 0.62].forEach((cx) => {
        const cushion = new THREE.Mesh(
          track(new THREE.BoxGeometry(0.62, 0.12, 0.72)),
          bodyMat
        );
        cushion.position.set(cx, 0.31, 0.03);
        cushion.castShadow = true;
        grp.add(cushion);
      });

      const back = new THREE.Mesh(track(new THREE.BoxGeometry(2.05, 0.5, 0.18)), bodyMat);
      back.position.set(0, 0.54, -0.33);
      back.castShadow = true;
      grp.add(back);

      [-0.96, 0.96].forEach((ax) => {
        const arm = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.38, 0.84)), bodyMat);
        arm.position.set(ax, 0.4, 0);
        arm.castShadow = true;
        grp.add(arm);
        if (variant === 'cream') {
          const woodTrim = new THREE.Mesh(
            track(new THREE.BoxGeometry(0.15, 0.12, 0.86)),
            espressoTrimMat
          );
          woodTrim.position.set(ax, 0.16, 0);
          grp.add(woodTrim);
        }
      });

      if (variant === 'grey') {
        const tableBase = new THREE.Mesh(track(new THREE.BoxGeometry(0.92, 0.34, 0.42)), metalFrameMat);
        tableBase.position.set(0, 0.17, 0.92);
        tableBase.castShadow = true;
        grp.add(tableBase);
        const glassTop = new THREE.Mesh(
          track(new THREE.BoxGeometry(1.06, 0.026, 0.54)),
          smokedGlassMat
        );
        glassTop.position.set(0, 0.355, 0.92);
        grp.add(glassTop);
      }

      scene.add(grp);
    };

    // Sofa 1: Cream 3-Seater ("sofa" in drawing) against MD Sir south wall beside Siri staircase (X:+5.05, Z:+0.78)
    addLoungeSofaSet(5.05, 0.78, 0, 'cream');

    // Tall White Standing Tower AC right beside Cream Sofa corner
    const towerAcGrp = new THREE.Group();
    towerAcGrp.position.set(6.5, 0, 0.65);
    const acChassis = new THREE.Mesh(track(new THREE.BoxGeometry(0.5, 1.62, 0.34)), whiteDeskMat);
    acChassis.position.y = 0.81;
    acChassis.castShadow = true;
    towerAcGrp.add(acChassis);
    const acTopVent = new THREE.Mesh(track(new THREE.BoxGeometry(0.42, 0.24, 0.03)), metalFrameMat);
    acTopVent.position.set(0, 1.4, 0.17);
    towerAcGrp.add(acTopVent);
    const acLedBar = new THREE.Mesh(track(new THREE.BoxGeometry(0.1, 0.24, 0.025)), metalFrameMat);
    acLedBar.position.set(0, 1.05, 0.17);
    towerAcGrp.add(acLedBar);
    const acLowerGrille = new THREE.Mesh(track(new THREE.BoxGeometry(0.42, 0.52, 0.025)), aluminumMat);
    acLowerGrille.position.set(0, 0.36, 0.17);
    towerAcGrp.add(acLowerGrille);
    scene.add(towerAcGrp);

    // Chinese Scroll + Red "福" Medallion + Panoramic Team Photo Strip above Cream Sofa
    const scrollMesh = new THREE.Mesh(
      track(new THREE.PlaneGeometry(0.32, 0.62)),
      track(new THREE.MeshStandardMaterial({ map: scrollTex, roughness: 0.65 }))
    );
    scrollMesh.position.set(4.85, 1.15, 0.3);
    scene.add(scrollMesh);
    const fuMedallion = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.14, 0.14, 0.02, 18)),
      track(new THREE.MeshStandardMaterial({ map: redFuTex, roughness: 0.45 }))
    );
    fuMedallion.rotation.x = Math.PI / 2;
    fuMedallion.position.set(5.45, 1.24, 0.3);
    scene.add(fuMedallion);
    const groupPhotoStrip = new THREE.Mesh(
      track(new THREE.PlaneGeometry(3.6, 0.32)),
      track(new THREE.MeshStandardMaterial({ map: groupPhotoTex, roughness: 0.5 }))
    );
    groupPhotoStrip.position.set(5.0, 1.88, 0.3);
    scene.add(groupPhotoStrip);

    // Sofa 2: Grey Cloth 3-Seater + Smoked Glass Table in Main Hall Lounge
    addLoungeSofaSet(1.05, 4.9, Math.PI, 'grey');

    // Interior Botanical Plants & Accent Helpers
    const terracottaPotMat = track(
      new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.7, metalness: 0.05 })
    );
    const leafMat1 = track(
      new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.65, metalness: 0.02 })
    );
    const leafMat2 = track(
      new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.62, metalness: 0.02 })
    );
    const plantTrunkMat = track(
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 })
    );

    const addPottedPlant = (x: number, y: number, z: number, scale = 1) => {
      const pGrp = new THREE.Group();
      pGrp.position.set(x, y, z);
      pGrp.scale.setScalar(scale);
      const pot = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.18, 0.13, 0.32, 14)),
        terracottaPotMat
      );
      pot.position.y = 0.16;
      pot.castShadow = true;
      pGrp.add(pot);
      const trunk = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.03, 0.04, 0.45, 8)),
        plantTrunkMat
      );
      trunk.position.y = 0.48;
      pGrp.add(trunk);
      [
        [0, 0.78, 0, 0.24],
        [-0.14, 0.68, 0.1, 0.18],
        [0.14, 0.7, -0.08, 0.18],
        [0.08, 0.62, 0.14, 0.16],
      ].forEach(([lx, ly, lz, r], i) => {
        const crown = new THREE.Mesh(
          track(new THREE.SphereGeometry(r, 12, 10)),
          i % 2 === 0 ? leafMat1 : leafMat2
        );
        crown.position.set(lx, ly, lz);
        crown.castShadow = true;
        pGrp.add(crown);
      });
      scene.add(pGrp);
    };

    const addWallAccentPanel = (
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      panelColorHex: number,
      ledHex?: number
    ) => {
      const pMat = track(
        new THREE.MeshStandardMaterial({ color: panelColorHex, roughness: 0.65, metalness: 0.06 })
      );
      const panel = new THREE.Mesh(track(new THREE.BoxGeometry(w, h, d)), pMat);
      panel.position.set(x, y, z);
      panel.receiveShadow = true;
      scene.add(panel);
      if (ledHex !== undefined) {
        const ledMat = track(
          new THREE.MeshStandardMaterial({
            color: ledHex,
            emissive: new THREE.Color(ledHex),
            emissiveIntensity: 0.85,
            roughness: 0.2,
          })
        );
        const isWideX = w > d;
        const led = new THREE.Mesh(
          track(
            new THREE.BoxGeometry(
              isWideX ? w * 0.92 : w + 0.015,
              0.035,
              isWideX ? d + 0.015 : d * 0.92
            )
          ),
          ledMat
        );
        led.position.set(x, y + h / 2 + 0.025, z);
        scene.add(led);
      }
    };

    const addFramedWallArt = (
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      canvasHex: number
    ) => {
      const frame = new THREE.Mesh(
        track(new THREE.BoxGeometry(w + 0.06, h + 0.06, d)),
        metalFrameMat
      );
      frame.position.set(x, y, z);
      scene.add(frame);
      const artMat = track(
        new THREE.MeshStandardMaterial({ color: canvasHex, roughness: 0.45, metalness: 0.05 })
      );
      const art = new THREE.Mesh(
        track(new THREE.BoxGeometry(w > d ? w : w + 0.01, h, d > w ? d : d + 0.01)),
        artMat
      );
      art.position.set(x, y, z);
      scene.add(art);
    };

    // 1. IT ROOM 1 Decor (North Wall between Belkuni Door & Mannan's Bench) + SW Washroom Door + SE Hardware E-Waste Alcove
    addWallAccentPanel(-5.25, UPPER_Y + 0.88, -8.88, 1.35, 1.12, 0.04, 0xf59e0b, 0xfbbf24);
    addFramedWallArt(-5.58, UPPER_Y + 1.05, -8.84, 0.48, 0.42, 0.03, 0x0ea5e9);
    addFramedWallArt(-4.92, UPPER_Y + 1.05, -8.84, 0.48, 0.42, 0.03, 0x10b981);
    addPottedPlant(-9.05, UPPER_Y, -8.72, 0.72);

    // Washroom 1 Wooden Door Leaf (opening at X=-6.0, Z:-3.95..-3.15)
    const wr1Door = new THREE.Mesh(track(new THREE.BoxGeometry(0.05, 1.56, 0.76)), teakWoodMat);
    wr1Door.position.set(-6.22, UPPER_Y + 0.78, -3.72);
    wr1Door.rotation.y = 0.65;
    scene.add(wr1Door);

    // IT1 SE "Khali Jaiga" Hardware E-Waste Corner (Stacked Broken Monitors, Keyboards & Mice)
    const eWasteRack = new THREE.Mesh(track(new THREE.BoxGeometry(0.85, 0.52, 0.92)), metalFrameMat);
    eWasteRack.position.set(-4.15, UPPER_Y + 0.26, -3.45);
    eWasteRack.castShadow = true;
    scene.add(eWasteRack);
    const brokenMon1 = new THREE.Mesh(track(new THREE.BoxGeometry(0.04, 0.32, 0.52)), screenOffMat);
    brokenMon1.position.set(-4.02, UPPER_Y + 0.7, -3.48);
    brokenMon1.rotation.y = 0.22;
    scene.add(brokenMon1);
    const brokenMon2 = new THREE.Mesh(track(new THREE.BoxGeometry(0.04, 0.28, 0.46)), screenOffMat);
    brokenMon2.position.set(-4.25, UPPER_Y + 0.66, -3.32);
    brokenMon2.rotation.y = -0.35;
    scene.add(brokenMon2);
    [0.54, 0.58, 0.62].forEach((ky, ki) => {
      const deadKb = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.018, 0.32)), metalFrameMat);
      deadKb.position.set(-4.38, UPPER_Y + ky, -3.65 + ki * 0.04);
      deadKb.rotation.y = 0.15 * (ki - 1);
      scene.add(deadKb);
    });
    [-3.75, -3.62, -3.22].forEach((mz, mi) => {
      const deadMouse = new THREE.Mesh(track(new THREE.BoxGeometry(0.055, 0.024, 0.09)), aluminumMat);
      deadMouse.position.set(-3.92 - mi * 0.04, UPPER_Y + 0.535, mz);
      scene.add(deadMouse);
    });

    // 2. IT ROOM 2 Decor (North-Center Compact U-Shape)
    addWallAccentPanel(-0.3, UPPER_Y + 0.88, -8.88, 2.4, 1.18, 0.04, 0x0284c7, 0x38bdf8);
    addFramedWallArt(-0.3, UPPER_Y + 1.05, -8.84, 0.85, 0.52, 0.03, 0xf97316);
    addPottedPlant(1.35, UPPER_Y, -6.15, 0.82);

    // 3. IT ROOM 3 Decor (North-East)
    addWallAccentPanel(8.89, UPPER_Y + 0.88, -6.8, 0.04, 1.18, 2.9, 0x059669, 0x34d399);
    addFramedWallArt(8.84, UPPER_Y + 1.05, -6.8, 0.03, 0.55, 0.85, 0xf59e0b);
    addPottedPlant(8.45, UPPER_Y, -8.75, 0.9);

    // 4. MD SIR ROOM (X:+3.0..+9.0, Z:-4.3..+0.2 — matched to image_0aa4a9fe.png)
    addWallAccentPanel(8.89, UPPER_Y + 0.88, -2.05, 0.04, 1.24, 3.1, 0x065f46, 0xfacc15);
    addFramedWallArt(6.0, UPPER_Y + 1.05, -4.18, 1.15, 0.65, 0.03, 0xf59e0b);

    // East Main Executive Table + Chair behind it (facing North -Z)
    const mdDesk = new THREE.Mesh(track(new THREE.BoxGeometry(1.55, 0.74, 0.78)), execDeskMat);
    mdDesk.position.set(7.15, UPPER_Y + 0.37, -1.25);
    mdDesk.castShadow = true;
    mdDesk.receiveShadow = true;
    scene.add(mdDesk);
    const mdMon = new THREE.Mesh(track(new THREE.BoxGeometry(0.64, 0.34, 0.04)), leadScreenMat);
    mdMon.position.set(7.15, UPPER_Y + 0.96, -1.46);
    scene.add(mdMon);
    const mdChairMat = track(
      new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.55, metalness: 0.08 })
    );
    const mdExecSeat = new THREE.Mesh(track(new THREE.BoxGeometry(0.52, 0.52, 0.52)), mdChairMat);
    mdExecSeat.position.set(7.15, UPPER_Y + 0.34, -0.62);
    scene.add(mdExecSeat);
    const mdExecBack = new THREE.Mesh(track(new THREE.BoxGeometry(0.5, 0.55, 0.1)), mdChairMat);
    mdExecBack.position.set(7.15, UPPER_Y + 0.72, -0.38);
    scene.add(mdExecBack);

    // West Second Table + Chair behind it (facing North -Z, beside MD Sir's desk)
    const mdSideDesk = new THREE.Mesh(track(new THREE.BoxGeometry(1.22, 0.74, 0.74)), execDeskMat);
    mdSideDesk.position.set(5.15, UPPER_Y + 0.37, -1.3);
    mdSideDesk.castShadow = true;
    mdSideDesk.receiveShadow = true;
    scene.add(mdSideDesk);
    const mdSideMon = new THREE.Mesh(track(new THREE.BoxGeometry(0.52, 0.3, 0.04)), screenOffMat);
    mdSideMon.position.set(5.15, UPPER_Y + 0.93, -1.5);
    scene.add(mdSideMon);
    const mdSideSeat = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 0.48, 0.46)), mdChairMat);
    mdSideSeat.position.set(5.15, UPPER_Y + 0.32, -0.68);
    scene.add(mdSideSeat);
    const mdSideBack = new THREE.Mesh(track(new THREE.BoxGeometry(0.44, 0.46, 0.09)), mdChairMat);
    mdSideBack.position.set(5.15, UPPER_Y + 0.66, -0.45);
    scene.add(mdSideBack);

    // Long Sofa along West Glass Wall (North of MD door at Z:-2.65..-1.65 so entrance stays clear)
    const mdRoomSofaMat = track(
      new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.72, metalness: 0.04 })
    );
    const mdSofaGrp = new THREE.Group();
    mdSofaGrp.position.set(3.48, UPPER_Y, -3.44);
    const mdSofaBase = new THREE.Mesh(track(new THREE.BoxGeometry(0.68, 0.36, 1.52)), mdRoomSofaMat);
    mdSofaBase.position.set(0, 0.18, 0);
    mdSofaBase.castShadow = true;
    mdSofaGrp.add(mdSofaBase);
    const mdSofaBack = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.48, 1.52)), mdRoomSofaMat);
    mdSofaBack.position.set(-0.27, 0.52, 0);
    mdSofaBack.castShadow = true;
    mdSofaGrp.add(mdSofaBack);
    [-0.71, 0.71].forEach((az) => {
      const mdSofaArm = new THREE.Mesh(track(new THREE.BoxGeometry(0.68, 0.24, 0.12)), mdRoomSofaMat);
      mdSofaArm.position.set(0, 0.42, az);
      mdSofaGrp.add(mdSofaArm);
    });
    scene.add(mdSofaGrp);

    // Shared Food Materials for Kitchen & Desk Lunch Plates
    const whiteRiceMat = track(
      new THREE.MeshStandardMaterial({ color: 0xfdfcf7, roughness: 0.85, metalness: 0.02 })
    );
    const curryGravyMat = track(
      new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.42, metalness: 0.06 })
    );
    const buildLunchPlateGroup = () => {
      const pGrp = new THREE.Group();
      const plate = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.145, 0.115, 0.022, 16)),
        ceramicMat
      );
      pGrp.add(plate);
      const rice = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.085, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.5)),
        whiteRiceMat
      );
      rice.position.set(-0.02, 0.008, 0);
      pGrp.add(rice);
      const curry = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.052, 0.058, 0.024, 12)),
        curryGravyMat
      );
      curry.position.set(0.045, 0.018, 0.02);
      pGrp.add(curry);
      pGrp.visible = false;
      return pGrp;
    };

    // MD Sir Room plants (executive furniture remains intact without MD Sir avatar)

    addPottedPlant(8.45, UPPER_Y, -3.75, 0.95);
    addPottedPlant(8.45, UPPER_Y, -0.35, 0.85);

    // 5. VIDEO EDITOR ROOM Decor (East Lower)
    addWallAccentPanel(9.29, 0.85, 2.9, 0.04, 1.15, 4.4, 0x5b21b6, 0xf43f5e);
    addPottedPlant(8.75, 0, 0.75, 0.82);

    // 6. WASHROOMS 1 & 2 (Ceramic Vanity Mirror + Sink + Cubicles)
    const addWashroomFixtures = (wx: number, wy: number, wz: number, wideX: boolean) => {
      const vanity = new THREE.Mesh(
        track(new THREE.BoxGeometry(wideX ? 1.1 : 0.45, 0.75, wideX ? 0.45 : 1.1)),
        ceramicMat
      );
      vanity.position.set(wx, wy + 0.375, wz);
      vanity.castShadow = true;
      scene.add(vanity);
      const mirror = new THREE.Mesh(
        track(new THREE.BoxGeometry(wideX ? 0.95 : 0.03, 0.58, wideX ? 0.03 : 0.95)),
        aluminumMat
      );
      mirror.position.set(wx + (wideX ? 0 : -0.2), wy + 1.18, wz + (wideX ? 0.2 : 0));
      scene.add(mirror);
    };
    addWashroomFixtures(-8.2, UPPER_Y, -3.08, true); // Washroom 1 in SW of IT1
    addWashroomFixtures(-11.85, 0, 8.05, false);     // Washroom 2 below Meeting Room (Outward West Wing)

    // 7. MEETING ROOM (Outward Lower West: X:-12.2..-7.8, Z:+3.6..+6.9) — Conference Table + 6 Chairs + Display
    const meetTable = new THREE.Mesh(track(new THREE.BoxGeometry(2.2, 0.06, 1.05)), execDeskMat);
    meetTable.position.set(-10.1, 0.74, 5.25);
    meetTable.castShadow = true;
    scene.add(meetTable);
    const meetBase = new THREE.Mesh(track(new THREE.BoxGeometry(1.4, 0.72, 0.48)), metalFrameMat);
    meetBase.position.set(-10.1, 0.36, 5.25);
    scene.add(meetBase);
    const tealChairMat = track(
      new THREE.MeshStandardMaterial({ color: 0x0d9488, roughness: 0.72 })
    );
    [-10.8, -10.1, -9.4].forEach((cx) => {
      [4.55, 5.95].forEach((cz) => {
        const mc = new THREE.Mesh(track(new THREE.BoxGeometry(0.42, 0.46, 0.42)), tealChairMat);
        mc.position.set(cx, 0.23, cz);
        mc.castShadow = true;
        scene.add(mc);
      });
    });
    const meetTv = new THREE.Mesh(track(new THREE.BoxGeometry(0.04, 0.65, 1.25)), leadScreenMat);
    meetTv.position.set(-12.08, 1.08, 5.25);
    scene.add(meetTv);

    // 8. STORE ROOM ("stoor room": X:-5.0..-1.4, Z:+5.6..+9.2) — Archive Shelves & Cartons
    [-4.35, -2.05].forEach((rx) => {
      const rack = new THREE.Mesh(track(new THREE.BoxGeometry(0.55, 1.48, 2.2)), metalFrameMat);
      rack.position.set(rx, 0.74, 7.6);
      rack.castShadow = true;
      scene.add(rack);
      [0.45, 0.95, 1.42].forEach((by, bi) => {
        const box = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 0.3, 0.65)), deskTopMat);
        box.position.set(rx, by, 7.1 + bi * 0.48);
        scene.add(box);
      });
    });

    // 9. OVIJIT ROOM (X:-1.4..+2.2, Z:+5.6..+9.2) — Single Bed (where Khala naps when off duty) + Wardrobe
    addWallAccentPanel(0.4, 0.88, 5.72, 2.8, 1.05, 0.04, 0x16a34a, 0x86efac);
    const ovRoomBedFrame = new THREE.Mesh(track(new THREE.BoxGeometry(1.1, 0.24, 2.05)), teakWoodMat);
    ovRoomBedFrame.position.set(-0.25, 0.12, 7.2);
    ovRoomBedFrame.castShadow = true;
    scene.add(ovRoomBedFrame);
    const ovRoomMattress = new THREE.Mesh(track(new THREE.BoxGeometry(1.02, 0.12, 1.98)), ceramicMat);
    ovRoomMattress.position.set(-0.25, 0.3, 7.2);
    scene.add(ovRoomMattress);
    const ovRoomWardrobe = new THREE.Mesh(track(new THREE.BoxGeometry(0.55, 1.52, 1.2)), teakWoodMat);
    ovRoomWardrobe.position.set(1.75, 0.76, 6.45);
    ovRoomWardrobe.castShadow = true;
    scene.add(ovRoomWardrobe);
    addPottedPlant(-0.9, 0, 8.7, 0.85);

    // 10. ENLARGED KITCHEN (X:+2.2..+9.4, Z:+5.6..+10.8) + Inside Pocket Door from Ovijit Room
    addWallAccentPanel(5.8, 0.88, 10.69, 6.2, 0.95, 0.04, 0x14b8a6, 0x5eead4);

    // Entering Main Kitchen North Door (Z=+5.6, X:+4.5..+5.8) facing South:
    // Left Side (East wall): Tall Silver Standing Refrigerator
    const fridgeBody = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.74, 1.62, 0.74)),
      aluminumMat
    );
    fridgeBody.position.set(8.72, 0.81, 6.42);
    fridgeBody.castShadow = true;
    scene.add(fridgeBody);
    const fridgeDoorSeam = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.02, 0.02, 0.75)),
      metalFrameMat
    );
    fridgeDoorSeam.position.set(8.34, 1.08, 6.42);
    scene.add(fridgeDoorSeam);
    [-0.12, 0.24].forEach((hy) => {
      const fHandle = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.025, 0.24, 0.03)),
        metalFrameMat
      );
      fHandle.position.set(8.32, 1.08 + hy, 6.22);
      scene.add(fHandle);
    });

    // East Side Prep Counter & Plate Stack + Microwave
    const sideCounter = new THREE.Mesh(track(new THREE.BoxGeometry(0.58, 0.84, 2.2)), ceramicMat);
    sideCounter.position.set(8.82, 0.42, 8.35);
    sideCounter.castShadow = true;
    scene.add(sideCounter);
    const sideCounterTop = new THREE.Mesh(track(new THREE.BoxGeometry(0.62, 0.04, 2.24)), execDeskMat);
    sideCounterTop.position.set(8.82, 0.85, 8.35);
    scene.add(sideCounterTop);
    const microwave = new THREE.Mesh(track(new THREE.BoxGeometry(0.36, 0.26, 0.48)), metalFrameMat);
    microwave.position.set(8.84, 1.0, 7.65);
    microwave.castShadow = true;
    scene.add(microwave);

    const kitchenPlateStack = new THREE.Group();
    kitchenPlateStack.position.set(8.72, 0.88, 8.75);
    for (let p = 0; p < 6; p++) {
      const plateDisc = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.135, 0.11, 0.016, 14)),
        ceramicMat
      );
      plateDisc.position.y = p * 0.017;
      plateDisc.castShadow = true;
      kitchenPlateStack.add(plateDisc);
    }
    scene.add(kitchenPlateStack);

    // Right Side (West wall): Water Filter + Deep Freezer
    const filterStand = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.38, 0.92, 0.38)),
      ceramicMat
    );
    filterStand.position.set(2.72, 0.46, 6.32);
    filterStand.castShadow = true;
    scene.add(filterStand);
    const waterBottleMat = track(
      new THREE.MeshPhysicalMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.72,
        roughness: 0.12,
      })
    );
    const waterJar = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.145, 0.145, 0.42, 16)),
      waterBottleMat
    );
    waterJar.position.set(2.72, 1.13, 6.32);
    scene.add(waterJar);

    const deepFridge = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.72, 0.78, 1.04)),
      ceramicMat
    );
    deepFridge.position.set(2.78, 0.39, 7.48);
    deepFridge.castShadow = true;
    scene.add(deepFridge);
    const deepLid = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.74, 0.05, 1.06)),
      aluminumMat
    );
    deepLid.position.set(2.78, 0.805, 7.48);
    scene.add(deepLid);

    // South Back Kitchen Counter (Z = +10.38): Kettle, Chini/Lobon, Cups, Sink, Ovijit Rice Cauldron, Chula + Khala Curry
    const kitchenCounter = new THREE.Mesh(
      track(new THREE.BoxGeometry(5.6, 0.84, 0.64)),
      ceramicMat
    );
    kitchenCounter.position.set(6.0, 0.42, 10.38);
    kitchenCounter.castShadow = true;
    scene.add(kitchenCounter);
    const counterTop = new THREE.Mesh(
      track(new THREE.BoxGeometry(5.64, 0.04, 0.68)),
      execDeskMat
    );
    counterTop.position.set(6.0, 0.85, 10.38);
    scene.add(counterTop);

    // Prep Sink & Running Water Tap (X = +6.85)
    const sinkBasin = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.58, 0.03, 0.42)),
      aluminumMat
    );
    sinkBasin.position.set(6.85, 0.875, 10.38);
    scene.add(sinkBasin);
    const faucetNeck = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.015, 0.015, 0.22, 8)),
      aluminumMat
    );
    faucetNeck.position.set(6.85, 0.99, 10.56);
    scene.add(faucetNeck);
    const tapWaterMesh = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.012, 0.016, 0.2, 8)),
      waterBottleMat
    );
    tapWaterMesh.position.set(6.85, 0.96, 10.48);
    tapWaterMesh.visible = false;
    scene.add(tapWaterMesh);

    // Kettle, Chini/Lobon Jars & Scattered Tea Cups/Glasses (X: +7.55..+8.48)
    const kettle = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.082, 0.095, 0.2, 14)),
      aluminumMat
    );
    kettle.position.set(7.62, 0.97, 10.38);
    kettle.castShadow = true;
    scene.add(kettle);
    const kettleHandle = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.03, 0.14, 0.06)),
      metalFrameMat
    );
    kettleHandle.position.set(7.73, 0.985, 10.38);
    scene.add(kettleHandle);

    const jarRedLidMat = track(new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 }));
    const jarTealLidMat = track(new THREE.MeshStandardMaterial({ color: 0x0d9488, roughness: 0.4 }));
    [
      { x: 7.88, z: 10.44, h: 0.15, lid: jarRedLidMat },
      { x: 8.06, z: 10.26, h: 0.13, lid: jarTealLidMat },
    ].forEach((jar) => {
      const jBody = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.052, 0.052, jar.h, 12)),
        glassMat
      );
      jBody.position.set(jar.x, 0.87 + jar.h / 2, jar.z);
      scene.add(jBody);
      const jLid = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.055, 0.055, 0.03, 12)),
        jar.lid
      );
      jLid.position.set(jar.x, 0.87 + jar.h + 0.015, jar.z);
      scene.add(jLid);
    });

    [
      { x: 8.22, z: 10.46, r: 0.038, h: 0.08, mat: ceramicMat },
      { x: 8.35, z: 10.24, r: 0.036, h: 0.095, mat: waterBottleMat },
      { x: 8.48, z: 10.4, r: 0.04, h: 0.075, mat: sofaPillowMat },
    ].forEach((cup) => {
      const cMesh = new THREE.Mesh(
        track(new THREE.CylinderGeometry(cup.r, cup.r * 0.82, cup.h, 10)),
        cup.mat
      );
      cMesh.position.set(cup.x, 0.87 + cup.h / 2, cup.z);
      scene.add(cMesh);
    });

    // Ovijit's Rice Cauldron ("vath er hari") at X = +5.55, Z = +10.36
    const riceCauldronGrp = new THREE.Group();
    riceCauldronGrp.position.set(5.55, 0.87, 10.36);
    const ricePot = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.18, 0.15, 0.22, 16)),
      aluminumMat
    );
    ricePot.position.y = 0.11;
    ricePot.castShadow = true;
    riceCauldronGrp.add(ricePot);
    const riceMound = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.165, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5)),
      whiteRiceMat
    );
    riceMound.position.y = 0.19;
    riceCauldronGrp.add(riceMound);
    scene.add(riceCauldronGrp);

    // Gas Stove ("chula") + Khala's Curry Pot ("torkari") at X = +4.15, Z = +10.36
    const chulaBase = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.84, 0.055, 0.44)),
      metalFrameMat
    );
    chulaBase.position.set(4.15, 0.895, 10.36);
    scene.add(chulaBase);

    const flameMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: new THREE.Color(0x0ea5e9),
        emissiveIntensity: 1.1,
      })
    );
    [3.96, 4.34].forEach((bx) => {
      const ring = new THREE.Mesh(
        track(new THREE.TorusGeometry(0.085, 0.014, 8, 16)),
        flameMat
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.set(bx, 0.93, 10.36);
      scene.add(ring);
    });
    const cookingPot = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.15, 0.125, 0.18, 16)),
      aluminumMat
    );
    cookingPot.position.set(4.15, 1.01, 10.36);
    cookingPot.castShadow = true;
    scene.add(cookingPot);
    const curryPoolMesh = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.135, 0.135, 0.025, 14)),
      curryGravyMat
    );
    curryPoolMesh.position.set(4.15, 1.09, 10.36);
    scene.add(curryPoolMesh);
    const potLid = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.155, 0.155, 0.02, 16)),
      sofaCoralPillowMat
    );
    potLid.position.set(4.15, 1.105, 10.36);
    scene.add(potLid);

    // 11. MARKETING ROOM (Outward Lower West below Main Door) & LOBBY GREENERY
    addWallAccentPanel(-12.09, 0.85, 1.125, 0.04, 1.12, 3.8, 0xea580c, 0xfb923c);
    addPottedPlant(-11.65, 0, 3.15, 0.82);
    addPottedPlant(-3.25, 0, 0.45, 0.95);
    addPottedPlant(2.85, 0, 4.95, 1.02);

    // 12. TWIN DISPLAY CABINETS BESIDE GREY SOFA IN LOWER HALL (White Cubby + Teak Trophy Rack)
    const twinShelfGroup = new THREE.Group();
    twinShelfGroup.position.set(-1.15, 0, 5.25);

    const cubbyX = -0.48;
    const cubbyLower = new THREE.Mesh(track(new THREE.BoxGeometry(1.02, 0.44, 0.38)), whiteDeskMat);
    cubbyLower.position.set(cubbyX, 0.22, 0);
    cubbyLower.castShadow = true;
    twinShelfGroup.add(cubbyLower);
    [-0.08, 0.08].forEach((hx) => {
      const handle = new THREE.Mesh(track(new THREE.BoxGeometry(0.015, 0.08, 0.02)), aluminumMat);
      handle.position.set(cubbyX + hx, 0.32, -0.2);
      twinShelfGroup.add(handle);
    });
    [-0.5, -0.17, 0.17, 0.5].forEach((vx) => {
      const colPanel = new THREE.Mesh(track(new THREE.BoxGeometry(0.03, 1.12, 0.34)), whiteDeskMat);
      colPanel.position.set(cubbyX + vx, 1.0, 0);
      twinShelfGroup.add(colPanel);
    });
    [0.45, 0.81, 1.18, 1.54].forEach((hy) => {
      const rowBoard = new THREE.Mesh(track(new THREE.BoxGeometry(1.02, 0.03, 0.34)), whiteDeskMat);
      rowBoard.position.set(cubbyX, hy, 0);
      twinShelfGroup.add(rowBoard);
    });
    const cubbyBack = new THREE.Mesh(track(new THREE.BoxGeometry(1.02, 1.56, 0.03)), whiteDeskMat);
    cubbyBack.position.set(cubbyX, 0.78, 0.17);
    twinShelfGroup.add(cubbyBack);

    const trophyX = 0.52;
    const trophyBack = new THREE.Mesh(track(new THREE.BoxGeometry(0.92, 1.58, 0.03)), teakWoodMat);
    trophyBack.position.set(trophyX, 0.79, 0.17);
    twinShelfGroup.add(trophyBack);
    [-0.44, 0.44].forEach((sx) => {
      const sideCard = new THREE.Mesh(track(new THREE.BoxGeometry(0.04, 1.58, 0.36)), teakWoodMat);
      sideCard.position.set(trophyX + sx, 0.79, 0);
      sideCard.castShadow = true;
      twinShelfGroup.add(sideCard);
    });
    const bookColors = [0x1d4ed8, 0xe11d48, 0xf59e0b, 0x059669, 0x7c3aed, 0x0ea5e9];
    [0.24, 0.56, 0.88, 1.2, 1.52].forEach((sy, tierIdx) => {
      const tierW = 0.88;
      const shelfBoard = new THREE.Mesh(track(new THREE.BoxGeometry(tierW, 0.034, 0.28)), teakWoodMat);
      shelfBoard.position.set(trophyX, sy, 0.02);
      twinShelfGroup.add(shelfBoard);
      [-0.22, 0.02, 0.24].forEach((tx, ti) => {
        if ((tierIdx + ti) % 2 === 0) {
          const trophy = new THREE.Mesh(
            track(new THREE.CylinderGeometry(0.04, 0.025, 0.14, 10)),
            lanternGoldMat
          );
          trophy.position.set(trophyX + tx, sy + 0.088, -0.04);
          twinShelfGroup.add(trophy);
        } else {
          const plaque = new THREE.Mesh(
            track(new THREE.BoxGeometry(0.11, 0.15, 0.025)),
            track(
              new THREE.MeshStandardMaterial({
                color: bookColors[(tierIdx + ti) % bookColors.length],
                roughness: 0.45,
              })
            )
          );
          plaque.position.set(trophyX + tx, sy + 0.095, -0.03);
          twinShelfGroup.add(plaque);
        }
      });
    });
    scene.add(twinShelfGroup);

    // Build Shared Long Desk Surfaces & Steel Leg Frames (supports both Upper & Lower floorLevel)
    LONG_TABLE_SURFACES.forEach((surf) => {
      const grp = new THREE.Group();
      const surfY = surf.floorLevel === 'lower' ? 0 : UPPER_Y;
      const topH = 0.045;
      const deskY = 0.73;

      const top = new THREE.Mesh(
        track(new THREE.BoxGeometry(surf.width, topH, surf.depth)),
        surf.isExecutive ? execDeskMat : deskTopMat
      );
      top.position.set(surf.x, surfY + deskY, surf.z);
      top.castShadow = true;
      top.receiveShadow = true;
      grp.add(top);

      // 4 steel corner legs supporting the bench
      const legGeo = track(new THREE.BoxGeometry(0.055, deskY - topH / 2, 0.055));
      const dx = surf.width / 2 - 0.07;
      const dz = surf.depth / 2 - 0.07;
      [
        [-dx, -dz],
        [dx, -dz],
        [-dx, dz],
        [dx, dz],
      ].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(legGeo, metalFrameMat);
        leg.position.set(surf.x + lx, surfY + (deskY - topH / 2) / 2, surf.z + lz);
        leg.castShadow = true;
        grp.add(leg);
      });

      // Executive modesty panel for Rakib Sir's desk
      if (surf.isExecutive) {
        const modesty = new THREE.Mesh(
          track(new THREE.BoxGeometry(0.04, 0.45, surf.depth - 0.18)),
          metalFrameMat
        );
        modesty.position.set(surf.x - surf.width / 2 + 0.08, surfY + 0.45, surf.z);
        grp.add(modesty);
      }

      scene.add(grp);
    });

    // Shared Station Geometries for crisp modular construction
    const monitorBezelGeo = track(new THREE.BoxGeometry(0.56, 0.33, 0.025));
    const monitorScreenGeo = track(new THREE.PlaneGeometry(0.52, 0.29));
    const standNeckGeo = track(new THREE.BoxGeometry(0.04, 0.17, 0.03));
    const standBaseGeo = track(new THREE.BoxGeometry(0.18, 0.015, 0.14));
    const deskMatGeo = track(new THREE.BoxGeometry(0.54, 0.008, 0.26));
    const keyboardGeo = track(new THREE.BoxGeometry(0.3, 0.014, 0.1));
    const mouseGeo = track(new THREE.BoxGeometry(0.055, 0.018, 0.085));
    const mugGeo = track(new THREE.CylinderGeometry(0.032, 0.028, 0.075, 14));
    const beaconStemGeo = track(new THREE.CylinderGeometry(0.014, 0.02, 0.045, 8));
    const beaconOrbGeo = track(new THREE.SphereGeometry(0.042, 12, 10));

    const chairBaseHubGeo = track(new THREE.CylinderGeometry(0.03, 0.035, 0.26, 12));
    const chairStarLegGeo = track(new THREE.BoxGeometry(0.46, 0.028, 0.04));
    const chairSeatGeo = track(new THREE.BoxGeometry(0.44, 0.065, 0.44));
    const chairBackGeo = track(new THREE.BoxGeometry(0.4, 0.46, 0.05));
    const chairArmGeo = track(new THREE.BoxGeometry(0.045, 0.18, 0.24));

    // Executive Team Lead (Rakib Sir) Signature Chair & Widescreen Monitor Geometries/Materials
    const execGoldMat = track(
      new THREE.MeshStandardMaterial({ color: 0xd4a024, roughness: 0.28, metalness: 0.82 })
    );
    const execLeatherMat = track(
      new THREE.MeshStandardMaterial({ color: 0x6b2d1b, roughness: 0.48, metalness: 0.1 })
    );
    const execMonitorBezelGeo = track(new THREE.BoxGeometry(0.66, 0.39, 0.028));
    const execMonitorScreenGeo = track(new THREE.PlaneGeometry(0.61, 0.34));
    const execChairSeatGeo = track(new THREE.BoxGeometry(0.52, 0.085, 0.48));
    const execChairBackGeo = track(new THREE.BoxGeometry(0.48, 0.62, 0.07));
    const execChairHeadGeo = track(new THREE.BoxGeometry(0.28, 0.15, 0.075));
    const execChairStarGeo = track(new THREE.BoxGeometry(0.54, 0.032, 0.045));

    const raycastTargets: THREE.Object3D[] = [];
    const animatedOfficers: AnimatedOfficerRef[] = [];
    const stationWorldAnchors = new Map<string, THREE.Vector3>();

    const currentStations = stationsRef.current;

    currentStations.forEach((station, idx) => {
      const stationBaseY = station.floorLevel === 'lower' ? 0 : UPPER_Y;
      const stationGrp = new THREE.Group();
      stationGrp.position.set(station.deskX, stationBaseY, station.deskZ);
      stationGrp.rotation.y = station.facingYaw;

      const deskTopY = 0.752;
      const isTuhinDesk = station.id === 'st-tuhin';
      const tuhinScreenTex = isTuhinDesk ? track(createTuhinMonitorScreenTexture(maxAnisotropy)) : null;
      const activeScreenMat = tuhinScreenTex
        ? track(
            new THREE.MeshStandardMaterial({
              map: tuhinScreenTex,
              emissiveMap: tuhinScreenTex,
              emissive: new THREE.Color(0xffffff),
              emissiveIntensity: 0.45,
              roughness: 0.22,
              metalness: 0.08,
            })
          )
        : station.isTeamLead
        ? leadScreenMat
        : screenMat;
      const isExecLead = Boolean(station.isTeamLead);
      const stationScreenMeshes: THREE.Mesh[] = [];

      // 1. Monitor Setup on Desk (-Z is facing side of desk) — Distinct Large Gold-Trimmed Executive Monitors for Rakib Sir
      const monitorOffsets = station.dualMonitor ? (isExecLead ? [-0.33, 0.33] : [-0.28, 0.28]) : [0];
      if (isExecLead) {
        const riserBar = new THREE.Mesh(
          track(new THREE.BoxGeometry(0.92, 0.045, 0.14)),
          execDeskMat
        );
        riserBar.position.set(0, deskTopY + 0.022, -0.2);
        stationGrp.add(riserBar);
      }

      monitorOffsets.forEach((mx, mIdx) => {
        const monGrp = new THREE.Group();
        monGrp.position.set(mx, isExecLead ? deskTopY + 0.04 : deskTopY, -0.18);
        if (station.dualMonitor) {
          monGrp.rotation.y = mIdx === 0 ? 0.18 : -0.18;
        }

        const base = new THREE.Mesh(
          standBaseGeo,
          isExecLead ? execGoldMat : isTuhinDesk ? metalFrameMat : aluminumMat
        );
        base.position.y = 0.008;
        monGrp.add(base);

        const neck = new THREE.Mesh(
          standNeckGeo,
          isExecLead ? execGoldMat : isTuhinDesk ? metalFrameMat : aluminumMat
        );
        neck.position.set(0, 0.095, -0.02);
        monGrp.add(neck);

        const bezel = new THREE.Mesh(
          isExecLead ? execMonitorBezelGeo : monitorBezelGeo,
          isExecLead ? execGoldMat : metalFrameMat
        );
        bezel.position.set(0, isExecLead ? 0.29 : 0.25, 0);
        bezel.castShadow = true;
        monGrp.add(bezel);

        const screen = new THREE.Mesh(
          isExecLead ? execMonitorScreenGeo : monitorScreenGeo,
          activeScreenMat
        );
        screen.position.set(0, isExecLead ? 0.29 : 0.25, 0.015);
        monGrp.add(screen);
        stationScreenMeshes.push(screen);

        if (isTuhinDesk) {
          // Top-mounted black Webcam centered on ViewSonic monitor bezel
          const camBody = new THREE.Mesh(
            track(new THREE.BoxGeometry(0.105, 0.032, 0.028)),
            metalFrameMat
          );
          camBody.position.set(0, 0.432, 0.008);
          camBody.castShadow = true;
          monGrp.add(camBody);

          const camLensRing = new THREE.Mesh(
            track(new THREE.CylinderGeometry(0.013, 0.013, 0.016, 16)),
            aluminumMat
          );
          camLensRing.rotation.x = Math.PI / 2;
          camLensRing.position.set(0, 0.432, 0.022);
          monGrp.add(camLensRing);

          const camGlass = new THREE.Mesh(
            track(new THREE.CylinderGeometry(0.009, 0.009, 0.018, 14)),
            track(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15, metalness: 0.85 }))
          );
          camGlass.rotation.x = Math.PI / 2;
          camGlass.position.set(0, 0.432, 0.024);
          monGrp.add(camGlass);

          // Tiny silver ViewSonic brand strip on bottom bezel
          const vsPlate = new THREE.Mesh(
            track(new THREE.BoxGeometry(0.065, 0.008, 0.005)),
            aluminumMat
          );
          vsPlate.position.set(0, 0.095, 0.015);
          monGrp.add(vsPlate);
        }

        stationGrp.add(monGrp);
      });

      // 2. Desk Mat, Mechanical Keyboard, Mouse & Coffee Mug (+ Photo-Matched Tuhin Desk & Wall Setup)
      if (!isTuhinDesk) {
        const matMesh = new THREE.Mesh(deskMatGeo, isExecLead ? execLeatherMat : fabricMat);
        matMesh.position.set(0, deskTopY + 0.004, 0.1);
        stationGrp.add(matMesh);
      }

      if (isExecLead) {
        const plaque = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 0.055, 0.05)), execGoldMat);
        plaque.position.set(0.36, deskTopY + 0.028, -0.44);
        stationGrp.add(plaque);
      }

      const kbMesh = new THREE.Mesh(keyboardGeo, metalFrameMat);
      kbMesh.position.set(isTuhinDesk ? -0.02 : -0.05, deskTopY + 0.015, isTuhinDesk ? 0.14 : 0.11);
      stationGrp.add(kbMesh);

      const mouseMesh = new THREE.Mesh(
        mouseGeo,
        isExecLead ? execGoldMat : isTuhinDesk ? metalFrameMat : aluminumMat
      );
      mouseMesh.position.set(isTuhinDesk ? 0.26 : 0.18, deskTopY + 0.015, 0.11);
      stationGrp.add(mouseMesh);

      if (!isTuhinDesk) {
        const mugMesh = new THREE.Mesh(mugGeo, isExecLead ? execGoldMat : ceramicMat);
        mugMesh.position.set(-0.33, deskTopY + 0.038, 0.06);
        stationGrp.add(mugMesh);
      }

      if (isTuhinDesk) {
        // Dark Walnut Desk Surface Top Overlay
        const walnutTex = track(createWalnutDeskTexture(maxAnisotropy));
        const walnutSlab = new THREE.Mesh(
          track(new THREE.BoxGeometry(1.02, 0.008, 0.72)),
          track(new THREE.MeshStandardMaterial({ map: walnutTex, roughness: 0.44, metalness: 0.05 }))
        );
        walnutSlab.position.set(0, deskTopY + 0.002, -0.01);
        walnutSlab.receiveShadow = true;
        stationGrp.add(walnutSlab);

        // Upper Wooden Shelf Bar along Wall Top
        const upperShelf = new THREE.Mesh(
          track(new THREE.BoxGeometry(1.12, 0.035, 0.22)),
          track(new THREE.MeshStandardMaterial({ map: walnutTex, roughness: 0.55 }))
        );
        upperShelf.position.set(0, deskTopY + 0.86, -0.27);
        upperShelf.castShadow = true;
        stationGrp.add(upperShelf);

        // Black-Framed Islamic Calligraphy Frame ("الله") on Left Wall
        const calFrameTex = track(createCalligraphyFrameTexture(maxAnisotropy));
        const calFrame = new THREE.Mesh(
          track(new THREE.BoxGeometry(0.22, 0.28, 0.016)),
          track(new THREE.MeshStandardMaterial({ map: calFrameTex, roughness: 0.4 }))
        );
        calFrame.position.set(-0.39, deskTopY + 0.56, -0.365);
        calFrame.castShadow = true;
        stationGrp.add(calFrame);

        // "MUST CHECK BEFORE SUBMIT" Checklist Sheet on Right Wall
        const mustCheckTex = track(createMustCheckPosterTexture(maxAnisotropy));
        const mustCheckPoster = new THREE.Mesh(
          track(new THREE.PlaneGeometry(0.19, 0.27)),
          track(new THREE.MeshStandardMaterial({ map: mustCheckTex, roughness: 0.52 }))
        );
        mustCheckPoster.position.set(0.21, deskTopY + 0.55, -0.368);
        stationGrp.add(mustCheckPoster);

        // Roster Table Sheet beside Checklist on Far-Right Wall
        const rosterTex = track(createWallRosterSheetTexture(maxAnisotropy));
        const rosterPoster = new THREE.Mesh(
          track(new THREE.PlaneGeometry(0.18, 0.27)),
          track(new THREE.MeshStandardMaterial({ map: rosterTex, roughness: 0.52 }))
        );
        rosterPoster.position.set(0.42, deskTopY + 0.55, -0.368);
        stationGrp.add(rosterPoster);

        // Small metal wall hook under the roster sheet
        const wallHook = new THREE.Mesh(
          track(new THREE.BoxGeometry(0.024, 0.01, 0.018)),
          aluminumMat
        );
        wallHook.position.set(0.42, deskTopY + 0.39, -0.362);
        stationGrp.add(wallHook);

        // Small black hub box (left of monitor base) & black dock pad (right of monitor base)
        const blackHub = new THREE.Mesh(
          track(new THREE.BoxGeometry(0.11, 0.026, 0.075)),
          metalFrameMat
        );
        blackHub.position.set(-0.22, deskTopY + 0.018, -0.19);
        stationGrp.add(blackHub);

        const blackDockPad = new THREE.Mesh(
          track(new THREE.BoxGeometry(0.145, 0.018, 0.125)),
          metalFrameMat
        );
        blackDockPad.position.set(0.15, deskTopY + 0.014, -0.17);
        stationGrp.add(blackDockPad);

        // Left Desk: Colorful Partex Clean Hand Towel Tissue Box + Emerging Tissue Sheet
        const partexTex = track(createPartexTissueTexture(maxAnisotropy));
        const partexBox = new THREE.Mesh(
          track(new THREE.BoxGeometry(0.19, 0.095, 0.115)),
          track(new THREE.MeshStandardMaterial({ map: partexTex, roughness: 0.6 }))
        );
        partexBox.position.set(-0.39, deskTopY + 0.052, -0.09);
        partexBox.rotation.y = 0.08;
        partexBox.castShadow = true;
        stationGrp.add(partexBox);

        const tissuePuff = new THREE.Mesh(
          track(new THREE.BoxGeometry(0.085, 0.042, 0.022)),
          ceramicMat
        );
        tissuePuff.position.set(-0.39, deskTopY + 0.115, -0.09);
        tissuePuff.rotation.x = 0.2;
        stationGrp.add(tissuePuff);

        // Left Front Desk: Pastel Pink Ceramic Mug
        const pinkMugMat = track(
          new THREE.MeshStandardMaterial({ color: 0xf4c7c9, roughness: 0.32, metalness: 0.04 })
        );
        const pinkMug = new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.038, 0.036, 0.082, 16)),
          pinkMugMat
        );
        pinkMug.position.set(-0.43, deskTopY + 0.046, 0.09);
        pinkMug.castShadow = true;
        stationGrp.add(pinkMug);
        const pinkHandle = new THREE.Mesh(
          track(new THREE.TorusGeometry(0.02, 0.005, 8, 12, Math.PI)),
          pinkMugMat
        );
        pinkHandle.rotation.z = -Math.PI / 2;
        pinkHandle.position.set(-0.392, deskTopY + 0.046, 0.09);
        stationGrp.add(pinkHandle);

        // Right Desk: Light-Blue Apple-Pattern Pen Holder ("PP-19") with White Rim/Base & Pens
        const appleHolderTex = track(createApplePenHolderTexture(maxAnisotropy));
        const penHolderBody = new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.046, 0.046, 0.12, 18)),
          track(new THREE.MeshStandardMaterial({ map: appleHolderTex, roughness: 0.45 }))
        );
        penHolderBody.position.set(0.35, deskTopY + 0.068, -0.05);
        penHolderBody.rotation.y = -Math.PI / 2;
        penHolderBody.castShadow = true;
        stationGrp.add(penHolderBody);

        const holderBase = new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.048, 0.058, 0.014, 18)),
          ceramicMat
        );
        holderBase.position.set(0.35, deskTopY + 0.011, -0.05);
        stationGrp.add(holderBase);

        const holderRim = new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.049, 0.049, 0.01, 18)),
          ceramicMat
        );
        holderRim.position.set(0.35, deskTopY + 0.128, -0.05);
        stationGrp.add(holderRim);

        [
          { dx: -0.012, dz: -0.01, col: 0x2563eb, tilt: 0.12 },
          { dx: 0.01, dz: 0.008, col: 0x1e293b, tilt: -0.14 },
          { dx: 0.004, dz: -0.014, col: 0xdc2626, tilt: 0.08 },
        ].forEach((pn) => {
          const pen = new THREE.Mesh(
            track(new THREE.CylinderGeometry(0.004, 0.004, 0.065, 6)),
            track(new THREE.MeshStandardMaterial({ color: pn.col, roughness: 0.4 }))
          );
          pen.position.set(0.35 + pn.dx, deskTopY + 0.145, -0.05 + pn.dz);
          pen.rotation.z = pn.tilt;
          stationGrp.add(pen);
        });

        // Far-Right Desk: White Branded MalishaEdu Mug + Small Orange-Cap Bottle
        const malishaMugTex = track(createMalishaMugTexture(maxAnisotropy));
        const whiteBrandMug = new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.036, 0.034, 0.078, 16)),
          track(new THREE.MeshStandardMaterial({ map: malishaMugTex, roughness: 0.25 }))
        );
        whiteBrandMug.position.set(0.46, deskTopY + 0.044, -0.08);
        whiteBrandMug.rotation.y = -Math.PI / 2;
        whiteBrandMug.castShadow = true;
        stationGrp.add(whiteBrandMug);
        const whiteHandle = new THREE.Mesh(
          track(new THREE.TorusGeometry(0.018, 0.0045, 8, 12, Math.PI)),
          ceramicMat
        );
        whiteHandle.rotation.z = -Math.PI / 2;
        whiteHandle.position.set(0.495, deskTopY + 0.044, -0.08);
        stationGrp.add(whiteHandle);

        const bottleBody = new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.02, 0.02, 0.068, 12)),
          ceramicMat
        );
        bottleBody.position.set(0.48, deskTopY + 0.038, -0.15);
        stationGrp.add(bottleBody);
        const bottleOrangeCap = new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.021, 0.021, 0.018, 12)),
          track(new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.35 }))
        );
        bottleOrangeCap.position.set(0.48, deskTopY + 0.081, -0.15);
        stationGrp.add(bottleOrangeCap);
      }

      // Desk LAN IP Status Indicator Beacon (glows green when Online, dim red/off when Offline)
      const beaconStem = new THREE.Mesh(beaconStemGeo, metalFrameMat);
      beaconStem.position.set(isTuhinDesk ? -0.34 : 0.32, deskTopY + 0.022, isTuhinDesk ? -0.25 : -0.2);
      stationGrp.add(beaconStem);
      const beaconMat = track(
        new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: new THREE.Color(0x38bdf8),
          emissiveIntensity: 0.45,
          roughness: 0.25,
          metalness: 0.15,
        })
      );
      const beaconOrb = new THREE.Mesh(beaconOrbGeo, beaconMat);
      beaconOrb.position.set(isTuhinDesk ? -0.34 : 0.32, deskTopY + 0.068, isTuhinDesk ? -0.25 : -0.2);
      stationGrp.add(beaconOrb);

      // 3. Ergonomic Chair at +Z (Distinct High-Back Executive Cognac Leather & Gold Boss Chair for Rakib Sir)
      const isLeave =
        station.liveStatus === 'on_leave' ||
        Boolean(station.isOpenDesk) ||
        Boolean(station.patrolRoaming);
      const chairGrp = new THREE.Group();
      chairGrp.position.set(0, 0, isLeave ? 0.68 : isExecLead ? 0.59 : 0.56);
      if (isLeave) {
        chairGrp.rotation.y = 0.28; // slightly pushed out when unoccupied
      }

      const leg1 = new THREE.Mesh(
        isExecLead ? execChairStarGeo : chairStarLegGeo,
        isExecLead ? execGoldMat : aluminumMat
      );
      leg1.position.y = 0.04;
      chairGrp.add(leg1);
      const leg2 = new THREE.Mesh(
        isExecLead ? execChairStarGeo : chairStarLegGeo,
        isExecLead ? execGoldMat : aluminumMat
      );
      leg2.position.y = 0.04;
      leg2.rotation.y = Math.PI / 2;
      chairGrp.add(leg2);

      const lift = new THREE.Mesh(chairBaseHubGeo, isExecLead ? execGoldMat : aluminumMat);
      lift.position.y = 0.18;
      chairGrp.add(lift);

      const seat = new THREE.Mesh(
        isExecLead ? execChairSeatGeo : chairSeatGeo,
        isExecLead ? execLeatherMat : fabricMat
      );
      seat.position.y = 0.44;
      seat.castShadow = true;
      chairGrp.add(seat);

      const backrest = new THREE.Mesh(
        isExecLead ? execChairBackGeo : chairBackGeo,
        isExecLead ? execLeatherMat : fabricMat
      );
      backrest.position.set(0, isExecLead ? 0.78 : 0.72, isExecLead ? 0.22 : 0.2);
      backrest.rotation.x = 0.08;
      backrest.castShadow = true;
      chairGrp.add(backrest);

      if (isExecLead) {
        const headrest = new THREE.Mesh(execChairHeadGeo, execLeatherMat);
        headrest.position.set(0, 1.13, 0.24);
        headrest.rotation.x = 0.06;
        headrest.castShadow = true;
        chairGrp.add(headrest);
      }

      [-0.22, 0.22].forEach((ax) => {
        const arm = new THREE.Mesh(
          chairArmGeo,
          isExecLead ? execGoldMat : metalFrameMat
        );
        arm.position.set(isExecLead ? ax * 1.15 : ax, 0.56, 0.02);
        chairGrp.add(arm);
      });

      stationGrp.add(chairGrp);

      // 4. Composite Articulated Seated 3D Officer (when Present / Working / Team Lead)
      const isLoggedInUser =
        Boolean(station.employeeId) && station.employeeId === currentEmpIdRef.current;

      // Floor Selection / Current User Highlight Ring
      const ringGeo = track(new THREE.RingGeometry(0.36, 0.43, 32));
      const ringMat = track(
        new THREE.MeshBasicMaterial({
          color: isLoggedInUser
            ? 0xc49635
            : station.isTeamLead
            ? 0xd97706
            : station.liveStatus === 'on_leave'
            ? 0xef4444
            : 0x0ea5e9,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: isLoggedInUser ? 0.85 : 0.0,
          depthWrite: false,
        })
      );
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.rotation.x = -Math.PI / 2;
      ringMesh.position.set(0, 0.034, 0.56);
      stationGrp.add(ringMesh);

      if (!isLeave) {
        const personGrp = new THREE.Group();
        personGrp.position.set(0, 0, 0.53);

        const shirtMat = track(
          new THREE.MeshStandardMaterial({
            color: station.shirtColor,
            roughness: 0.68,
            metalness: 0.06,
          })
        );
        const hairMat = track(
          new THREE.MeshStandardMaterial({
            color: station.hairColor,
            roughness: 0.72,
            metalness: 0.05,
          })
        );

        // Seated Thighs & Lower Legs
        [-0.1, 0.1].forEach((lx) => {
          const thigh = new THREE.Mesh(
            track(new THREE.BoxGeometry(0.11, 0.1, 0.32)),
            pantsMat
          );
          thigh.position.set(lx, 0.51, -0.14);
          personGrp.add(thigh);

          const shin = new THREE.Mesh(
            track(new THREE.CylinderGeometry(0.05, 0.044, 0.38, 10)),
            pantsMat
          );
          shin.position.set(lx, 0.24, -0.26);
          personGrp.add(shin);

          const shoe = new THREE.Mesh(
            track(new THREE.BoxGeometry(0.085, 0.055, 0.14)),
            metalFrameMat
          );
          shoe.position.set(lx, 0.035, -0.29);
          personGrp.add(shoe);
        });

        // Torso (slim tailored kurti/blazer silhouette for female officer)
        const torso = new THREE.Mesh(
          track(
            new THREE.CylinderGeometry(
              station.isFemale ? 0.135 : 0.155,
              station.isFemale ? 0.16 : 0.135,
              0.42,
              14
            )
          ),
          shirtMat
        );
        torso.position.set(0, 0.75, 0.02);
        torso.castShadow = true;
        personGrp.add(torso);

        // White Collar Detail
        const collar = new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.075, 0.085, 0.05, 12)),
          ceramicMat
        );
        collar.position.set(0, 0.96, 0.02);
        personGrp.add(collar);

        // Articulated Left & Right Typing Arms
        const makeArm = (side: -1 | 1) => {
          const shoulder = new THREE.Group();
          shoulder.position.set(side * (station.isFemale ? 0.16 : 0.18), 0.9, 0.02);
          const upper = new THREE.Mesh(
            track(new THREE.CylinderGeometry(0.04, 0.034, 0.22, 10)),
            shirtMat
          );
          upper.position.set(0, -0.1, -0.05);
          upper.rotation.x = -0.65;
          shoulder.add(upper);

          const forearm = new THREE.Mesh(
            track(new THREE.CylinderGeometry(0.032, 0.027, 0.24, 10)),
            skinMat
          );
          forearm.position.set(side * -0.04, -0.17, -0.21);
          forearm.rotation.x = 1.25;
          shoulder.add(forearm);
          return shoulder;
        };

        const leftArm = makeArm(-1);
        const rightArm = makeArm(1);
        personGrp.add(leftArm);
        personGrp.add(rightArm);

        // Head & Hair Group
        const headGroup = new THREE.Group();
        headGroup.position.set(0, 1.07, 0.01);

        const neck = new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.045, 0.05, 0.07, 10)),
          skinMat
        );
        neck.position.y = -0.08;
        headGroup.add(neck);

        const head = new THREE.Mesh(track(new THREE.SphereGeometry(0.115, 18, 16)), skinMat);
        head.castShadow = true;
        headGroup.add(head);

        const hairCap = new THREE.Mesh(
          track(
            new THREE.SphereGeometry(
              0.123,
              16,
              12,
              0,
              Math.PI * 2,
              0,
              station.isFemale ? Math.PI * 0.68 : Math.PI * 0.56
            )
          ),
          hairMat
        );
        hairCap.position.y = 0.015;
        hairCap.rotation.x = 0.22;
        headGroup.add(hairCap);

        // Female long hair drape & sculpted low ponytail/bun
        if (station.isFemale) {
          const backHair = new THREE.Mesh(
            track(new THREE.CylinderGeometry(0.105, 0.12, 0.22, 12)),
            hairMat
          );
          backHair.position.set(0, -0.09, 0.065);
          backHair.rotation.x = 0.18;
          headGroup.add(backHair);

          const hairBun = new THREE.Mesh(track(new THREE.SphereGeometry(0.065, 12, 10)), hairMat);
          hairBun.position.set(0, -0.02, 0.135);
          headGroup.add(hairBun);
        }

        personGrp.add(headGroup);
        stationGrp.add(personGrp);

        // Desk lunch plate (hidden until employee returns from Kitchen at 1:08 PM)
        const stationLunchPlate = buildLunchPlateGroup();
        stationLunchPlate.position.set(0, deskTopY + 0.02, 0.24);
        stationGrp.add(stationLunchPlate);

        animatedOfficers.push({
          stationId: station.id,
          displayLabel: station.displayLabel,
          roomLabel: station.roomLabel,
          deskX: station.deskX,
          deskY: stationBaseY,
          deskZ: station.deskZ,
          facingYaw: station.facingYaw,
          phaseOffset: idx * 0.95,
          headGroup,
          leftArm,
          rightArm,
          torsoMesh: torso,
          ringMesh,
          beaconMat,
          personGroup: personGrp,
          chairGroup: chairGrp,
          screenMeshes: stationScreenMeshes,
          activeScreenMat,
          lunchPlateGroup: stationLunchPlate,
        });
      } else {
        animatedOfficers.push({
          stationId: station.id,
          displayLabel: station.displayLabel,
          roomLabel: station.roomLabel,
          deskX: station.deskX,
          deskY: stationBaseY,
          deskZ: station.deskZ,
          facingYaw: station.facingYaw,
          phaseOffset: idx * 0.95,
          headGroup: new THREE.Group(),
          leftArm: new THREE.Group(),
          rightArm: new THREE.Group(),
          torsoMesh: new THREE.Mesh(),
          ringMesh,
          beaconMat,
          personGroup: null,
          chairGroup: chairGrp,
          screenMeshes: stationScreenMeshes,
          activeScreenMat,
          lunchPlateGroup: null,
        });
      }

      // 5. Invisible Simplified Proxy Hitbox for Fast Layer-1 Raycasting
      const hitProxy = new THREE.Mesh(
        track(new THREE.BoxGeometry(Math.max(0.9, station.deskWidth), 1.35, 1.35)),
        track(new THREE.MeshBasicMaterial({ visible: false }))
      );
      hitProxy.position.set(0, 0.68, 0.22);
      hitProxy.userData = { stationId: station.id };
      hitProxy.layers.set(1);
      stationGrp.add(hitProxy);
      raycastTargets.push(hitProxy);

      // Save projected nameplate world anchor directly above each employee/desk at proper floor level
      stationWorldAnchors.set(
        station.id,
        new THREE.Vector3(station.deskX, stationBaseY + 1.48, station.deskZ)
      );

      scene.add(stationGrp);
    });

    // 3D Doorway Room Signboard Plaques ("prottek ta room er samne room er nam")
    const addDoorSignboard = (
      label: string,
      accentHex: string,
      x: number,
      y: number,
      z: number,
      rotY: number
    ) => {
      const tex = track(createDoorSignTexture(label, accentHex, maxAnisotropy));
      const signFaceMat = track(
        new THREE.MeshStandardMaterial({ map: tex, roughness: 0.42, metalness: 0.08 })
      );
      const sign = new THREE.Mesh(track(new THREE.BoxGeometry(0.92, 0.24, 0.036)), [
        wallCapMat,
        wallCapMat,
        wallCapMat,
        wallCapMat,
        signFaceMat,
        signFaceMat,
      ]);
      sign.position.set(x, y, z);
      sign.rotation.y = rotY;
      scene.add(sign);
    };

    addDoorSignboard('IT Room 1', '#B45309', -3.6, UPPER_Y + 1.82, -4.8, Math.PI / 2);
    addDoorSignboard('IT Room 2', '#1D4ED8', -0.3, UPPER_Y + 1.82, -5.8, 0);
    addDoorSignboard('IT Room 3', '#0E7C5B', 3.0, UPPER_Y + 1.82, -4.9, Math.PI / 2);
    addDoorSignboard('MD Sir Room', '#059669', 3.0, UPPER_Y + 1.82, -2.15, Math.PI / 2);
    addDoorSignboard('Belkuni 1', '#0284C7', -6.65, UPPER_Y + 1.82, -9.0, 0);
    addDoorSignboard('Belkuni 2', '#0284C7', 6.0, UPPER_Y + 1.82, -9.3, 0);
    addDoorSignboard('Washroom 1', '#0EA5E9', -6.0, UPPER_Y + 1.8, -3.55, Math.PI / 2);
    addDoorSignboard('Prayer Area', '#1E40AF', -0.3, UPPER_Y + 0.88, 0.18, 0);
    addDoorSignboard('Reception', '#DC2626', -5.25, 1.56, -1.25, Math.PI / 2);
    addDoorSignboard('Marketing Room', '#EA580C', -9.4, 1.8, 2.7, Math.PI / 2);
    addDoorSignboard('Meeting Room', '#E11D48', -7.8, 1.8, 5.05, Math.PI / 2);
    addDoorSignboard('Washroom 2', '#0EA5E9', -7.8, 1.8, 8.05, Math.PI / 2);
    addDoorSignboard('Store Room', '#64748B', -3.1, 1.8, 5.6, 0);
    addDoorSignboard('Ovijit Room', '#16A34A', 0.4, 1.8, 5.6, 0);
    addDoorSignboard('Kitchen', '#0D9488', 5.15, 1.8, 5.6, 0);
    addDoorSignboard('Video Editor', '#7C3AED', 7.0, 1.82, 0.9, Math.PI / 2);

    // 3D Doorway CCTV Security Cameras above Every Room Doorway (Click 3D camera or badge for Full Room View)
    const cctvWhiteMat = track(
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.32, metalness: 0.25 })
    );
    const cctvLensMat = track(
      new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.2, metalness: 0.85 })
    );
    const cctvRecLedMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xef4444,
        emissive: new THREE.Color(0xef4444),
        emissiveIntensity: 1.4,
        roughness: 0.2,
      })
    );
    const cctvBodyGeo = track(new THREE.BoxGeometry(0.11, 0.1, 0.22));
    const cctvHoodGeo = track(new THREE.CylinderGeometry(0.048, 0.052, 0.06, 12));
    const cctvArmGeo = track(new THREE.BoxGeometry(0.03, 0.03, 0.14));
    const cctvPlateGeo = track(new THREE.BoxGeometry(0.08, 0.08, 0.02));
    const cctvLedGeo = track(new THREE.SphereGeometry(0.014, 8, 8));
    const cctvHitGeo = track(new THREE.BoxGeometry(0.56, 0.46, 0.56));

    const cctvAnchors = CCTV_CAMERAS.map((cam) => {
      const cGrp = new THREE.Group();
      cGrp.position.set(...cam.mountPos);
      cGrp.rotation.y = cam.mountYaw;

      const mountPlate = new THREE.Mesh(cctvPlateGeo, metalFrameMat);
      mountPlate.position.set(0, 0.04, -0.11);
      cGrp.add(mountPlate);

      const arm = new THREE.Mesh(cctvArmGeo, aluminumMat);
      arm.position.set(0, 0.02, -0.05);
      cGrp.add(arm);

      const camHead = new THREE.Group();
      camHead.position.set(0, 0, 0.03);
      camHead.rotation.x = 0.34; // Angled downward into the room
      const body = new THREE.Mesh(cctvBodyGeo, cctvWhiteMat);
      body.castShadow = true;
      camHead.add(body);

      const lensHood = new THREE.Mesh(cctvHoodGeo, cctvLensMat);
      lensHood.rotation.x = Math.PI / 2;
      lensHood.position.set(0, -0.005, 0.125);
      camHead.add(lensHood);

      const recLed = new THREE.Mesh(cctvLedGeo, cctvRecLedMat);
      recLed.position.set(0.036, 0.034, 0.112);
      camHead.add(recLed);
      cGrp.add(camHead);

      const cHit = new THREE.Mesh(cctvHitGeo, track(new THREE.MeshBasicMaterial({ visible: false })));
      cHit.userData = { cctvId: cam.id };
      cHit.layers.set(1);
      cGrp.add(cHit);
      raycastTargets.push(cHit);

      scene.add(cGrp);
      return {
        id: cam.id,
        pos: new THREE.Vector3(cam.mountPos[0], cam.mountPos[1] + 0.14, cam.mountPos[2]),
      };
    });

    // Room Title World Anchors (elevated for upper duplex rooms, positioned clearly at front/entrance)
    const roomAnchors = OFFICE_ROOMS.map((room) => {
      const roomBaseY = UPPER_ROOM_IDS.has(room.id) ? UPPER_Y : 0;
      return {
        id: room.id,
        pos: new THREE.Vector3(room.x, roomBaseY + (room.furnished ? 1.82 : 1.52), room.z),
      };
    });

    // --- KHALA (Dynamic Chef: Cooks 11AM–1PM, Serves Curry 1:08–1:30PM, Sleeps on Mat Otherwise) ---
    const khalaGrp = new THREE.Group();
    const khalaSareeMat = track(
      new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.72 })
    );
    const khalaBlouseMat = track(
      new THREE.MeshStandardMaterial({ color: 0xbe185d, roughness: 0.7 })
    );
    const khalaHairMat = track(
      new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.78 })
    );

    const kTorso = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.145, 0.17, 0.48, 12)),
      khalaSareeMat
    );
    kTorso.position.set(0, 0.92, 0);
    kTorso.castShadow = true;
    khalaGrp.add(kTorso);

    const kSareeSkirt = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.17, 0.21, 0.68, 14)),
      khalaSareeMat
    );
    kSareeSkirt.position.set(0, 0.36, 0);
    kSareeSkirt.castShadow = true;
    khalaGrp.add(kSareeSkirt);

    const kAnchul = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.28, 0.42, 0.06)),
      khalaBlouseMat
    );
    kAnchul.position.set(0, 0.92, 0.14);
    khalaGrp.add(kAnchul);

    const khalaHeadGrp = new THREE.Group();
    khalaHeadGrp.position.set(0, 1.28, 0);
    const kHead = new THREE.Mesh(track(new THREE.SphereGeometry(0.115, 16, 14)), skinMat);
    kHead.castShadow = true;
    khalaHeadGrp.add(kHead);

    const kHair = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.122, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.65)),
      khalaHairMat
    );
    kHair.position.set(0, 0.015, 0);
    khalaHeadGrp.add(kHair);
    const kBun = new THREE.Mesh(track(new THREE.SphereGeometry(0.06, 10, 8)), khalaHairMat);
    kBun.position.set(0, -0.02, 0.12);
    khalaHeadGrp.add(kBun);
    khalaGrp.add(khalaHeadGrp);

    const kRightArm = new THREE.Group();
    kRightArm.position.set(0.17, 1.08, 0);
    const kArmMesh = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.036, 0.03, 0.36, 10)),
      skinMat
    );
    kArmMesh.position.set(0, -0.14, -0.1);
    kArmMesh.rotation.x = 0.85;
    kRightArm.add(kArmMesh);
    const kLadle = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.01, 0.01, 0.28, 8)),
      aluminumMat
    );
    kLadle.position.set(0, -0.22, -0.24);
    kLadle.rotation.x = Math.PI / 2;
    kRightArm.add(kLadle);
    khalaGrp.add(kRightArm);

    const kLeftArm = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.036, 0.03, 0.34, 10)),
      skinMat
    );
    kLeftArm.position.set(-0.17, 0.92, -0.04);
    khalaGrp.add(kLeftArm);
    scene.add(khalaGrp);

    // Sleeping Mat + Blanket Nook (placed on single bed in Ovijit Room whenever Khala is resting/sleeping)
    const napNook = new THREE.Group();
    napNook.position.set(-0.25, 0.36, 7.2);
    const napMat = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.86, 0.025, 1.82)),
      blueMadurFramedMat
    );
    napMat.position.set(0, 0.012, 0);
    napMat.receiveShadow = true;
    napNook.add(napMat);
    const napPillow = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.46, 0.09, 0.28)),
      ceramicMat
    );
    napPillow.position.set(0, 0.06, -0.68);
    napPillow.castShadow = true;
    napNook.add(napPillow);
    const napBlanket = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.62, 0.1, 1.02)),
      sofaCoralPillowMat
    );
    napBlanket.position.set(0, 0.08, 0.14);
    napBlanket.castShadow = true;
    napNook.add(napBlanket);
    scene.add(napNook);

    // --- OVIJIT (Office Sohayok — 5-Min Sofa Phone + Room Rounds + 1:00 PM Jamaat + 1:08 PM Rice Serving + 4:15 PM Exit) ---
    const ovijitRoot = new THREE.Group();
    const ovijitBody = new THREE.Group();
    ovijitRoot.add(ovijitBody);
    const ovijitUpper = new THREE.Group();
    ovijitUpper.position.set(0, 0.64, 0);
    ovijitBody.add(ovijitUpper);

    const oShirtMat = track(new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.65 }));
    const oHairMat = track(new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.72 }));

    const makeOvijitLeg = (lx: number) => {
      const hip = new THREE.Group();
      hip.position.set(lx, 0.64, 0);
      const leg = new THREE.Mesh(track(new THREE.CylinderGeometry(0.055, 0.044, 0.56, 10)), pantsMat);
      leg.position.y = -0.28;
      leg.castShadow = true;
      hip.add(leg);
      const shoe = new THREE.Mesh(track(new THREE.BoxGeometry(0.09, 0.06, 0.15)), metalFrameMat);
      shoe.position.set(0, -0.59, 0.03);
      hip.add(shoe);
      return hip;
    };
    const oLeftLeg = makeOvijitLeg(-0.1);
    const oRightLeg = makeOvijitLeg(0.1);
    ovijitBody.add(oLeftLeg);
    ovijitBody.add(oRightLeg);

    const oTorso = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.16, 0.14, 0.44, 14)),
      oShirtMat
    );
    oTorso.position.set(0, 0.24, 0);
    oTorso.castShadow = true;
    ovijitUpper.add(oTorso);

    const oCollar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.075, 0.085, 0.05, 12)), ceramicMat);
    oCollar.position.set(0, 0.46, 0);
    ovijitUpper.add(oCollar);

    const makeOvijitArm = (ax: number) => {
      const shoulder = new THREE.Group();
      shoulder.position.set(ax, 0.4, 0);
      const arm = new THREE.Mesh(track(new THREE.CylinderGeometry(0.04, 0.032, 0.36, 10)), oShirtMat);
      arm.position.y = -0.18;
      arm.castShadow = true;
      shoulder.add(arm);
      const hand = new THREE.Mesh(track(new THREE.SphereGeometry(0.035, 8, 8)), skinMat);
      hand.position.y = -0.37;
      shoulder.add(hand);
      return shoulder;
    };
    const oLeftArm = makeOvijitArm(-0.19);
    const oRightArm = makeOvijitArm(0.19);
    ovijitUpper.add(oLeftArm);
    ovijitUpper.add(oRightArm);

    // Smartphone prop in Ovijit's hands when sitting on Sofa
    const oPhoneGrp = new THREE.Group();
    oPhoneGrp.position.set(0, 0.22, 0.34);
    oPhoneGrp.rotation.x = -0.62;
    const oPhoneCase = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.085, 0.145, 0.012)),
      metalFrameMat
    );
    oPhoneGrp.add(oPhoneCase);
    const oPhoneScreen = new THREE.Mesh(
      track(new THREE.PlaneGeometry(0.072, 0.125)),
      track(
        new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: new THREE.Color(0x0ea5e9),
          emissiveIntensity: 0.95,
          roughness: 0.2,
        })
      )
    );
    oPhoneScreen.position.z = -0.007;
    oPhoneScreen.rotation.y = Math.PI;
    oPhoneGrp.add(oPhoneScreen);
    ovijitUpper.add(oPhoneGrp);

    // Rice Serving Spoon in Ovijit's right hand during 1:08-1:30 PM Lunch
    const oServeSpoon = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.012, 0.012, 0.34, 8)),
      aluminumMat
    );
    oServeSpoon.position.set(0, -0.35, 0.14);
    oServeSpoon.rotation.x = Math.PI / 2;
    oServeSpoon.visible = false;
    oRightArm.add(oServeSpoon);

    const oHeadGrp = new THREE.Group();
    oHeadGrp.position.set(0, 0.6, 0);
    const oHead = new THREE.Mesh(track(new THREE.SphereGeometry(0.115, 16, 14)), skinMat);
    oHead.castShadow = true;
    oHeadGrp.add(oHead);
    const oHair = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.123, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.56)),
      oHairMat
    );
    oHair.position.y = 0.015;
    oHair.rotation.x = -0.18;
    oHeadGrp.add(oHair);
    ovijitUpper.add(oHeadGrp);

    ovijitRoot.position.set(5.05, 0, 0.86);
    scene.add(ovijitRoot);

    // Ovijit 5-Minute Loop (300s): Sits on Cream Sofa using phone for 272s, then checks every room (28s round), returns to Sofa
    const OVIJIT_PATROL_LOOP = 300;
    const OVIJIT_ROUND_START_T = 272;
    const OVIJIT_WAYPOINTS: Array<{
      t: number;
      x: number;
      y: number;
      z: number;
      yaw: number;
      mode: 'phone' | 'walk' | 'assist';
      room: string;
      activity: string;
    }> = [
      { t: 0, x: 5.05, y: 0, z: 0.86, yaw: 0, mode: 'phone', room: 'Lounge Sofa', activity: 'Using Phone on Sofa' },
      { t: 272, x: 5.05, y: 0, z: 0.86, yaw: 0, mode: 'phone', room: 'Lounge Sofa', activity: 'Using Phone on Sofa' },
      { t: 274.5, x: 7.45, y: 0, z: 1.3, yaw: Math.PI / 2, mode: 'assist', room: 'Video Editor Room', activity: 'Checking Tasrif Needs' },
      { t: 277.5, x: 5.15, y: 0, z: 5.1, yaw: 0, mode: 'assist', room: 'Kitchen', activity: 'Checking Kitchen Needs' },
      { t: 281.5, x: -8.6, y: 0, z: 2.7, yaw: -Math.PI / 2, mode: 'assist', room: 'Marketing / Meeting', activity: 'Checking Marketing Needs' },
      { t: 284.5, x: 1.84, y: 0, z: 0.38, yaw: Math.PI, mode: 'walk', room: 'Stairs (Siri)', activity: 'Going Upstairs for Round' },
      { t: 286.5, x: 1.84, y: UPPER_Y, z: -1.75, yaw: Math.PI, mode: 'walk', room: 'Upper Terrace', activity: 'Checking IT Rooms' },
      { t: 288.5, x: 2.55, y: UPPER_Y, z: -2.15, yaw: Math.PI / 2, mode: 'assist', room: 'MD Sir / IT Room 3', activity: 'Asking If Anything Needed' },
      { t: 291, x: -0.3, y: UPPER_Y, z: -5.45, yaw: Math.PI, mode: 'assist', room: 'IT Room 2', activity: 'Asking If Anything Needed' },
      { t: 293.5, x: -3.15, y: UPPER_Y, z: -4.8, yaw: -Math.PI / 2, mode: 'assist', room: 'IT Room 1 Door', activity: 'Asking If Anything Needed' },
      { t: 296, x: 1.84, y: UPPER_Y, z: -1.75, yaw: 0, mode: 'walk', room: 'Stairs (Siri)', activity: 'Heading Downstairs' },
      { t: 297.8, x: 1.84, y: 0, z: 0.38, yaw: Math.PI * 0.65, mode: 'walk', room: 'Lounge', activity: 'Returning to Sofa' },
      { t: 300, x: 5.05, y: 0, z: 0.86, yaw: 0, mode: 'phone', room: 'Lounge Sofa', activity: 'Using Phone on Sofa' },
    ];

    // --- UNIFIED ARTICULATED WALKER FACTORY (Used for 1:00 PM Jamaat, 1:08 PM Kitchen Lunch & 4:15 PM Closing) ---
    const walkLegGeo = track(new THREE.CylinderGeometry(0.052, 0.042, 0.56, 10));
    const walkShoeGeo = track(new THREE.BoxGeometry(0.088, 0.058, 0.145));
    const walkTorsoGeo = track(new THREE.CylinderGeometry(0.155, 0.135, 0.44, 12));
    const walkFemaleTorsoGeo = track(new THREE.CylinderGeometry(0.135, 0.16, 0.44, 12));
    const walkArmGeo = track(new THREE.CylinderGeometry(0.038, 0.03, 0.35, 10));
    const walkHeadGeo = track(new THREE.SphereGeometry(0.112, 14, 12));

    const buildRouteSegments = (waypoints: RouteWaypoint[], walkSpeed = 1.55) => {
      const segs: RouteSegment[] = [];
      let curT = 0;
      for (let i = 0; i < waypoints.length - 1; i++) {
        const a = waypoints[i];
        const b = waypoints[i + 1];
        const dist = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
        const dur = Math.max(0.32, dist / walkSpeed);
        const moveYaw = dist > 0.02 ? Math.atan2(b.x - a.x, b.z - a.z) : (a.faceYaw ?? 0);
        segs.push({
          tStart: curT,
          tEnd: curT + dur,
          ax: a.x,
          ay: a.y,
          az: a.z,
          bx: b.x,
          by: b.y,
          bz: b.z,
          action: 'walk',
          yaw: moveYaw,
          roomName: b.roomName || a.roomName,
          activityText: b.activityText || 'Walking',
        });
        curT += dur;
        if (b.pause && b.pause > 0) {
          segs.push({
            tStart: curT,
            tEnd: curT + b.pause,
            ax: b.x,
            ay: b.y,
            az: b.z,
            bx: b.x,
            by: b.y,
            bz: b.z,
            action: b.action || 'walk',
            yaw: b.faceYaw ?? moveYaw,
            roomName: b.roomName,
            activityText: b.activityText,
          });
          curT += b.pause;
        }
      }
      const last = waypoints[waypoints.length - 1];
      return {
        segments: segs,
        totalDuration: curT,
        endYaw: last.faceYaw ?? (segs.length ? segs[segs.length - 1].yaw : 0),
        endX: last.x,
        endY: last.y,
        endZ: last.z,
      };
    };

    const createArticulatedWalker = (
      personId: string,
      displayLabel: string,
      baseRoomLabel: string,
      shirtColor: number,
      hairColor: number,
      isFemale: boolean,
      startDelay: number,
      waypoints: RouteWaypoint[],
      walkSpeed = 1.58,
      withHandPlate = false
    ): ArticulatedWalker => {
      const wRoot = new THREE.Group();
      const wBody = new THREE.Group();
      wRoot.add(wBody);

      // Hip-pivoted upperBody allows natural Ruku bow / Sujud / hand-washing lean without bending legs
      const wUpper = new THREE.Group();
      wUpper.position.set(0, 0.64, 0);
      wBody.add(wUpper);

      const sMat = track(new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.68 }));
      const hMat = track(new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.72 }));

      const makeWLeg = (lx: number) => {
        const hip = new THREE.Group();
        hip.position.set(lx, 0.64, 0);
        const lg = new THREE.Mesh(walkLegGeo, pantsMat);
        lg.position.y = -0.28;
        lg.castShadow = true;
        hip.add(lg);
        const sh = new THREE.Mesh(walkShoeGeo, metalFrameMat);
        sh.position.set(0, -0.59, 0.03);
        hip.add(sh);
        return hip;
      };
      const wLeftLeg = makeWLeg(-0.095);
      const wRightLeg = makeWLeg(0.095);
      wBody.add(wLeftLeg, wRightLeg);

      const wTorso = new THREE.Mesh(isFemale ? walkFemaleTorsoGeo : walkTorsoGeo, sMat);
      wTorso.position.set(0, 0.24, 0);
      wTorso.castShadow = true;
      wUpper.add(wTorso);

      const makeWArm = (ax: number) => {
        const sh = new THREE.Group();
        sh.position.set(ax, 0.4, 0);
        const am = new THREE.Mesh(walkArmGeo, sMat);
        am.position.y = -0.175;
        am.castShadow = true;
        sh.add(am);
        return sh;
      };
      const wLeftArm = makeWArm(-0.185);
      const wRightArm = makeWArm(0.185);
      wUpper.add(wLeftArm, wRightArm);

      const wHeadGrp = new THREE.Group();
      wHeadGrp.position.set(0, 0.6, 0);
      const wHead = new THREE.Mesh(walkHeadGeo, skinMat);
      wHead.castShadow = true;
      wHeadGrp.add(wHead);
      const wHair = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.12, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.56)),
        hMat
      );
      wHair.position.y = 0.015;
      wHair.rotation.x = -0.18;
      wHeadGrp.add(wHair);
      wUpper.add(wHeadGrp);

      let handPlateGroup: THREE.Group | undefined;
      let handRiceMesh: THREE.Mesh | undefined;
      let handCurryMesh: THREE.Mesh | undefined;
      if (withHandPlate) {
        handPlateGroup = new THREE.Group();
        handPlateGroup.position.set(0, 0.14, 0.34);
        const hPlate = new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.135, 0.105, 0.02, 14)),
          ceramicMat
        );
        handPlateGroup.add(hPlate);
        handRiceMesh = new THREE.Mesh(
          track(new THREE.SphereGeometry(0.08, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5)),
          whiteRiceMat
        );
        handRiceMesh.position.set(-0.02, 0.008, 0);
        handRiceMesh.visible = false;
        handPlateGroup.add(handRiceMesh);
        handCurryMesh = new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.048, 0.054, 0.022, 10)),
          curryGravyMat
        );
        handCurryMesh.position.set(0.045, 0.016, 0.015);
        handCurryMesh.visible = false;
        handPlateGroup.add(handCurryMesh);
        handPlateGroup.visible = false;
        wUpper.add(handPlateGroup);
      }

      wRoot.visible = false;
      scene.add(wRoot);

      const built = buildRouteSegments(waypoints, walkSpeed);
      return {
        personId,
        displayLabel,
        baseRoomLabel,
        startDelay,
        root: wRoot,
        body: wBody,
        upperBody: wUpper,
        leftLeg: wLeftLeg,
        rightLeg: wRightLeg,
        leftArm: wLeftArm,
        rightArm: wRightArm,
        headGroup: wHeadGrp,
        handPlateGroup,
        handRiceMesh,
        handCurryMesh,
        segments: built.segments,
        totalDuration: built.totalDuration,
        endYaw: built.endYaw,
        endX: built.endX,
        endY: built.endY,
        endZ: built.endZ,
      };
    };

    // Waypoint Helpers for Upper Terrace / Lower Hall Routing (matched to image_0681c478.png)
    const getRoomToUpperTerracePts = (st: ResolvedDeskStation): RouteWaypoint[] => {
      const seatOffset = 0.55;
      const sx = st.deskX + Math.sin(st.facingYaw) * seatOffset;
      const sz = st.deskZ + Math.cos(st.facingYaw) * seatOffset;
      const sy = st.floorLevel === 'lower' ? 0 : UPPER_Y;
      const pts: RouteWaypoint[] = [
        { x: sx, y: sy, z: sz, roomName: st.roomLabel, activityText: 'Leaving Desk' },
      ];
      if (st.roomId === 'it-room-3') {
        pts.push({ x: 3.85, y: UPPER_Y, z: -5.0, roomName: 'IT Room 3' });
        pts.push({ x: 2.25, y: UPPER_Y, z: -5.0, roomName: 'Upper Terrace' });
      } else if (st.roomId === 'it-room-2') {
        pts.push({ x: -0.3, y: UPPER_Y, z: -7.0, roomName: 'IT Room 2' });
        pts.push({ x: -0.3, y: UPPER_Y, z: -5.2, roomName: 'Upper Terrace' });
      } else if (st.roomId === 'it-room-1') {
        pts.push({ x: -5.9, y: UPPER_Y, z: -5.9, roomName: 'IT Room 1' });
        pts.push({ x: -3.6, y: UPPER_Y, z: -4.8, roomName: 'IT Room 1' });
        pts.push({ x: -2.3, y: UPPER_Y, z: -4.8, roomName: 'Upper Terrace' });
      } else if (st.roomId === 'marketing-room') {
        pts.push({ x: -10.8, y: 0, z: st.deskZ, roomName: 'Marketing Room' });
        pts.push({ x: -10.8, y: 0, z: 2.7, roomName: 'Marketing Room' });
        pts.push({ x: -8.4, y: 0, z: 2.7, roomName: 'Lower Hall' });
        pts.push({ x: 1.84, y: 0, z: 0.38, roomName: 'Stairs (Siri)' });
        pts.push({ x: 1.84, y: UPPER_Y, z: -1.75, roomName: 'Upper Terrace' });
      } else {
        // Video Editor Room
        pts.push({ x: 7.5, y: 0, z: 1.15, roomName: 'Video Editor Room' });
        pts.push({ x: 6.55, y: 0, z: 1.4, roomName: 'Lower Lounge' });
        pts.push({ x: 4.6, y: 0, z: 2.35, roomName: 'Lower Hall' });
        pts.push({ x: 1.84, y: 0, z: 0.38, roomName: 'Stairs (Siri)' });
        pts.push({ x: 1.84, y: UPPER_Y, z: -1.75, roomName: 'Upper Terrace' });
      }
      return pts;
    };

    const getRoomToLowerHallPts = (st: ResolvedDeskStation): RouteWaypoint[] => {
      const seatOffset = 0.55;
      const sx = st.deskX + Math.sin(st.facingYaw) * seatOffset;
      const sz = st.deskZ + Math.cos(st.facingYaw) * seatOffset;
      const sy = st.floorLevel === 'lower' ? 0 : UPPER_Y;
      const pts: RouteWaypoint[] = [
        { x: sx, y: sy, z: sz, roomName: st.roomLabel, activityText: 'Leaving Desk' },
      ];
      if (st.roomId === 'it-room-3') {
        pts.push({ x: 3.85, y: UPPER_Y, z: -5.0, roomName: 'IT Room 3' });
        pts.push({ x: 1.84, y: UPPER_Y, z: -4.8, roomName: 'Upper Terrace' });
        pts.push({ x: 1.84, y: UPPER_Y, z: -1.75, roomName: 'Stairs (Siri)' });
        pts.push({ x: 1.84, y: 0, z: 0.38, roomName: 'Lower Hall' });
      } else if (st.roomId === 'it-room-2') {
        pts.push({ x: -0.3, y: UPPER_Y, z: -7.0, roomName: 'IT Room 2' });
        pts.push({ x: -0.3, y: UPPER_Y, z: -5.2, roomName: 'Upper Terrace' });
        pts.push({ x: 1.84, y: UPPER_Y, z: -4.6, roomName: 'Upper Terrace' });
        pts.push({ x: 1.84, y: UPPER_Y, z: -1.75, roomName: 'Stairs (Siri)' });
        pts.push({ x: 1.84, y: 0, z: 0.38, roomName: 'Lower Hall' });
      } else if (st.roomId === 'it-room-1') {
        pts.push({ x: -5.9, y: UPPER_Y, z: -5.9, roomName: 'IT Room 1' });
        pts.push({ x: -3.6, y: UPPER_Y, z: -4.8, roomName: 'IT Room 1' });
        pts.push({ x: -2.3, y: UPPER_Y, z: -4.8, roomName: 'Upper Terrace' });
        pts.push({ x: 1.84, y: UPPER_Y, z: -4.6, roomName: 'Upper Terrace' });
        pts.push({ x: 1.84, y: UPPER_Y, z: -1.75, roomName: 'Stairs (Siri)' });
        pts.push({ x: 1.84, y: 0, z: 0.38, roomName: 'Lower Hall' });
      } else if (st.roomId === 'marketing-room') {
        pts.push({ x: -10.8, y: 0, z: st.deskZ, roomName: 'Marketing Room' });
        pts.push({ x: -10.8, y: 0, z: 2.7, roomName: 'Marketing Room' });
        pts.push({ x: -8.4, y: 0, z: 2.7, roomName: 'Lower Hall' });
      } else {
        pts.push({ x: 7.5, y: 0, z: 1.15, roomName: 'Video Editor Room' });
        pts.push({ x: 6.55, y: 0, z: 1.4, roomName: 'Lower Lounge' });
        pts.push({ x: 4.6, y: 0, z: 2.35, roomName: 'Lower Hall' });
      }
      return pts;
    };

    const reversePathToDesk = (exitPts: RouteWaypoint[]): RouteWaypoint[] =>
      [...exitPts].reverse().map((p, idx, arr) => ({
        x: p.x,
        y: p.y,
        z: p.z,
        roomName: p.roomName,
        activityText: idx === arr.length - 1 ? 'Back at Desk' : 'Returning to Desk',
      }));

    const activeEmployeeStations = currentStations.filter(
      (st) => st.liveStatus !== 'on_leave' && !st.isOpenDesk && !st.patrolRoaming
    );

    // 1) 1:00 PM JAMAAT PRAYER WALKERS (Everyone EXCEPT MD Sir, Choity & Ovi + Ovijit joins Jamaat!)
    const prayerWalkers: ArticulatedWalker[] = [];
    const prayerParticipants = activeEmployeeStations
      .filter((st) => st.id !== 'st-choity' && st.id !== 'st-ovi')
      .sort((a, b) => (a.isTeamLead ? -1 : b.isTeamLead ? 1 : 0)); // Rakib Sir leads front Imam spot

    const saffZCoords = [-3.72, -3.36, -3.0, -2.64, -2.28, -1.92];
    const saffXRows = [-0.8, 0.05, 0.9];

    prayerParticipants.forEach((st, idx) => {
      const isImam = idx === 0;
      const mIdx = idx - 1;
      const row = isImam ? -1 : Math.floor(mIdx / 6);
      const col = isImam ? 0 : mIdx % 6;
      const saffX = isImam ? -1.65 : saffXRows[Math.min(2, row)];
      const saffZ = isImam ? -2.85 : saffZCoords[col];

      const pts = getRoomToUpperTerracePts(st);
      pts.push({ x: saffX + 0.35, y: UPPER_Y, z: -1.78, roomName: 'Prayer Area' });
      pts.push({
        x: saffX,
        y: UPPER_Y,
        z: saffZ,
        pause: 0.4,
        action: 'pray',
        faceYaw: -Math.PI / 2, // Facing -X Qibla
        roomName: 'Prayer Area',
        activityText: isImam ? 'Leading Jamaat' : 'Praying Jamaat',
      });

      prayerWalkers.push(
        createArticulatedWalker(
          st.id,
          st.displayLabel,
          st.roomLabel,
          st.shirtColor,
          st.hairColor,
          Boolean(st.isFemale),
          0.3 + idx * 0.22,
          pts,
          1.75
        )
      );
    });

    // Ovijit joins Jamaat back row spot during 1:00 PM Prayer
    const ovijitPrayerSaffX = 1.35;
    const ovijitPrayerSaffZ = -2.85;
    const ovijitPrayerPts: RouteWaypoint[] = [
      { x: 5.05, y: 0, z: 1.45, roomName: 'Lounge Sofa', activityText: 'Heading to Prayer' },
      { x: 1.84, y: 0, z: 0.38, roomName: 'Stairs (Siri)' },
      { x: 1.84, y: UPPER_Y, z: -1.75, roomName: 'Upper Terrace' },
      { x: 1.45, y: UPPER_Y, z: -2.05, roomName: 'Prayer Area' },
      {
        x: ovijitPrayerSaffX,
        y: UPPER_Y,
        z: ovijitPrayerSaffZ,
        pause: 0.4,
        action: 'pray',
        faceYaw: -Math.PI / 2,
        roomName: 'Prayer Area',
        activityText: 'Praying Jamaat',
      },
    ];
    const ovijitPrayerWalker = createArticulatedWalker(
      'actor-ovijit',
      'Ovijit',
      'Lounge / Prayer Area',
      0x059669,
      0x18181b,
      false,
      0.5,
      ovijitPrayerPts,
      1.75
    );
    prayerWalkers.push(ovijitPrayerWalker);

    // 2) 1:08–1:30 PM KITCHEN LUNCH WALKERS (Staggered: Plate -> Wash Hands -> Rice from Ovijit -> Curry from Khala -> Back to Own Desk & Eat)
    const lunchWalkers: ArticulatedWalker[] = [];
    const kitchenSequencePts = (backToHallPt: RouteWaypoint): RouteWaypoint[] => [
      { x: 5.15, y: 0, z: 5.15, roomName: 'Kitchen Entrance', activityText: 'Entering Kitchen' },
      { x: 5.15, y: 0, z: 6.4, roomName: 'Kitchen', activityText: 'Walking to Plate Stack' },
      {
        x: 8.12,
        y: 0,
        z: 8.75,
        pause: 0.85,
        action: 'plate',
        faceYaw: Math.PI / 2,
        roomName: 'Kitchen',
        activityText: 'Taking Plate',
      },
      {
        x: 6.85,
        y: 0,
        z: 9.75,
        pause: 1.25,
        action: 'wash',
        faceYaw: 0,
        roomName: 'Kitchen Sink',
        activityText: 'Washing Hands',
      },
      {
        x: 5.55,
        y: 0,
        z: 9.15,
        pause: 1.15,
        action: 'rice',
        faceYaw: 0,
        roomName: 'Kitchen',
        activityText: 'Taking Rice (Ovijit)',
      },
      {
        x: 4.15,
        y: 0,
        z: 9.15,
        pause: 1.15,
        action: 'curry',
        faceYaw: 0,
        roomName: 'Kitchen',
        activityText: 'Taking Curry (Khala)',
      },
      { x: 5.15, y: 0, z: 6.4, roomName: 'Kitchen', activityText: 'Exiting Kitchen' },
      { x: 5.15, y: 0, z: 5.15, roomName: 'Lower Hall', activityText: 'Carrying Lunch to Desk' },
      backToHallPt,
    ];

    const lunchQueueOrder = [...activeEmployeeStations].sort((a, b) =>
      a.isTeamLead ? 1 : b.isTeamLead ? -1 : 0
    );

    lunchQueueOrder.forEach((st, qIdx) => {
      const toHall = getRoomToLowerHallPts(st);
      const lastHallPt = toHall[toHall.length - 1];
      const returnPath = reversePathToDesk(toHall);
      const fullPts: RouteWaypoint[] = [
        ...toHall,
        ...kitchenSequencePts({ ...lastHallPt, activityText: 'Heading Back to Desk' }),
        ...returnPath.slice(1),
      ];
      lunchWalkers.push(
        createArticulatedWalker(
          st.id,
          st.displayLabel,
          st.roomLabel,
          st.shirtColor,
          st.hairColor,
          Boolean(st.isFemale),
          0.6 + qIdx * 2.15,
          fullPts,
          1.62,
          true
        )
      );
    });

    // 3) 4:15 PM CLOSING EXIT WALKERS (Reception Khata Sign -> Biometric Fingerprint Scan -> Main Door Exit)
    const closingWalkers: ArticulatedWalker[] = [];
    const exitQueueStations = [...activeEmployeeStations].sort((a, b) =>
      a.isTeamLead ? 1 : b.isTeamLead ? -1 : 0
    );

    const appendCommonExitPts = (pts: RouteWaypoint[]): RouteWaypoint[] => [
      ...pts,
      { x: -5.95, y: 0, z: -0.65, roomName: 'Reception', activityText: 'Walking to Reception' },
      {
        x: -5.88,
        y: 0,
        z: -1.85,
        pause: 1.35,
        action: 'sign',
        faceYaw: Math.PI / 2,
        roomName: 'Reception Khata',
        activityText: 'Signing Exit Khata',
      },
      { x: -7.5, y: 0, z: -2.08, roomName: 'Exit Archway', activityText: 'Heading to Scanner' },
      {
        x: -9.28,
        y: 0,
        z: -2.3,
        pause: 1.15,
        action: 'finger',
        faceYaw: Math.PI,
        roomName: 'Exit Door',
        activityText: 'Biometric Finger Scan',
      },
      { x: -9.4, y: 0, z: -2.08, roomName: 'Main Door', activityText: 'Exiting Office' },
      { x: -12.4, y: 0, z: -2.08, roomName: 'Outside Building', activityText: 'Left for Home' },
    ];

    exitQueueStations.forEach((st, qIdx) => {
      const toHall = getRoomToLowerHallPts(st);
      toHall.push({ x: -2.5, y: 0, z: 0.8, roomName: 'Lower Hall' });
      closingWalkers.push(
        createArticulatedWalker(
          st.id,
          st.displayLabel,
          st.roomLabel,
          st.shirtColor,
          st.hairColor,
          Boolean(st.isFemale),
          1.4 + qIdx * 1.45,
          appendCommonExitPts(toHall),
          1.6
        )
      );
    });

    const ovijitExitBuilt = buildRouteSegments(
      appendCommonExitPts([
        { x: 5.05, y: 0, z: 1.45, roomName: 'Lounge', activityText: 'Leaving Sofa' },
        { x: -2.5, y: 0, z: 0.8, roomName: 'Lower Hall', activityText: 'Heading to Khata' },
      ]),
      1.6
    );

    let lastPhase: ResolvedOfficePhase | null = null;
    let phaseStartElapsed = 0;
    let lastReplaySeed = phaseReplaySeedRef.current;
    let lastOvijitRoundNonce = ovijitRoundNonceRef.current;
    let ovijitElapsedOffset = 0;
    let lastKhataLabelText = '';
    let lastFingerLabelText = '';
    let lastAppliedFov = 42;

    // Raycaster setup restricted to proxy layer 1
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const pointerNdc = new THREE.Vector2();
    let lastHoverCheck = 0;

    const getRaycastTargetFromPointer = (
      clientX: number,
      clientY: number
    ): { stationId: string | null; cctvId: string | null } => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (!rect.width || !rect.height) return { stationId: null, cctvId: null };
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(raycastTargets, false);
      if (hits.length > 0) {
        const cctvHit = hits.find((h) => Boolean(h.object.userData?.cctvId));
        if (cctvHit) {
          return {
            stationId: null,
            cctvId: (cctvHit.object.userData?.cctvId as string) || null,
          };
        }
        return {
          stationId: (hits[0].object.userData?.stationId as string) || null,
          cctvId: null,
        };
      }
      return { stationId: null, cctvId: null };
    };

    const handlePointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverCheck < 55) return;
      lastHoverCheck = now;
      const { stationId, cctvId } = getRaycastTargetFromPointer(e.clientX, e.clientY);
      renderer.domElement.style.cursor = stationId || cctvId ? 'pointer' : 'grab';
      setHoveredStationId((prev) => (prev === stationId ? prev : stationId));
    };

    let downPos = { x: 0, y: 0 };
    const handlePointerDown = (e: PointerEvent) => {
      downPos = { x: e.clientX, y: e.clientY };
    };
    const handlePointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
      if (dist > 6) return; // Ignore orbit drags
      const { stationId, cctvId } = getRaycastTargetFromPointer(e.clientX, e.clientY);
      if (cctvId) {
        handleSelectCctv(cctvId);
        return;
      }
      if (stationId) {
        const found = stationsRef.current.find((s) => s.id === stationId);
        if (found) handleFocusStation(found);
      }
    };

    renderer.domElement.addEventListener('pointermove', handlePointerMove);
    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);

    // Pre-compile shaders cleanly on GPU
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Resize Observer
    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (!w || !h) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    // Animation & HTML Label Projection Loop (Zero GC allocations per frame)
    let frameId = 0;
    const clock = new THREE.Clock();

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const projectToScreen = (worldPos: THREE.Vector3, w: number, h: number): LabelProjection => {
      _projVec.copy(worldPos).project(camera);
      const visible = _projVec.z >= -1 && _projVec.z <= 1;
      return {
        id: '',
        x: (_projVec.x * 0.5 + 0.5) * w,
        y: (-_projVec.y * 0.5 + 0.5) * h,
        visible,
      };
    };

    const setActorAnchor = (
      id: string,
      eyeX: number,
      eyeY: number,
      eyeZ: number,
      fwdX: number,
      fwdZ: number,
      lookYOffset = -0.1
    ) => {
      const lookDist = 1.6;
      const existing = actorCameraTargetRef.current[id];
      const lookX = eyeX + fwdX * lookDist;
      const lookY = eyeY + lookYOffset;
      const lookZ = eyeZ + fwdZ * lookDist;
      const roomOrbitX = eyeX - fwdX * 1.55 + 0.35;
      const roomOrbitY = eyeY + 1.05;
      const roomOrbitZ = eyeZ - fwdZ * 1.55 + 0.35;
      if (existing) {
        existing.eyeX = eyeX;
        existing.eyeY = eyeY;
        existing.eyeZ = eyeZ;
        existing.fwdX = fwdX;
        existing.fwdZ = fwdZ;
        existing.lookX = lookX;
        existing.lookY = lookY;
        existing.lookZ = lookZ;
        existing.roomOrbitX = roomOrbitX;
        existing.roomOrbitY = roomOrbitY;
        existing.roomOrbitZ = roomOrbitZ;
      } else {
        actorCameraTargetRef.current[id] = {
          eyeX,
          eyeY,
          eyeZ,
          fwdX,
          fwdZ,
          lookX,
          lookY,
          lookZ,
          roomOrbitX,
          roomOrbitY,
          roomOrbitZ,
        };
      }
    };

    const lastEyeFollow = {
      personId: null as string | null,
      snapNonce: -1,
      x: 0,
      y: 0,
      z: 0,
    };

    const lastCctvFollow = {
      cctvId: null as string | null,
      snapNonce: -1,
    };

    // Preallocated 3D world positions for live above-head employee name badges (zero GC in tick)
    const headWorldPositions: Record<string, THREE.Vector3> = {
      'actor-ovijit': new THREE.Vector3(5.05, 1.36, 0.86),
      'actor-khala': new THREE.Vector3(-0.25, 0.85, 6.75),
    };
    currentStations.forEach((st) => {
      const baseY = st.floorLevel === 'lower' ? 0 : UPPER_Y;
      headWorldPositions[st.id] = new THREE.Vector3(
        st.deskX + Math.sin(st.facingYaw) * 0.53,
        baseY + 1.44,
        st.deskZ + Math.cos(st.facingYaw) * 0.53
      );
    });
    const headActiveSet = new Set<string>();
    const setLiveHeadPos = (id: string, x: number, y: number, z: number) => {
      if (!headWorldPositions[id]) {
        headWorldPositions[id] = new THREE.Vector3(x, y, z);
      } else {
        headWorldPositions[id].set(x, y, z);
      }
      headActiveSet.add(id);
    };

    const resetWalkerLimbs = (wk: ArticulatedWalker) => {
      wk.body.position.y = 0;
      wk.upperBody.rotation.x = 0;
      wk.leftLeg.rotation.x = 0;
      wk.rightLeg.rotation.x = 0;
      wk.leftArm.rotation.set(0, 0, 0);
      wk.rightArm.rotation.set(0, 0, 0);
      wk.headGroup.rotation.set(0, 0, 0);
      if (wk.handPlateGroup) wk.handPlateGroup.visible = false;
      if (wk.handRiceMesh) wk.handRiceMesh.visible = false;
      if (wk.handCurryMesh) wk.handCurryMesh.visible = false;
    };

    const setPrayerPose = (wk: ArticulatedWalker, phaseSec: number, idxOffset: number) => {
      const cyc = (phaseSec + idxOffset * 0.04) % 14;
      wk.body.position.y = 0;
      wk.leftLeg.rotation.x = 0;
      wk.rightLeg.rotation.x = 0;
      wk.upperBody.rotation.x = 0;
      wk.headGroup.rotation.set(0.18, 0, 0);
      if (cyc < 5.5) {
        // Qiyam: Standing upright with hands folded cleanly on chest
        wk.leftArm.rotation.set(-0.92, 0, -0.32);
        wk.rightArm.rotation.set(-0.92, 0, 0.32);
      } else if (cyc < 7.8) {
        // Ruku: Bowing forward cleanly from waist
        wk.upperBody.rotation.x = 1.05;
        wk.leftArm.rotation.set(-0.62, 0, 0);
        wk.rightArm.rotation.set(-0.62, 0, 0);
        wk.headGroup.rotation.x = 0.05;
      } else if (cyc < 11.4) {
        // Sujud: Kneeling low onto prayer carpet
        wk.body.position.y = -0.36;
        wk.leftLeg.rotation.x = 1.25;
        wk.rightLeg.rotation.x = 1.25;
        wk.upperBody.rotation.x = 1.18;
        wk.leftArm.rotation.set(-1.1, 0, 0);
        wk.rightArm.rotation.set(-1.1, 0, 0);
        wk.headGroup.rotation.x = -0.2;
      } else {
        // Tashahhud / Sitting peacefully
        wk.body.position.y = -0.38;
        wk.leftLeg.rotation.x = 1.38;
        wk.rightLeg.rotation.x = 1.38;
        wk.upperBody.rotation.x = 0.04;
        wk.leftArm.rotation.set(-0.55, 0, 0);
        wk.rightArm.rotation.set(-0.55, 0, 0);
      }
    };

    const tick = () => {
      const delta = Math.min(0.05, clock.getDelta());
      const elapsed = clock.elapsedTime;

      const phase = resolvedPhaseRef.current;
      const closingMode = phase === 'closing';
      const prayerMode = phase === 'prayer';
      const lunchMode = phase === 'lunch';
      const curSeed = phaseReplaySeedRef.current;

      if (phase !== lastPhase || curSeed !== lastReplaySeed) {
        lastPhase = phase;
        lastReplaySeed = curSeed;
        phaseStartElapsed = elapsed;

        // Reset all dynamic actors & props cleanly before running new phase
        for (let i = 0; i < animatedOfficers.length; i++) {
          const off = animatedOfficers[i];
          if (off.personGroup) off.personGroup.visible = true;
          off.chairGroup.rotation.y = off.personGroup ? 0 : 0.28;
          if (off.lunchPlateGroup) off.lunchPlateGroup.visible = false;
          for (let m = 0; m < off.screenMeshes.length; m++) {
            off.screenMeshes[m].material = off.activeScreenMat;
          }
        }
        for (let w = 0; w < prayerWalkers.length; w++) {
          prayerWalkers[w].root.visible = false;
          resetWalkerLimbs(prayerWalkers[w]);
        }
        for (let w = 0; w < lunchWalkers.length; w++) {
          lunchWalkers[w].root.visible = false;
          resetWalkerLimbs(lunchWalkers[w]);
        }
        for (let w = 0; w < closingWalkers.length; w++) {
          closingWalkers[w].root.visible = false;
          resetWalkerLimbs(closingWalkers[w]);
        }
        ovijitRoot.visible = true;
      }

      // Trigger Ovijit immediate round preview on button click
      if (ovijitRoundNonceRef.current !== lastOvijitRoundNonce) {
        lastOvijitRoundNonce = ovijitRoundNonceRef.current;
        ovijitElapsedOffset = OVIJIT_ROUND_START_T - (elapsed % OVIJIT_PATROL_LOOP);
      }

      const phaseElapsed = Math.max(0, elapsed - phaseStartElapsed);

      // 1b. Room Lights, Sky Atmosphere & Kitchen Props
      const lightTarget = closingMode ? 0.04 : 1.8;
      for (let li = 0; li < officeCeilingLights.length; li++) {
        officeCeilingLights[li].intensity = THREE.MathUtils.damp(
          officeCeilingLights[li].intensity,
          lightTarget,
          closingMode ? 1.15 : 3.2,
          delta
        );
      }
      hemiLight.intensity = THREE.MathUtils.damp(
        hemiLight.intensity,
        closingMode ? 0.22 : 0.78,
        1.4,
        delta
      );
      keyLight.intensity = THREE.MathUtils.damp(
        keyLight.intensity,
        closingMode ? 0.36 : 1.75,
        1.4,
        delta
      );
      fillLight.intensity = THREE.MathUtils.damp(
        fillLight.intensity,
        closingMode ? 0.16 : 0.55,
        1.4,
        delta
      );
      receptionNightLight.intensity = THREE.MathUtils.damp(
        receptionNightLight.intensity,
        closingMode ? 0.85 : 0.0,
        2.0,
        delta
      );
      keyLight.color.lerp(closingMode ? _nightKeyColor : _dayKeyColor, Math.min(1, delta * 1.4));
      if (scene.background instanceof THREE.Color) {
        scene.background.lerp(closingMode ? _nightBgColor : _dayBgColor, Math.min(1, delta * 1.3));
      }
      if (scene.fog instanceof THREE.Fog && scene.background instanceof THREE.Color) {
        scene.fog.color.copy(scene.background);
      }

      const khalaCookingActive = khalaCookingRef.current && phase === 'active';
      flameMat.emissiveIntensity = khalaCookingActive ? 1.2 : lunchMode ? 0.45 : 0.04;
      potLid.visible = !lunchMode;
      tapWaterMesh.visible = lunchMode;

      // Keep track of which heads are visible & where overhead employee name pills sit
      const curSelectedPerson = selectedPersonIdRef.current;
      const curSelectedCctv = selectedCctvIdRef.current;
      const curPov = povModeRef.current;
      const headHiddenMap = new Map<string, THREE.Group>();
      headActiveSet.clear();
      cctvRecLedMat.emissiveIntensity = 0.45 + (Math.sin(elapsed * 4.2) * 0.5 + 0.5) * 1.15;

      // Build walker start/finish lookup maps
      const prayerWalkerById = new Map<string, ArticulatedWalker>();
      for (let w = 0; w < prayerWalkers.length; w++) {
        prayerWalkerById.set(prayerWalkers[w].personId, prayerWalkers[w]);
      }
      const lunchWalkerById = new Map<string, ArticulatedWalker>();
      for (let w = 0; w < lunchWalkers.length; w++) {
        lunchWalkerById.set(lunchWalkers[w].personId, lunchWalkers[w]);
      }
      const closingWalkerById = new Map<string, ArticulatedWalker>();
      for (let w = 0; w < closingWalkers.length; w++) {
        closingWalkerById.set(closingWalkers[w].personId, closingWalkers[w]);
      }

      // 2. Seated Officers & Desk Behavior Across Phases
      const curSelected = selectedIdRef.current;
      const curHovered = hoveredIdRef.current;
      const curUserId = currentEmpIdRef.current;

      for (let i = 0; i < animatedOfficers.length; i++) {
        const off = animatedOfficers[i];
        off.headGroup.visible = true;
        const st = stationsRef.current[i];
        if (!st) continue;

        const mappedIp = ipByStationRef.current.get(off.stationId);
        const ipOnline = mappedIp ? mappedIp.status === 'online' : true;
        const isCurrentUser = Boolean(st.employeeId && st.employeeId === curUserId);
        const isFocus =
          off.stationId === curSelected ||
          off.stationId === curHovered ||
          off.stationId === curSelectedPerson;
        const mat = off.ringMesh.material as THREE.MeshBasicMaterial;
        const t = elapsed * 2.4 + off.phaseOffset;

        // Determine if seated officer is temporarily away at Jamaat, Kitchen Lunch, or Left for Home
        const pw = prayerMode ? prayerWalkerById.get(off.stationId) : undefined;
        const lw = lunchMode ? lunchWalkerById.get(off.stationId) : undefined;
        const cwWalk = closingMode ? closingWalkerById.get(off.stationId) : undefined;

        let isSeatedHere = Boolean(off.personGroup);
        let isEatingAtDesk = false;

        if (prayerMode && pw) {
          if (phaseElapsed >= pw.startDelay) {
            isSeatedHere = false;
          }
        } else if (lunchMode && lw) {
          const localL = phaseElapsed - lw.startDelay;
          if (localL >= 0 && localL <= lw.totalDuration) {
            isSeatedHere = false;
          } else if (localL > lw.totalDuration) {
            isSeatedHere = true;
            isEatingAtDesk = true;
          }
        } else if (closingMode && cwWalk) {
          if (phaseElapsed >= Math.max(0.4, cwWalk.startDelay - 0.9)) {
            for (let m = 0; m < off.screenMeshes.length; m++) {
              off.screenMeshes[m].material = screenOffMat;
            }
          }
          if (phaseElapsed >= cwWalk.startDelay) {
            isSeatedHere = false;
          }
        }

        if (off.personGroup) {
          off.personGroup.visible = isSeatedHere;
          off.chairGroup.rotation.y = isSeatedHere ? 0 : 0.34;
        }
        if (off.lunchPlateGroup) {
          off.lunchPlateGroup.visible = lunchMode && isEatingAtDesk;
        }

        if (isSeatedHere && off.personGroup) {
          headHiddenMap.set(off.stationId, off.headGroup);
          if (isEatingAtDesk) {
            off.headGroup.rotation.set(0.24, Math.sin(t * 0.5) * 0.08, 0);
            off.leftArm.rotation.x = 0.05;
            off.rightArm.rotation.x = -0.45 + Math.sin(elapsed * 4.2 + i) * 0.28;
          } else if (!closingMode && ipOnline) {
            off.headGroup.rotation.y = Math.sin(t * 0.42) * 0.14;
            off.headGroup.rotation.x = 0.08 + Math.sin(t * 0.7) * 0.03;
            off.leftArm.rotation.x = Math.sin(t * 4.2) * 0.09;
            off.rightArm.rotation.x = Math.cos(t * 4.5) * 0.09;
            off.torsoMesh.scale.y = 1 + Math.sin(t * 1.1) * 0.012;
          } else {
            off.headGroup.rotation.set(0.05, 0, 0);
            off.leftArm.rotation.x = 0;
            off.rightArm.rotation.x = 0;
          }

          // Update Eye-Level Anchor & Overhead Name Badge when seated
          const seatX = off.deskX + Math.sin(off.facingYaw) * 0.53;
          const seatZ = off.deskZ + Math.cos(off.facingYaw) * 0.53;
          const fwdX = -Math.sin(off.facingYaw);
          const fwdZ = -Math.cos(off.facingYaw);
          setActorAnchor(off.stationId, seatX, off.deskY + 1.09, seatZ, fwdX, fwdZ, -0.14);
          setLiveHeadPos(off.stationId, seatX, off.deskY + 1.44, seatZ);

          if (!st.isOpenDesk && !st.patrolRoaming) {
            const stayForPrayer = prayerMode && (st.id === 'st-choity' || st.id === 'st-ovi');
            liveDirectoryRef.current[off.stationId] = {
              currentRoom: off.roomLabel,
              activity: isEatingAtDesk
                ? 'Eating Lunch at Desk'
                : stayForPrayer
                ? 'Seated at Desk (Jamaat)'
                : mappedIp && !ipOnline
                ? 'PC Offline'
                : 'Working at Desk',
              tone: isEatingAtDesk
                ? 'amber'
                : stayForPrayer
                ? 'sky'
                : mappedIp && !ipOnline
                ? 'slate'
                : 'emerald',
            };
          }
        } else if (st.liveStatus === 'on_leave' && !st.isOpenDesk && !st.patrolRoaming) {
          const seatX = off.deskX + Math.sin(off.facingYaw) * 0.53;
          const seatZ = off.deskZ + Math.cos(off.facingYaw) * 0.53;
          setActorAnchor(
            off.stationId,
            seatX,
            off.deskY + 1.09,
            seatZ,
            -Math.sin(off.facingYaw),
            -Math.cos(off.facingYaw),
            -0.14
          );
          liveDirectoryRef.current[off.stationId] = {
            currentRoom: 'On Leave',
            activity: st.statusDetail,
            tone: 'rose',
          };
        }

        // Screen & Beacon Visuals
        if (!closingMode) {
          if (mappedIp) {
            for (let m = 0; m < off.screenMeshes.length; m++) {
              off.screenMeshes[m].material = ipOnline ? off.activeScreenMat : screenOffMat;
            }
            if (ipOnline) {
              off.beaconMat.color.setHex(0x10b981);
              off.beaconMat.emissive.setHex(0x10b981);
              off.beaconMat.emissiveIntensity = 1.65;
              mat.color.setHex(isFocus ? 0xc49635 : 0x10b981);
              mat.opacity = isFocus ? 0.95 : 0.72;
            } else {
              off.beaconMat.color.setHex(0x94a3b8);
              off.beaconMat.emissive.setHex(0xef4444);
              off.beaconMat.emissiveIntensity = 0.18;
              mat.color.setHex(isFocus ? 0xc49635 : 0xef4444);
              mat.opacity = isFocus ? 0.85 : 0.25;
            }
          } else {
            for (let m = 0; m < off.screenMeshes.length; m++) {
              off.screenMeshes[m].material = off.activeScreenMat;
            }
            off.beaconMat.color.setHex(0x38bdf8);
            off.beaconMat.emissive.setHex(0x38bdf8);
            off.beaconMat.emissiveIntensity = 0.45;
            mat.color.setHex(isCurrentUser ? 0xc49635 : 0x0ea5e9);
            mat.opacity = isFocus ? 0.95 : isCurrentUser ? 0.72 : 0.0;
          }
        } else {
          off.beaconMat.emissiveIntensity = 0.05;
          mat.opacity = isFocus ? 0.9 : 0.0;
        }
      }

      // 2a. MD Sir Room Executive Monitor State
      mdMon.material = closingMode ? screenOffMat : leadScreenMat;

      // 2b. Baranda AC Condenser Fans
      const acSpeed = closingMode ? Math.max(0, 1 - phaseElapsed / 4) * 6.5 : 6.5;
      for (let a = 0; a < acFanRotors.length; a++) {
        acFanRotors[a].rotation.z += delta * acSpeed;
      }

      // 2c. Khala Dynamic State: Cooking (11AM-1PM) vs Serving Curry (1:08-1:30PM) vs Sleeping on Bed in Ovijit Room
      khalaHeadGrp.visible = true;
      if (lunchMode) {
        napNook.visible = false;
        khalaGrp.position.set(4.15, 0, 9.78);
        khalaGrp.rotation.set(0, 0, 0); // Facing -Z toward staff queuing with plates
        kRightArm.rotation.x = -0.5 + Math.sin(elapsed * 5.2) * 0.22;
        kRightArm.rotation.z = 0;
        kTorso.scale.z = 1;
        headHiddenMap.set('actor-khala', khalaHeadGrp);
        setActorAnchor('actor-khala', 4.15, 1.32, 9.78, 0, -1, -0.18);
        setLiveHeadPos('actor-khala', 4.15, 1.62, 9.78);
        liveDirectoryRef.current['actor-khala'] = {
          currentRoom: 'Kitchen',
          activity: 'Serving Curry (Torkari)',
          tone: 'amber',
        };
      } else if (khalaCookingActive) {
        napNook.visible = false;
        khalaGrp.position.set(4.15, 0, 9.75);
        khalaGrp.rotation.set(0, Math.PI, 0); // Facing +Z Chula stove
        kRightArm.rotation.x = Math.sin(elapsed * 4.5) * 0.16;
        kRightArm.rotation.z = Math.cos(elapsed * 3.5) * 0.1;
        kTorso.scale.z = 1;
        headHiddenMap.set('actor-khala', khalaHeadGrp);
        setActorAnchor('actor-khala', 4.15, 1.32, 9.75, 0, 1, -0.18);
        setLiveHeadPos('actor-khala', 4.15, 1.62, 9.75);
        liveDirectoryRef.current['actor-khala'] = {
          currentRoom: 'Kitchen',
          activity: 'Cooking at Chula (11AM–1PM)',
          tone: 'emerald',
        };
      } else {
        napNook.visible = true;
        khalaGrp.position.set(-0.25, 0.42, 6.65);
        khalaGrp.rotation.set(Math.PI / 2, 0, 0);
        kRightArm.rotation.set(0, 0, 0);
        kTorso.scale.z = 1 + Math.sin(elapsed * 1.6) * 0.025;
        headHiddenMap.set('actor-khala', khalaHeadGrp);
        setActorAnchor('actor-khala', -0.25, 0.56, 6.65, 0, 1, 0.08);
        setLiveHeadPos('actor-khala', -0.25, 0.86, 6.75);
        liveDirectoryRef.current['actor-khala'] = {
          currentRoom: 'Ovijit Room (Bed)',
          activity: closingMode ? 'Off Duty / Resting' : 'Sleeping / Resting (No Duty)',
          tone: 'slate',
        };
      }

      // 2d. Ovijit Across All Phases
      oHeadGrp.visible = true;
      oServeSpoon.visible = false;
      oPhoneGrp.visible = false;
      let activeSigningName = '';
      let activeFingerName = '';

      if (prayerMode) {
        // Ovijit joins Jamaat prayer via ovijitPrayerWalker
        ovijitRoot.visible = false;
      } else if (lunchMode) {
        // Ovijit stands at Kitchen Rice Cauldron serving Rice (vath) to staff
        ovijitRoot.visible = true;
        oServeSpoon.visible = true;
        ovijitRoot.position.set(5.55, 0, 9.75);
        ovijitRoot.rotation.y = Math.PI; // Facing -Z toward queue
        ovijitBody.position.y = 0;
        ovijitUpper.rotation.x = 0;
        oLeftLeg.rotation.x = 0;
        oRightLeg.rotation.x = 0;
        oLeftArm.rotation.set(-0.25, 0, 0);
        oRightArm.rotation.set(-0.75 + Math.sin(elapsed * 5.0) * 0.24, 0, 0);
        oHeadGrp.rotation.set(0.15, Math.sin(elapsed * 1.6) * 0.15, 0);
        headHiddenMap.set('actor-ovijit', oHeadGrp);
        setActorAnchor('actor-ovijit', 5.55, 1.26, 9.75, 0, -1, -0.18);
        setLiveHeadPos('actor-ovijit', 5.55, 1.58, 9.75);
        liveDirectoryRef.current['actor-ovijit'] = {
          currentRoom: 'Kitchen',
          activity: 'Serving Rice (Vath) · 1:08–1:30',
          tone: 'amber',
        };
      } else if (closingMode) {
        const oDelay = 2.6;
        const oLocal = phaseElapsed - oDelay;
        if (oLocal < 0) {
          ovijitRoot.visible = true;
          ovijitRoot.position.set(5.05, 0, 0.86);
          ovijitRoot.rotation.y = 0;
          setActorAnchor('actor-ovijit', 5.05, 1.06, 0.86, 0, 1, -0.05);
          setLiveHeadPos('actor-ovijit', 5.05, 1.38, 0.86);
          liveDirectoryRef.current['actor-ovijit'] = {
            currentRoom: 'Lounge Sofa',
            activity: 'Preparing to Leave',
            tone: 'slate',
          };
        } else if (oLocal <= ovijitExitBuilt.totalDuration) {
          ovijitRoot.visible = true;
          let seg = ovijitExitBuilt.segments[ovijitExitBuilt.segments.length - 1];
          for (let s = 0; s < ovijitExitBuilt.segments.length; s++) {
            if (oLocal <= ovijitExitBuilt.segments[s].tEnd) {
              seg = ovijitExitBuilt.segments[s];
              break;
            }
          }
          const sf = THREE.MathUtils.clamp(
            (oLocal - seg.tStart) / Math.max(0.01, seg.tEnd - seg.tStart),
            0,
            1
          );
          const wx = THREE.MathUtils.lerp(seg.ax, seg.bx, sf);
          const wy = THREE.MathUtils.lerp(seg.ay, seg.by, sf);
          const wz = THREE.MathUtils.lerp(seg.az, seg.bz, sf);
          ovijitRoot.position.set(wx, wy, wz);
          ovijitRoot.rotation.y = seg.yaw;
          ovijitUpper.rotation.x = 0;
          if (seg.action === 'sign') {
            activeSigningName = 'Ovijit';
            ovijitBody.position.y = 0;
            oLeftLeg.rotation.x = 0;
            oRightLeg.rotation.x = 0;
            oLeftArm.rotation.x = -0.2;
            oRightArm.rotation.x = -0.85 + Math.sin(elapsed * 9) * 0.14;
          } else if (seg.action === 'finger') {
            activeFingerName = 'Ovijit';
            ovijitBody.position.y = 0;
            oLeftLeg.rotation.x = 0;
            oRightLeg.rotation.x = 0;
            oLeftArm.rotation.x = 0;
            oRightArm.rotation.x = -1.35;
          } else {
            const st = Math.sin(elapsed * 5.2);
            ovijitBody.position.y = Math.abs(st) * 0.025;
            oLeftLeg.rotation.x = st * 0.45;
            oRightLeg.rotation.x = -st * 0.45;
            oLeftArm.rotation.x = -st * 0.35;
            oRightArm.rotation.x = st * 0.35;
          }
          headHiddenMap.set('actor-ovijit', oHeadGrp);
          setActorAnchor('actor-ovijit', wx, wy + 1.26, wz, Math.sin(seg.yaw), Math.cos(seg.yaw), -0.08);
          setLiveHeadPos('actor-ovijit', wx, wy + 1.56, wz);
          liveDirectoryRef.current['actor-ovijit'] = {
            currentRoom: seg.roomName || 'Reception',
            activity: seg.activityText || 'Heading Home',
            tone: 'rose',
          };
        } else {
          ovijitRoot.visible = false;
          liveDirectoryRef.current['actor-ovijit'] = {
            currentRoom: 'Left Office',
            activity: 'Signed Out & Finger Scanned',
            tone: 'slate',
          };
        }
      } else {
        // Active Work Hours: Sits on Cream Sofa scrolling smartphone, walks every 5 minutes (300s) for room rounds
        ovijitRoot.visible = true;
        const cycleT = (elapsed + ovijitElapsedOffset) % OVIJIT_PATROL_LOOP;
        let wpA = OVIJIT_WAYPOINTS[0];
        let wpB = OVIJIT_WAYPOINTS[1];
        for (let w = 0; w < OVIJIT_WAYPOINTS.length - 1; w++) {
          if (cycleT >= OVIJIT_WAYPOINTS[w].t && cycleT <= OVIJIT_WAYPOINTS[w + 1].t) {
            wpA = OVIJIT_WAYPOINTS[w];
            wpB = OVIJIT_WAYPOINTS[w + 1];
            break;
          }
        }
        const span = Math.max(0.01, wpB.t - wpA.t);
        const frac = (cycleT - wpA.t) / span;
        const isSittingPhone = wpA.mode === 'phone' && wpB.mode === 'phone';
        const isAssistPause = wpA.mode === 'assist' && wpB.mode === 'assist';

        const ox = THREE.MathUtils.lerp(wpA.x, wpB.x, frac);
        const oy = THREE.MathUtils.lerp(wpA.y, wpB.y, frac);
        const oz = THREE.MathUtils.lerp(wpA.z, wpB.z, frac);
        ovijitRoot.position.set(ox, oy, oz);

        const moveYaw =
          isSittingPhone || isAssistPause ? wpA.yaw : Math.atan2(wpB.x - wpA.x, wpB.z - wpA.z);
        ovijitRoot.rotation.y = moveYaw;
        ovijitUpper.rotation.x = 0;

        if (isSittingPhone) {
          oPhoneGrp.visible = true;
          ovijitBody.position.y = -0.24;
          oLeftLeg.rotation.x = -Math.PI * 0.45;
          oRightLeg.rotation.x = -Math.PI * 0.45;
          oLeftArm.rotation.set(-0.92, 0, -0.15);
          oRightArm.rotation.set(-0.98 + Math.sin(elapsed * 3.8) * 0.04, 0, 0.15);
          oHeadGrp.rotation.set(0.32, Math.sin(elapsed * 0.9) * 0.08, 0);
        } else if (isAssistPause) {
          ovijitBody.position.y = 0;
          oLeftLeg.rotation.x = 0;
          oRightLeg.rotation.x = 0;
          oLeftArm.rotation.set(-0.15, 0, 0);
          oRightArm.rotation.set(-0.45 + Math.sin(elapsed * 3.5) * 0.14, 0, 0);
          oHeadGrp.rotation.set(0.05, Math.sin(elapsed * 2.1) * 0.35, 0);
        } else {
          const stride = Math.sin(elapsed * 7.2);
          ovijitBody.position.y = Math.abs(stride) * 0.03;
          oLeftLeg.rotation.x = stride * 0.52;
          oRightLeg.rotation.x = -stride * 0.52;
          oLeftArm.rotation.set(-stride * 0.42, 0, 0);
          oRightArm.rotation.set(stride * 0.42, 0, 0);
          oHeadGrp.rotation.set(0.04, Math.sin(elapsed * 1.5) * 0.1, 0);
        }

        headHiddenMap.set('actor-ovijit', oHeadGrp);
        const eyeY = oy + (isSittingPhone ? 1.02 : 1.26);
        setActorAnchor(
          'actor-ovijit',
          ox,
          eyeY,
          oz,
          Math.sin(moveYaw),
          Math.cos(moveYaw),
          isSittingPhone ? -0.32 : -0.1
        );
        setLiveHeadPos('actor-ovijit', ox, oy + (isSittingPhone ? 1.36 : 1.56), oz);
        const minsLeft = Math.max(0, Math.ceil((OVIJIT_ROUND_START_T - cycleT) / 60));
        liveDirectoryRef.current['actor-ovijit'] = {
          currentRoom: wpA.room,
          activity: isSittingPhone
            ? `Using Phone (Round in ${minsLeft}m)`
            : wpA.activity,
          tone: isSittingPhone ? 'violet' : 'emerald',
        };
      }

      // 2e. Animate 1:00 PM Jamaat Walkers (Everyone except MD Sir, Choity & Ovi)
      if (prayerMode) {
        for (let w = 0; w < prayerWalkers.length; w++) {
          const wk = prayerWalkers[w];
          wk.headGroup.visible = true;
          const localT = phaseElapsed - wk.startDelay;
          if (localT < 0) {
            wk.root.visible = false;
            continue;
          }
          wk.root.visible = true;
          if (localT >= wk.totalDuration) {
            wk.root.position.set(wk.endX, wk.endY, wk.endZ);
            wk.root.rotation.y = wk.endYaw;
            setPrayerPose(wk, elapsed, w);
            headHiddenMap.set(wk.personId, wk.headGroup);
            const eyeY = wk.endY + 1.24 + wk.body.position.y;
            setActorAnchor(
              wk.personId,
              wk.endX,
              eyeY,
              wk.endZ,
              Math.sin(wk.endYaw),
              Math.cos(wk.endYaw),
              -0.25
            );
            setLiveHeadPos(wk.personId, wk.endX, wk.endY + 1.52 + wk.body.position.y, wk.endZ);
            liveDirectoryRef.current[wk.personId] = {
              currentRoom: 'Prayer Area',
              activity: w === 0 ? 'Leading Jamaat (Imam)' : 'Praying Jamaat',
              tone: 'violet',
            };
          } else {
            let seg = wk.segments[wk.segments.length - 1];
            for (let s = 0; s < wk.segments.length; s++) {
              if (localT <= wk.segments[s].tEnd) {
                seg = wk.segments[s];
                break;
              }
            }
            const sf = THREE.MathUtils.clamp(
              (localT - seg.tStart) / Math.max(0.01, seg.tEnd - seg.tStart),
              0,
              1
            );
            const wx = THREE.MathUtils.lerp(seg.ax, seg.bx, sf);
            const wy = THREE.MathUtils.lerp(seg.ay, seg.by, sf);
            const wz = THREE.MathUtils.lerp(seg.az, seg.bz, sf);
            wk.root.position.set(wx, wy, wz);
            wk.root.rotation.y = seg.yaw;
            if (seg.action === 'pray') {
              setPrayerPose(wk, elapsed, w);
            } else {
              const stride = Math.sin(elapsed * 5.6 + w * 0.6);
              wk.body.position.y = Math.abs(stride) * 0.025;
              wk.upperBody.rotation.x = 0;
              wk.leftLeg.rotation.x = stride * 0.45;
              wk.rightLeg.rotation.x = -stride * 0.45;
              wk.leftArm.rotation.set(-stride * 0.35, 0, 0);
              wk.rightArm.rotation.set(stride * 0.35, 0, 0);
              wk.headGroup.rotation.set(0, 0, 0);
            }
            headHiddenMap.set(wk.personId, wk.headGroup);
            setActorAnchor(
              wk.personId,
              wx,
              wy + 1.24,
              wz,
              Math.sin(seg.yaw),
              Math.cos(seg.yaw),
              -0.1
            );
            setLiveHeadPos(wk.personId, wx, wy + 1.54 + wk.body.position.y, wz);
            liveDirectoryRef.current[wk.personId] = {
              currentRoom: seg.roomName || 'Upper Terrace',
              activity: 'Going for Jamaat',
              tone: 'violet',
            };
          }
        }
      }

      // 2f. Animate 1:08–1:30 PM Lunch Walkers (Plate -> Wash Hands -> Rice -> Curry -> Desk)
      if (lunchMode) {
        for (let w = 0; w < lunchWalkers.length; w++) {
          const wk = lunchWalkers[w];
          wk.headGroup.visible = true;
          const localT = phaseElapsed - wk.startDelay;
          if (localT < 0 || localT > wk.totalDuration) {
            wk.root.visible = false;
            continue;
          }
          wk.root.visible = true;
          let segIdx = wk.segments.length - 1;
          for (let s = 0; s < wk.segments.length; s++) {
            if (localT <= wk.segments[s].tEnd) {
              segIdx = s;
              break;
            }
          }
          const seg = wk.segments[segIdx];
          const sf = THREE.MathUtils.clamp(
            (localT - seg.tStart) / Math.max(0.01, seg.tEnd - seg.tStart),
            0,
            1
          );
          const wx = THREE.MathUtils.lerp(seg.ax, seg.bx, sf);
          const wy = THREE.MathUtils.lerp(seg.ay, seg.by, sf);
          const wz = THREE.MathUtils.lerp(seg.az, seg.bz, sf);
          wk.root.position.set(wx, wy, wz);
          wk.root.rotation.y = seg.yaw;

          // Progressive handheld food state based on which Kitchen stations have been reached
          let hasPlate = false;
          let hasRice = false;
          let hasCurry = false;
          for (let ps = 0; ps <= segIdx; ps++) {
            const act = wk.segments[ps].action;
            if (act === 'plate') hasPlate = true;
            if (act === 'rice') hasRice = true;
            if (act === 'curry') hasCurry = true;
          }
          if (wk.handPlateGroup) {
            wk.handPlateGroup.visible = hasPlate && seg.action !== 'wash';
          }
          if (wk.handRiceMesh) wk.handRiceMesh.visible = hasRice;
          if (wk.handCurryMesh) wk.handCurryMesh.visible = hasCurry;

          wk.upperBody.rotation.x = 0;
          if (seg.action === 'wash') {
            wk.body.position.y = 0;
            wk.upperBody.rotation.x = 0.25;
            wk.leftLeg.rotation.x = 0;
            wk.rightLeg.rotation.x = 0;
            wk.leftArm.rotation.set(-0.95 + Math.sin(elapsed * 9) * 0.12, 0, -0.18);
            wk.rightArm.rotation.set(-0.95 - Math.sin(elapsed * 9) * 0.12, 0, 0.18);
            wk.headGroup.rotation.set(0.28, 0, 0);
          } else if (seg.action === 'plate' || seg.action === 'rice' || seg.action === 'curry') {
            wk.body.position.y = 0;
            wk.leftLeg.rotation.x = 0;
            wk.rightLeg.rotation.x = 0;
            wk.leftArm.rotation.set(-0.85, 0, -0.14);
            wk.rightArm.rotation.set(-0.85, 0, 0.14);
            wk.headGroup.rotation.set(0.2, 0, 0);
          } else {
            const stride = Math.sin(elapsed * 5.2 + w * 0.6);
            wk.body.position.y = Math.abs(stride) * 0.025;
            wk.leftLeg.rotation.x = stride * 0.45;
            wk.rightLeg.rotation.x = -stride * 0.45;
            if (hasPlate) {
              wk.leftArm.rotation.set(-0.85, 0, -0.12);
              wk.rightArm.rotation.set(-0.85, 0, 0.12);
            } else {
              wk.leftArm.rotation.set(-stride * 0.35, 0, 0);
              wk.rightArm.rotation.set(stride * 0.35, 0, 0);
            }
            wk.headGroup.rotation.set(0, 0, 0);
          }

          headHiddenMap.set(wk.personId, wk.headGroup);
          setActorAnchor(
            wk.personId,
            wx,
            wy + 1.24,
            wz,
            Math.sin(seg.yaw),
            Math.cos(seg.yaw),
            seg.action === 'wash' ? -0.35 : -0.14
          );
          setLiveHeadPos(wk.personId, wx, wy + 1.54 + wk.body.position.y, wz);
          liveDirectoryRef.current[wk.personId] = {
            currentRoom: seg.roomName || 'Kitchen',
            activity: seg.activityText || 'Getting Lunch',
            tone: 'amber',
          };
        }
      }

      // 2g. Animate Staggered Closing Walkers (4:15 PM Exit -> Sign Khata -> Finger Scan -> Exit)
      if (closingMode) {
        for (let w = 0; w < closingWalkers.length; w++) {
          const wk = closingWalkers[w];
          wk.headGroup.visible = true;
          const localT = phaseElapsed - wk.startDelay;
          if (localT < 0) {
            wk.root.visible = false;
            continue;
          }
          if (localT > wk.totalDuration) {
            wk.root.visible = false;
            liveDirectoryRef.current[wk.personId] = {
              currentRoom: 'Left Office',
              activity: 'Signed Out & Finger Scanned',
              tone: 'slate',
            };
            continue;
          }
          wk.root.visible = true;
          let seg = wk.segments[wk.segments.length - 1];
          for (let s = 0; s < wk.segments.length; s++) {
            if (localT <= wk.segments[s].tEnd) {
              seg = wk.segments[s];
              break;
            }
          }
          const sf = THREE.MathUtils.clamp(
            (localT - seg.tStart) / Math.max(0.01, seg.tEnd - seg.tStart),
            0,
            1
          );
          const wx = THREE.MathUtils.lerp(seg.ax, seg.bx, sf);
          const wy = THREE.MathUtils.lerp(seg.ay, seg.by, sf);
          const wz = THREE.MathUtils.lerp(seg.az, seg.bz, sf);
          wk.root.position.set(wx, wy, wz);
          wk.root.rotation.y = seg.yaw;
          wk.upperBody.rotation.x = 0;

          if (seg.action === 'sign') {
            activeSigningName = wk.displayLabel;
            wk.body.position.y = 0;
            wk.leftLeg.rotation.x = 0;
            wk.rightLeg.rotation.x = 0;
            wk.leftArm.rotation.set(-0.18, 0, 0);
            wk.rightArm.rotation.set(-0.88 + Math.sin(elapsed * 9.5 + w) * 0.14, 0, 0);
            wk.headGroup.rotation.set(0.25, 0, 0);
          } else if (seg.action === 'finger') {
            activeFingerName = wk.displayLabel;
            wk.body.position.y = 0;
            wk.leftLeg.rotation.x = 0;
            wk.rightLeg.rotation.x = 0;
            wk.leftArm.rotation.set(0, 0, 0);
            wk.rightArm.rotation.set(-1.35, 0, 0);
            wk.headGroup.rotation.set(0, 0, 0);
          } else {
            const stride = Math.sin(elapsed * 5.2 + w * 0.7);
            wk.body.position.y = Math.abs(stride) * 0.025;
            wk.leftLeg.rotation.x = stride * 0.45;
            wk.rightLeg.rotation.x = -stride * 0.45;
            wk.leftArm.rotation.set(-stride * 0.35, 0, 0);
            wk.rightArm.rotation.set(stride * 0.35, 0, 0);
            wk.headGroup.rotation.set(0, 0, 0);
          }

          headHiddenMap.set(wk.personId, wk.headGroup);
          setActorAnchor(
            wk.personId,
            wx,
            wy + 1.24,
            wz,
            Math.sin(seg.yaw),
            Math.cos(seg.yaw),
            -0.1
          );
          setLiveHeadPos(wk.personId, wx, wy + 1.54 + wk.body.position.y, wz);
          liveDirectoryRef.current[wk.personId] = {
            currentRoom: seg.roomName || 'Reception',
            activity: seg.activityText || 'Heading Home',
            tone: 'rose',
          };
        }
      }

      // 3. Camera Controller: Stationary 360° Eye-Level POV | Doorway CCTV Full-Room View | Room View | Overview
      const targetFov =
        curPov === 'eye' ? eyeFovRef.current : curPov === 'cctv' ? cctvFovRef.current : 42;
      if (Math.abs(camera.fov - targetFov) > 0.1) {
        camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 7, delta);
        camera.updateProjectionMatrix();
        lastAppliedFov = camera.fov;
      } else if (Math.abs(lastAppliedFov - targetFov) > 0.1) {
        camera.fov = targetFov;
        camera.updateProjectionMatrix();
        lastAppliedFov = targetFov;
      }

      if (curPov === 'eye' || curPov === 'cctv') {
        controls.minDistance = 0.02;
        controls.maxDistance = 0.032;
        controls.enableZoom = false;
        controls.enablePan = false;
        controls.rotateSpeed = -0.55;
        controls.minPolarAngle = 0.06;
        controls.maxPolarAngle = Math.PI - 0.06;
      } else {
        controls.minDistance = 2.6;
        controls.maxDistance = 30;
        controls.enableZoom = true;
        controls.enablePan = true;
        controls.rotateSpeed = 1.0;
        controls.minPolarAngle = 0.18;
        controls.maxPolarAngle = Math.PI * 0.455;
      }

      const goal = cameraGoalRef.current;
      const activeAnchor = curSelectedPerson
        ? actorCameraTargetRef.current[curSelectedPerson]
        : undefined;
      const activeCctvSpec = curSelectedCctv
        ? CCTV_CAMERAS.find((c) => c.id === curSelectedCctv)
        : undefined;

      if (curPov === 'cctv' && activeCctvSpec) {
        lastEyeFollow.personId = null;
        goal.active = false;
        const needCctvSnap =
          lastCctvFollow.cctvId !== curSelectedCctv ||
          lastCctvFollow.snapNonce !== cctvSnapNonceRef.current;
        if (needCctvSnap) {
          _lookVecTmp
            .set(
              activeCctvSpec.lookAt[0] - activeCctvSpec.lensPos[0],
              activeCctvSpec.lookAt[1] - activeCctvSpec.lensPos[1],
              activeCctvSpec.lookAt[2] - activeCctvSpec.lensPos[2]
            )
            .normalize()
            .multiplyScalar(0.025);
          controls.target.set(...activeCctvSpec.lensPos);
          camera.position.copy(controls.target).sub(_lookVecTmp);
        } else {
          _lookVecTmp.copy(camera.position).sub(controls.target);
          if (_lookVecTmp.lengthSq() < 1e-6) {
            _lookVecTmp.set(0, 0.25, 0.25);
          }
          _lookVecTmp.normalize().multiplyScalar(0.025);
          controls.target.set(...activeCctvSpec.lensPos);
          camera.position.copy(controls.target).add(_lookVecTmp);
        }
        lastCctvFollow.cctvId = curSelectedCctv;
        lastCctvFollow.snapNonce = cctvSnapNonceRef.current;
      } else if (curPov === 'eye' && activeAnchor) {
        lastCctvFollow.cctvId = null;
        goal.active = false;
        const needSnap =
          lastEyeFollow.personId !== curSelectedPerson ||
          lastEyeFollow.snapNonce !== eyeSnapNonceRef.current;
        if (needSnap) {
          const fx = activeAnchor.fwdX || 0;
          const fz = activeAnchor.fwdZ || -1;
          controls.target.set(activeAnchor.eyeX, activeAnchor.eyeY, activeAnchor.eyeZ);
          camera.position.set(
            activeAnchor.eyeX - fx * 0.025,
            activeAnchor.eyeY + 0.004,
            activeAnchor.eyeZ - fz * 0.025
          );
        } else {
          // Keep user's 360-degree look angle locked strictly onto the person's stationary eye point
          _lookVecTmp.copy(camera.position).sub(controls.target);
          if (_lookVecTmp.lengthSq() < 1e-6) {
            _lookVecTmp.set(-(activeAnchor.fwdX || 0), 0.004, -(activeAnchor.fwdZ || -1));
          }
          _lookVecTmp.normalize().multiplyScalar(0.025);
          controls.target.set(activeAnchor.eyeX, activeAnchor.eyeY, activeAnchor.eyeZ);
          camera.position.copy(controls.target).add(_lookVecTmp);
        }
        lastEyeFollow.personId = curSelectedPerson;
        lastEyeFollow.snapNonce = eyeSnapNonceRef.current;
        lastEyeFollow.x = activeAnchor.eyeX;
        lastEyeFollow.y = activeAnchor.eyeY;
        lastEyeFollow.z = activeAnchor.eyeZ;
      } else {
        lastEyeFollow.personId = null;
        lastCctvFollow.cctvId = null;
        if (goal.active) {
          _targetCamPos.set(...goal.pos);
          _targetControlsLook.set(...goal.target);
          camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetCamPos.x, 5.5, delta);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetCamPos.y, 5.5, delta);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetCamPos.z, 5.5, delta);
          controls.target.x = THREE.MathUtils.damp(controls.target.x, _targetControlsLook.x, 5.5, delta);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, _targetControlsLook.y, 5.5, delta);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, _targetControlsLook.z, 5.5, delta);

          if (
            camera.position.distanceTo(_targetCamPos) < 0.04 &&
            controls.target.distanceTo(_targetControlsLook) < 0.04
          ) {
            goal.active = false;
          }
        }
      }

      controls.update();
      if (curPov !== 'eye' && curPov !== 'cctv' && camera.position.y < 0.25) {
        camera.position.y = 0.25;
      }

      // Hide ONLY the selected target's head mesh when camera is inside their Eye-Level POV
      if (curPov === 'eye' && curSelectedPerson && activeAnchor) {
        const hGrp = headHiddenMap.get(curSelectedPerson);
        _eyeVecTmp.set(activeAnchor.eyeX, activeAnchor.eyeY, activeAnchor.eyeZ);
        if (hGrp && camera.position.distanceTo(_eyeVecTmp) < 0.72) {
          hGrp.visible = false;
        }
      }

      // Pulse Biometric Fingerprint Machine LED bright green when scanning
      const fingerTargetGlow = activeFingerName ? 2.4 : closingMode ? 0.55 : 0.75;
      fingerPadMat.emissiveIntensity = THREE.MathUtils.damp(
        fingerPadMat.emissiveIntensity,
        fingerTargetGlow,
        8.0,
        delta
      );
      fingerPulseLight.intensity = THREE.MathUtils.damp(
        fingerPulseLight.intensity,
        activeFingerName ? 1.8 : closingMode ? 0.25 : 0.0,
        8.0,
        delta
      );

      if (khataTextRef.current) {
        const kTxt = activeSigningName
          ? `Khata · ${activeSigningName} signing...`
          : 'Reception Khata (Sign Out)';
        if (kTxt !== lastKhataLabelText) {
          lastKhataLabelText = kTxt;
          khataTextRef.current.textContent = kTxt;
        }
      }
      if (fingerTextRef.current) {
        const fTxt = activeFingerName
          ? `Fingerprint ✓ ${activeFingerName}`
          : 'Biometric Exit Scanner';
        if (fTxt !== lastFingerLabelText) {
          lastFingerLabelText = fTxt;
          fingerTextRef.current.textContent = fTxt;
        }
      }

      renderer.render(scene, camera);

      // 4. Clean Room Labels (NO Overhead Employee Name Clutter!) & Closing-Mode Hardware Badges
      const cw = container.clientWidth || 1;
      const ch = container.clientHeight || 1;
      const camDistToCenter = camera.position.distanceTo(controls.target);

      if (khataLabelRef.current) {
        if (!closingMode) {
          khataLabelRef.current.style.opacity = '0';
        } else {
          const pk = projectToScreen(khataLabelWorldPos, cw, ch);
          const kIn = pk.visible && pk.x > 16 && pk.x < cw - 16 && pk.y > 16 && pk.y < ch - 16;
          khataLabelRef.current.style.opacity = kIn ? '1' : '0';
          if (kIn) {
            khataLabelRef.current.style.transform = `translate(-50%, -100%) translate3d(${pk.x.toFixed(
              1
            )}px, ${pk.y.toFixed(1)}px, 0)`;
          }
        }
      }
      if (fingerLabelRef.current) {
        if (!closingMode) {
          fingerLabelRef.current.style.opacity = '0';
        } else {
          const pf = projectToScreen(fingerLabelWorldPos, cw, ch);
          const fIn = pf.visible && pf.x > 16 && pf.x < cw - 16 && pf.y > 16 && pf.y < ch - 16;
          fingerLabelRef.current.style.opacity = fIn ? '1' : '0';
          if (fIn) {
            fingerLabelRef.current.style.transform = `translate(-50%, -100%) translate3d(${pf.x.toFixed(
              1
            )}px, ${pf.y.toFixed(1)}px, 0)`;
          }
        }
      }

      roomAnchors.forEach((rm) => {
        const el = roomLabelRefs.current[rm.id];
        if (!el) return;
        if (curPov === 'eye' || curPov === 'cctv') {
          el.style.opacity = '0';
          return;
        }
        const p = projectToScreen(rm.pos, cw, ch);
        const inBounds = p.visible && p.x > 20 && p.x < cw - 20 && p.y > 20 && p.y < ch - 20;
        if (!inBounds) {
          el.style.opacity = '0';
        } else {
          el.style.opacity = camDistToCenter < 9.5 ? '0.82' : '0.96';
          el.style.transform = `translate(-50%, -50%) translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(
            1
          )}px, 0)`;
        }
      });

      cctvAnchors.forEach((ca) => {
        const el = cctvLabelRefs.current[ca.id];
        if (!el) return;
        if (curPov === 'eye' || curPov === 'cctv') {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          return;
        }
        const p = projectToScreen(ca.pos, cw, ch);
        const inBounds = p.visible && p.x > 16 && p.x < cw - 16 && p.y > 16 && p.y < ch - 16;
        if (!inBounds) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
        } else {
          el.style.opacity = '0.95';
          el.style.pointerEvents = 'auto';
          el.style.transform = `translate(-50%, -100%) translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(
            1
          )}px, 0)`;
        }
      });

      const dirList = directoryEntriesRef.current;
      for (let di = 0; di < dirList.length; di++) {
        const entry = dirList[di];
        const el = staffLabelRefs.current[entry.id];
        if (!el) continue;
        const headPos = headWorldPositions[entry.id];
        if (!headPos || !headActiveSet.has(entry.id) || curPov === 'eye') {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          continue;
        }
        if (curPov === 'cctv' && camera.position.distanceTo(headPos) > 9.5) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          continue;
        }
        const p = projectToScreen(headPos, cw, ch);
        const inBounds = p.visible && p.x > 16 && p.x < cw - 16 && p.y > 16 && p.y < ch - 16;
        if (!inBounds) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
        } else {
          el.style.opacity = '1';
          el.style.pointerEvents = 'auto';
          el.style.transform = `translate(-50%, -100%) translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(
            1
          )}px, 0)`;
        }
      }

      if (isSoftwareGl) afterDraw(tick);
      else frameId = window.requestAnimationFrame(tick);
    };

    if (isSoftwareGl) afterDraw(tick);
    else frameId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.dispose();
      renderer.domElement.removeEventListener('wheel', handleEyeWheelZoom);
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const trimmedSearch = personSearch.trim().toLowerCase();
  const filteredDirectoryEntries = trimmedSearch
    ? directoryEntries.filter((entry) => {
        const runtime = liveDirectoryStatus[entry.id];
        const roomLabel = (runtime?.currentRoom || entry.baseRoom).toLowerCase();
        const actLabel = (runtime?.activity || entry.role).toLowerCase();
        return (
          entry.name.toLowerCase().includes(trimmedSearch) ||
          roomLabel.includes(trimmedSearch) ||
          actLabel.includes(trimmedSearch) ||
          (entry.ipLabel ? entry.ipLabel.includes(trimmedSearch) : false)
        );
      })
    : directoryEntries;

  const selectedRuntime = selectedPersonEntry
    ? liveDirectoryStatus[selectedPersonEntry.id]
    : undefined;

  const toneDotClass = (tone?: DirectoryTone, fallbackLeave?: boolean, ipOnline?: boolean) => {
    if (tone === 'amber') return 'bg-amber-500';
    if (tone === 'violet') return 'bg-violet-500';
    if (tone === 'rose') return 'bg-red-500';
    if (tone === 'sky') return 'bg-sky-500';
    if (tone === 'slate') return 'bg-slate-400';
    if (tone === 'emerald') return 'bg-emerald-500';
    if (fallbackLeave || ipOnline === false) return 'bg-red-500';
    return 'bg-emerald-500';
  };

  const phaseHeaderText = isPrayerActive
    ? '1:00 PM – 1:08 PM · Jamaat Prayer (Choity & Ovi stay at desks)'
    : isLunchActive
    ? '1:08 PM – 1:30 PM · Kitchen Lunch (Plate -> Wash Hands -> Rice by Ovijit -> Curry by Khala)'
    : isClosingActive
    ? 'After 4:15 PM · PCs Off, Lights Off · Signing Khata & Fingerprint Exit'
    : 'Drag to orbit · Scroll to zoom · Open Staff button for 360° Eye-Level POV';

  const phaseBadgeText = isPrayerActive
    ? '1:00 PM Jamaat'
    : isLunchActive
    ? '1:08 PM Lunch'
    : isClosingActive
    ? 'Closed (4:15+)'
    : 'Open';

  return (
    <div className="relative flex-1 flex flex-col min-h-[500px] sm:min-h-[580px] bg-[#F4F6F9] overflow-hidden select-none">
      {/* Full-Canvas 3D Viewport */}
      <div className="relative flex-1 min-w-0 min-h-[500px] sm:min-h-[580px] bg-[#F4F6F9] overflow-hidden">
        {/* Isolated WebGL Canvas Mount */}
        <div ref={mountRef} className="absolute inset-0 w-full h-full" />

        {/* Floating Overlay Staff Directory Drawer (opens inside viewport so 3D map stays full-width) */}
        {showDirectory && (
          <aside className="absolute top-12 left-3.5 bottom-14 w-[258px] bg-white/96 border border-[#CBD5E1] rounded-xl shadow-2xl flex flex-col z-40 overflow-hidden">
            <div className="px-3 py-2.5 border-b border-[#E2E8F0] flex items-center justify-between gap-2 bg-[#F8FAFC]">
              <div className="flex items-center gap-1.5 min-w-0">
                <Users className="w-3.5 h-3.5 text-[#061A3A] shrink-0" />
                <span className="text-[11.5px] font-bold tracking-wide text-[#061A3A] truncate">
                  Team Directory
                </span>
                <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#E2E8F0] text-[#334155] tabular-nums">
                  {filteredDirectoryEntries.length}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowDirectory(false)}
                title="Close Employee Directory"
                className="p-1 rounded hover:bg-[#E2E8F0] text-[#475569] cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="px-2.5 py-2 border-b border-[#E2E8F0] bg-white">
              <div className="relative flex items-center">
                <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-2 pointer-events-none" />
                <input
                  type="text"
                  value={personSearch}
                  onChange={(e) => setPersonSearch(e.target.value)}
                  placeholder="Search name or room..."
                  className="w-full pl-7 pr-6 py-1.5 text-[11.5px] rounded-md border border-[#CBD5E1] bg-[#F8FAFC] text-[#0F1E36] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#061A3A]"
                />
                {personSearch && (
                  <button
                    type="button"
                    onClick={() => setPersonSearch('')}
                    aria-label="Clear search"
                    className="absolute right-1.5 p-0.5 text-[#64748B] hover:text-[#061A3A] cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-[#F1F5F9]">
              {filteredDirectoryEntries.length === 0 ? (
                <div className="px-3 py-6 text-center text-[11px] text-[#64748B]">
                  No matching staff found.
                </div>
              ) : (
                filteredDirectoryEntries.map((entry) => {
                  const runtime = liveDirectoryStatus[entry.id];
                  const currentRoom = runtime?.currentRoom || entry.baseRoom;
                  const activity = runtime?.activity || entry.role;
                  const isSelected = selectedPersonId === entry.id;
                  const isYou = entry.stationId
                    ? stations.some(
                        (s) => s.id === entry.stationId && s.employeeId === currentEmployee.id
                      )
                    : false;

                  return (
                    <button
                      key={entry.id}
                      type="button"
                      onClick={() => handleSelectDirectoryPerson(entry, 'eye')}
                      className={`w-full text-left px-3 py-2 transition-colors cursor-pointer flex flex-col gap-0.5 border-l-3 ${
                        isSelected
                          ? 'bg-[#061A3A] text-white border-[#C49635]'
                          : 'bg-white hover:bg-[#F8FAFC] text-[#0F1E36] border-transparent'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span
                            className={`w-2 h-2 rounded-full shrink-0 ${toneDotClass(
                              runtime?.tone,
                              entry.isOnLeave,
                              entry.ipOnline
                            )}`}
                          />
                          <span className="text-[12px] font-bold truncate">
                            {entry.name}
                            {isYou ? ' (You)' : ''}
                          </span>
                        </div>
                        <span
                          className={`inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded shrink-0 ${
                            isSelected
                              ? 'bg-white/15 text-[#FDE68A]'
                              : 'bg-[#F1F5F9] text-[#334155]'
                          }`}
                        >
                          <MapPin className="w-2.5 h-2.5 shrink-0" />
                          {currentRoom}
                        </span>
                      </div>
                      <div
                        className={`text-[10.5px] truncate pl-3.5 ${
                          isSelected ? 'text-[#CBD5E1]' : 'text-[#64748B]'
                        }`}
                      >
                        {activity}
                        {entry.ipLabel ? ` · ${entry.ipLabel}` : ''}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </aside>
        )}

        {/* Room Front Labels, Overhead Live Employee Name Badges, Doorway CCTV Buttons & Hardware Badges */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden z-10">
          {OFFICE_ROOMS.map((room) => (
            <div
              key={room.id}
              ref={(el) => {
                roomLabelRefs.current[room.id] = el;
              }}
              style={{ opacity: 0, left: 0, top: 0 }}
              className="absolute will-change-transform transition-opacity duration-150"
            >
              <span
                style={{ borderColor: room.accentColor }}
                className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10.5px] font-bold tracking-[0.06em] uppercase whitespace-nowrap shadow-xs bg-[#061A3A]/95 text-white border-l-4"
              >
                {room.label}
              </span>
            </div>
          ))}

          {/* Above-Head Employee Name Badges (Click any name for 360° Eye-Level POV) */}
          {directoryEntries.map((entry) => {
            const runtime = liveDirectoryStatus[entry.id];
            const isSelected = selectedPersonId === entry.id;
            const isYou = entry.stationId
              ? stations.some(
                  (s) => s.id === entry.stationId && s.employeeId === currentEmployee.id
                )
              : false;
            return (
              <button
                key={entry.id}
                type="button"
                ref={(el) => {
                  staffLabelRefs.current[entry.id] = el;
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  handleSelectDirectoryPerson(entry, 'eye');
                }}
                style={{ opacity: 0, left: 0, top: 0, pointerEvents: 'none' }}
                title={`${entry.name} (${runtime?.currentRoom || entry.baseRoom}) — Click for Eye POV`}
                className={`absolute will-change-transform inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9.5px] font-bold whitespace-nowrap shadow-xs border cursor-pointer transition-colors ${
                  isSelected
                    ? 'bg-[#061A3A] text-[#FDE68A] border-[#C49635]'
                    : isYou
                    ? 'bg-[#FEF3C7]/95 text-[#061A3A] border-[#C49635]'
                    : 'bg-white/95 text-[#0F1E36] border-[#CBD5E1] hover:bg-[#061A3A] hover:text-white'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full shrink-0 ${toneDotClass(
                    runtime?.tone,
                    entry.isOnLeave,
                    entry.ipOnline
                  )}`}
                />
                {entry.name}
              </button>
            );
          })}

          {/* Clickable Doorway CCTV Camera Badges */}
          {CCTV_CAMERAS.map((cam) => (
            <button
              key={cam.id}
              type="button"
              ref={(el) => {
                cctvLabelRefs.current[cam.id] = el;
              }}
              onClick={(e) => {
                e.stopPropagation();
                handleSelectCctv(cam.id);
              }}
              style={{ opacity: 0, left: 0, top: 0, pointerEvents: 'none' }}
              title={`Open ${cam.roomLabel} CCTV Full Room View`}
              className="absolute will-change-transform inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-[#0F172A]/90 hover:bg-[#DC2626] text-white border border-white/25 shadow-sm text-[9px] font-bold tracking-wide whitespace-nowrap cursor-pointer transition-colors"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse shrink-0" />
              <Cctv className="w-2.5 h-2.5 shrink-0" />
              <span>CAM</span>
            </button>
          ))}

          {/* Reception Khata & Exit Door Biometric Scanner Badges (Only during 4:15 PM Exit) */}
          <div
            ref={khataLabelRef}
            style={{ opacity: 0, left: 0, top: 0 }}
            className="absolute will-change-transform inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10.5px] font-semibold whitespace-nowrap shadow-sm border bg-[#FEF3C7]/95 text-[#92400E] border-[#D97706]"
          >
            <span className="w-1.5 h-1.5 rounded-full shrink-0 bg-amber-600" />
            <span ref={khataTextRef}>Reception Khata (Sign Out)</span>
          </div>

          <div
            ref={fingerLabelRef}
            style={{ opacity: 0, left: 0, top: 0 }}
            className="absolute will-change-transform inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10.5px] font-semibold whitespace-nowrap shadow-sm border bg-[#ECFDF5]/95 text-[#065F46] border-[#10B981]"
          >
            <span className="w-1.5 h-1.5 rounded-full shrink-0 bg-emerald-500" />
            <span ref={fingerTextRef}>Biometric Exit Scanner</span>
          </div>
        </div>

        {/* Top-Left Header + Collapsed Directory Toggle + Active Eye-POV / CCTV HUD */}
        <div className="pointer-events-none absolute top-3 left-3.5 right-3.5 sm:right-auto z-30 flex flex-col gap-2 max-w-[540px]">
          <div className="flex items-start gap-2.5">
            {!showDirectory && (
              <button
                type="button"
                onClick={() => setShowDirectory(true)}
                className="pointer-events-auto inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white border border-[#CBD5E1] shadow-xs text-[11px] font-bold text-[#061A3A] hover:bg-[#F8FAFC] cursor-pointer shrink-0"
              >
                <ChevronRight className="w-3.5 h-3.5" />
                Staff ({directoryEntries.length})
              </button>
            )}
            <div className="flex flex-col gap-0.5">
              <div
                className={`text-[11px] font-bold tracking-[0.14em] uppercase transition-colors ${
                  isClosingActive ? 'text-[#E2E8F0]' : 'text-[#061A3A]'
                }`}
              >
                {branchName} · Live 3D Office Model
              </div>
              <div
                className={`text-[11px] font-medium transition-colors ${
                  isClosingActive ? 'text-[#94A3B8]' : 'text-[#475569]'
                }`}
              >
                {phaseHeaderText}
              </div>
            </div>
          </div>

          {/* Active Doorway CCTV Full-Room Feed HUD */}
          {povMode === 'cctv' && selectedCctvSpec && (
            <div className="pointer-events-auto bg-[#0F172A]/95 text-white border border-[#334155] rounded-lg shadow-lg px-2.5 py-1.5 flex flex-wrap items-center gap-2 text-[11px]">
              <div className="flex items-center gap-1.5 pr-2 border-r border-white/15">
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-red-600/90 text-[9.5px] font-extrabold tracking-wider">
                  <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                  REC
                </span>
                <Cctv className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" />
                <div className="leading-tight">
                  <div className="font-bold text-white">
                    CCTV · {selectedCctvSpec.roomLabel}
                  </div>
                  <div className="text-[9.5px] text-[#94A3B8]">
                    Drag to pan/tilt inside room · Scroll to zoom
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => handleStepCctv(-1)}
                  title="Previous Room CCTV"
                  className="p-1 rounded bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleStepCctv(1)}
                  title="Next Room CCTV"
                  className="p-1 rounded bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectCctv(selectedCctvSpec.id)}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded text-[10px] font-semibold bg-white/10 hover:bg-white/20 text-[#FDE68A] cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  Re-center
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectPreset('overview')}
                  className="inline-flex items-center gap-0.5 px-2 py-1 rounded text-[10px] font-semibold bg-white/15 hover:bg-red-600 text-white cursor-pointer"
                >
                  <X className="w-3 h-3" />
                  Exit
                </button>
              </div>
            </div>
          )}

          {/* Selected Person Eye-Level POV Bar */}
          {selectedPersonEntry && (
            <div className="pointer-events-auto bg-white border border-[#CBD5E1] rounded-lg shadow-sm px-2.5 py-1.5 flex flex-wrap items-center gap-2 text-[11px]">
              <div className="flex items-center gap-1.5 pr-2 border-r border-[#E2E8F0]">
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${toneDotClass(
                    selectedRuntime?.tone,
                    selectedPersonEntry.isOnLeave,
                    selectedPersonEntry.ipOnline
                  )}`}
                />
                <div className="leading-tight">
                  <div className="font-bold text-[#061A3A]">
                    {selectedPersonEntry.name}
                    <span className="ml-1.5 font-semibold text-[#0E7C5B]">
                      · {selectedRuntime?.currentRoom || selectedPersonEntry.baseRoom}
                    </span>
                  </div>
                  <div className="text-[10px] text-[#64748B]">
                    {selectedRuntime?.activity || selectedPersonEntry.role}
                    {selectedPersonEntry.ipLabel ? ` · IP ${selectedPersonEntry.ipLabel}` : ''}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => handleSelectDirectoryPerson(selectedPersonEntry, 'eye')}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[10.5px] font-semibold cursor-pointer ${
                    povMode === 'eye'
                      ? 'bg-[#061A3A] text-white'
                      : 'bg-[#F1F5F9] text-[#334155] hover:text-[#061A3A]'
                  }`}
                >
                  <Eye className="w-3 h-3" />
                  Eye POV
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectDirectoryPerson(selectedPersonEntry, 'room')}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[10.5px] font-semibold cursor-pointer ${
                    povMode === 'room'
                      ? 'bg-[#061A3A] text-white'
                      : 'bg-[#F1F5F9] text-[#334155] hover:text-[#061A3A]'
                  }`}
                >
                  <Monitor className="w-3 h-3" />
                  Room View
                </button>
                {povMode === 'eye' && (
                  <button
                    type="button"
                    onClick={() => handleSelectDirectoryPerson(selectedPersonEntry, 'eye')}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded text-[10.5px] font-semibold bg-[#FEF3C7] text-[#92400E] hover:bg-[#FDE68A] cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Re-center Eyes
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleSelectPreset('overview')}
                  title="Exit person camera view"
                  className="inline-flex items-center gap-0.5 px-1.5 py-1 rounded text-[10.5px] font-semibold text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#061A3A] cursor-pointer"
                >
                  <X className="w-3 h-3" />
                  Exit
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Top-Right Static Occupancy & Dhaka Office Clock Readout */}
        <div className="pointer-events-none hidden sm:flex items-center gap-3 absolute top-3.5 right-4 z-30 bg-[#FFFFFF]/95 border border-[#CBD5E1] rounded-lg px-3 py-1.5 shadow-xs text-[11px] font-semibold text-[#0F1E36] tabular-nums">
          <span className="inline-flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-[#C49635]" />
            {dhakaClock.formatted} · {phaseBadgeText}
          </span>
          <span className="h-3.5 w-px bg-[#E2E8F0]" />
          <span className="inline-flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-[#0E7C5B]" />
            {isClosingActive ? '0/' : `${liveStats.active}/`}
            {liveStats.total} Active in IT Rooms
          </span>
          {!isClosingActive && liveStats.onLeave > 0 && (
            <span className="text-[#DC2626]">{liveStats.onLeave} On Leave</span>
          )}
        </div>

        {/* Collapsible Bottom Control Dock */}
        <div className="pointer-events-none absolute inset-x-0 bottom-3.5 z-30 flex flex-col items-center px-3">
          <button
            type="button"
            onClick={() => setDockCollapsed((v) => !v)}
            className="pointer-events-auto mb-1.5 inline-flex items-center gap-1 px-3 py-1 rounded-md bg-[#FFFFFF]/95 border border-[#CBD5E1] text-[11px] font-semibold text-[#334155] hover:text-[#061A3A] shadow-xs cursor-pointer"
          >
            {dockCollapsed ? (
              <>
                <ChevronUp className="w-3.5 h-3.5" />
                Show Room Controls
              </>
            ) : (
              <>
                <ChevronDown className="w-3.5 h-3.5" />
                Hide Controls
              </>
            )}
          </button>

          {!dockCollapsed && (
            <div className="pointer-events-auto max-w-[980px] w-fit bg-[#FFFFFF]/96 border border-[#CBD5E1] rounded-xl shadow-[0_12px_28px_-10px_rgba(15,23,42,0.22)] px-3 py-2 flex flex-wrap items-center justify-center gap-2">
              {/* Room Camera View Tabs */}
              <div className="flex flex-wrap items-center gap-1 bg-[#F1F5F9] p-1 rounded-lg">
                {OFFICE_CAMERA_PRESETS.map((preset) => {
                  const active =
                    activePreset === preset.id && !selectedPersonId && !selectedStationId;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleSelectPreset(preset.id)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-[#061A3A] text-white shadow-xs'
                          : 'text-[#475569] hover:text-[#061A3A]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>

              {/* 5-Phase Office Schedule Switcher */}
              <div className="flex flex-wrap items-center gap-1 bg-[#F1F5F9] p-1 rounded-lg">
                {(
                  [
                    { id: 'live', label: 'Live (Dhaka)' },
                    { id: 'active', label: 'Work + Phone' },
                    { id: 'prayer', label: '1:00 PM Jamaat' },
                    { id: 'lunch', label: '1:08 PM Lunch' },
                    { id: 'closing', label: '4:15 PM Exit' },
                  ] as const
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => {
                      setScheduleMode(mode.id);
                      if (mode.id === 'prayer' || mode.id === 'lunch' || mode.id === 'closing') {
                        setPhaseReplaySeed((s) => s + 1);
                      }
                    }}
                    className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      scheduleMode === mode.id
                        ? mode.id === 'closing'
                          ? 'bg-[#0F172A] text-[#FDE047] shadow-xs'
                          : mode.id === 'prayer'
                          ? 'bg-[#6D28D9] text-white shadow-xs'
                          : mode.id === 'lunch'
                          ? 'bg-[#B45309] text-white shadow-xs'
                          : 'bg-[#0E7C5B] text-white shadow-xs'
                        : 'text-[#475569] hover:text-[#061A3A]'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>

              {/* Phase Action Helper */}
              {resolvedPhase === 'active' ? (
                <button
                  type="button"
                  onClick={() => setOvijitRoundNonce((n) => n + 1)}
                  title="Trigger Ovijit's 5-minute room inspection round immediately"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#A7F3D0] bg-[#ECFDF5] hover:bg-[#D1FAE5] text-[11px] font-semibold text-[#065F46] cursor-pointer whitespace-nowrap"
                >
                  <User className="w-3 h-3" />
                  Send Ovijit on Round
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setPhaseReplaySeed((s) => s + 1)}
                  title="Replay current schedule sequence from the beginning"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#FDE68A] bg-[#FFFBEB] hover:bg-[#FEF3C7] text-[11px] font-semibold text-[#92400E] cursor-pointer whitespace-nowrap"
                >
                  <Utensils className="w-3 h-3" />
                  Replay Sequence
                </button>
              )}

              <button
                type="button"
                onClick={() => handleSelectPreset('overview')}
                title="Reset camera to Full Office"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-[11px] font-semibold text-[#334155] cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3 h-3" />
                Reset View
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
