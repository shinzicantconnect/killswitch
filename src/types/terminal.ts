export type HintMode = "guided" | "pro";

export type TerminalLineType =
  | "command"
  | "output"
  | "info"
  | "success"
  | "warning"
  | "alert"
  | "banner"
  | "hint";

export interface TerminalLine {
  id: string;
  type: TerminalLineType;
  text: string;
  promptPrefix?: string;
}

export interface VirtualFile {
  type: "file";
  content: string;
}

export interface VirtualDirectory {
  type: "dir";
  children: Record<string, VirtualNode>;
}

export type VirtualNode = VirtualFile | VirtualDirectory;

export interface HostPort {
  port: number;
  service: string;
  state: "open" | "vulnerable" | "closed";
}

export interface HostNode {
  ip: string;
  hostname: string;
  os: string;
  role: string;
  user: string;
  requiresPassword?: string;
  ports: HostPort[];
  filesystem: VirtualDirectory;
}

export interface IncidentRuntimeState {
  incidentId: string;
  currentHostIp: string;
  currentPath: string;
  discoveredIps: string[];
  discoveredCredentials: Record<string, string>;
  blockedIps: string[];
  isolatedHosts: string[];
  closedPorts: Record<string, number[]>;
  readFiles: string[];
  decodedStrings: string[];
  greppedQueries: string[];
  scannedTargets: string[];
  completedStepIds: string[];
}

export interface IncidentStep {
  id: string;
  title: string;
  objective: string;
  conceptualHint: string;
  commandHint: string;
  quickCommands: string[];
  checkCompleted: (state: IncidentRuntimeState) => boolean;
  onCompleteMessage: string;
  threatDelta: number;
}

export interface IncidentConfig {
  id: string;
  number: number;
  title: string;
  subtitle: string;
  severity: "CRITICAL" | "HIGH";
  defaultHintMode: HintMode;
  initialThreat: number;
  initialAlert: string[];
  subnet: string;
  gatewayIp: string;
  hosts: Record<string, HostNode>;
  steps: IncidentStep[];
  debriefSummary: string;
  mitigationLessons: string[];
}

export interface CommandExecutionResult {
  lines: Omit<TerminalLine, "id">[];
  nextState: IncidentRuntimeState;
  clearTerminal?: boolean;
  openIncidentsModal?: boolean;
  restartIncident?: boolean;
  switchIncidentId?: string;
  soundEffect?: "key" | "success" | "alert" | "error";
}

export interface PersistedProgress {
  activeIncidentId: string;
  unlockedIncidentIds: string[];
  solvedIncidentIds: string[];
  bestTimes: Record<string, number>;
  commandHistory: string[];
  crtEnabled: boolean;
  soundEnabled: boolean;
  hintModeByIncident: Record<string, HintMode>;
}
