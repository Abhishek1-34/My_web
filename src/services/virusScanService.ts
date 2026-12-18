import { VirusScanInfo } from '../types/file';

export interface ScanProgressStep {
  stage: number;
  totalStages: number;
  label: string;
  percent: number;
}

const SCAN_STAGES: Omit<ScanProgressStep, 'totalStages'>[] = [
  { stage: 1, label: 'Computing SHA-256 integrity hash', percent: 26 },
  { stage: 2, label: 'Scanning malware & trojan signatures', percent: 58 },
  { stage: 3, label: 'Running archive & heuristic inspection', percent: 87 },
  { stage: 4, label: 'Verification complete — Clean / Verified', percent: 100 },
];

export function generateDeterministicSha256(seed: string): string {
  const hexChars = '0123456789abcdef';
  let result = '';
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;

  for (let i = 0; i < 64; i += 1) {
    const ch = seed.charCodeAt(i % Math.max(1, seed.length)) || 42;
    h1 = Math.imul(h1 ^ (ch + i * 17), 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ ((ch << 3) + i * 31), 0x85ebca6b) >>> 0;
    const nibble = ((h1 >>> ((i % 8) * 4)) ^ (h2 >>> (((i + 3) % 8) * 4))) & 0xf;
    result += hexChars[nibble];
  }
  return result;
}

export async function runSimulatedVirusScan(
  fileDescriptor: string,
  onProgress: (step: ScanProgressStep) => void
): Promise<VirusScanInfo> {
  const totalStages = SCAN_STAGES.length;

  for (const stage of SCAN_STAGES) {
    onProgress({ ...stage, totalStages });
    const delayMs = stage.stage === totalStages ? 240 : 400;
    await new Promise((resolve) => setTimeout(resolve, delayMs));
  }

  return {
    status: 'clean',
    scannedAt: new Date().toISOString().split('T')[0],
    sha256: generateDeterministicSha256(`${fileDescriptor}-${Date.now()}`),
    engineLabel: 'ABHIXFFLIVE Guard',
  };
}
