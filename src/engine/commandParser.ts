import { INCIDENTS } from "@/src/data/incidents";
import {
  CommandExecutionResult,
  HostNode,
  IncidentConfig,
  IncidentRuntimeState,
  VirtualDirectory,
  VirtualNode,
} from "@/src/types/terminal";

const KNOWN_COMMANDS = [
  "help",
  "clear",
  "ls",
  "cd",
  "cat",
  "grep",
  "scan",
  "connect",
  "ssh",
  "disconnect",
  "exit",
  "decode",
  "block",
  "isolate",
  "close-port",
  "hint",
  "incidents",
  "restart",
  "pwd",
  "whoami",
];

function normalizePath(currentPath: string, targetPath: string): string {
  const home = "/home/operator";
  if (!targetPath || targetPath === "~") return home;

  const working = targetPath.startsWith("~")
    ? home + targetPath.slice(1)
    : targetPath.startsWith("/")
      ? targetPath
      : `${currentPath === "/" ? "" : currentPath}/${targetPath}`;

  const parts = working.split("/").filter(Boolean);
  const stack: string[] = [];

  for (const part of parts) {
    if (part === ".") continue;
    if (part === "..") {
      stack.pop();
    } else {
      stack.push(part);
    }
  }

  return "/" + stack.join("/");
}

function resolveNode(
  root: VirtualDirectory,
  absPath: string
): VirtualNode | null {
  if (absPath === "/") return root;
  const parts = absPath.split("/").filter(Boolean);
  let current: VirtualNode = root;

  for (const part of parts) {
    if (current.type !== "dir") return null;
    const next: VirtualNode | undefined = current.children[part];
    if (!next) return null;
    current = next;
  }

  return current;
}

function isValidIpv4(ip: string): boolean {
  const parts = ip.split(".");
  if (parts.length !== 4) return false;
  return parts.every((p) => {
    if (!/^\d{1,3}$/.test(p)) return false;
    const n = Number(p);
    return n >= 0 && n <= 255;
  });
}

function tokenizeInput(raw: string): string[] {
  const tokens: string[] = [];
  let current = "";
  let quote: '"' | "'" | null = null;

  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (quote) {
      if (ch === quote) {
        quote = null;
      } else {
        current += ch;
      }
    } else if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (/\s/.test(ch)) {
      if (current.length > 0) {
        tokens.push(current);
        current = "";
      }
    } else {
      current += ch;
    }
  }
  if (current.length > 0) {
    tokens.push(current);
  }
  return tokens;
}

function formatPorts(host: HostNode, closedPorts: number[]): string[] {
  return host.ports.map((p) => {
    const isClosed = closedPorts.includes(p.port) || p.state === "closed";
    const status = isClosed
      ? "CLOSED"
      : p.state === "vulnerable"
        ? "OPEN [VULNERABLE]"
        : "OPEN";
    return `    ${String(p.port).padEnd(6)} tcp   ${p.service.padEnd(16)} ${status}`;
  });
}

function decodeBase64Safe(input: string): string | null {
  try {
    const binary = atob(input);
    // Verify printable ASCII/UTF-8
    if (!/^[\x20-\x7E\r\n\t]+$/.test(binary)) {
      return null;
    }
    return binary;
  } catch {
    return null;
  }
}

function decodeHexSafe(input: string): string | null {
  const clean = input.replace(/^0x/i, "").replace(/\s+/g, "");
  if (clean.length === 0 || clean.length % 2 !== 0 || !/^[0-9a-fA-F]+$/.test(clean)) {
    return null;
  }
  try {
    let out = "";
    for (let i = 0; i < clean.length; i += 2) {
      out += String.fromCharCode(parseInt(clean.slice(i, i + 2), 16));
    }
    return out;
  } catch {
    return null;
  }
}

export function getPromptPrefix(
  incident: IncidentConfig,
  state: IncidentRuntimeState
): string {
  const host = incident.hosts[state.currentHostIp];
  const hostLabel = host ? host.hostname : state.currentHostIp;
  const displayPath =
    state.currentPath === "/home/operator"
      ? "~"
      : state.currentPath.startsWith("/home/operator/")
        ? "~" + state.currentPath.slice("/home/operator".length)
        : state.currentPath;
  const user = host?.user ?? "operator";
  return `${user}@${hostLabel}:${displayPath}$`;
}

export function getAutocompleteSuggestions(
  rawInput: string,
  incident: IncidentConfig,
  state: IncidentRuntimeState
): string[] {
  const hasTrailingSpace = /\s$/.test(rawInput);
  const tokens = tokenizeInput(rawInput);

  if (tokens.length === 0) {
    return KNOWN_COMMANDS;
  }

  // Completing the command name
  if (tokens.length === 1 && !hasTrailingSpace) {
    const prefix = tokens[0].toLowerCase();
    return KNOWN_COMMANDS.filter((cmd) => cmd.startsWith(prefix));
  }

  const cmd = tokens[0].toLowerCase();
  const currentArg = hasTrailingSpace ? "" : tokens[tokens.length - 1];

  // IP / subnet suggestions
  if (["scan", "connect", "ssh", "block", "isolate"].includes(cmd)) {
    const candidates = new Set<string>([
      incident.subnet,
      ...state.discoveredIps,
      ...Object.keys(incident.hosts),
    ]);
    if (cmd === "ssh") {
      return Array.from(candidates)
        .map((ip) => (ip.includes("/") ? ip : `operator@${ip}`))
        .filter((item) => item.startsWith(currentArg));
    }
    return Array.from(candidates).filter((item) => item.startsWith(currentArg));
  }

  // File / directory suggestions
  if (["ls", "cd", "cat", "grep"].includes(cmd)) {
    const host = incident.hosts[state.currentHostIp];
    if (!host) return [];

    // Determine directory to list and prefix to match
    const lastSlash = currentArg.lastIndexOf("/");
    let dirPath = state.currentPath;
    let namePrefix = currentArg;
    let pathPrefix = "";

    if (lastSlash !== -1) {
      const dirPart = currentArg.slice(0, lastSlash) || "/";
      dirPath = normalizePath(state.currentPath, dirPart);
      namePrefix = currentArg.slice(lastSlash + 1);
      pathPrefix = currentArg.slice(0, lastSlash + 1);
    }

    const dirNode = resolveNode(host.filesystem, dirPath);
    if (!dirNode || dirNode.type !== "dir") return [];

    return Object.entries(dirNode.children)
      .filter(([name, node]) => {
        if (!name.startsWith(namePrefix)) return false;
        if (cmd === "cd" && node.type !== "dir") return false;
        return true;
      })
      .map(([name, node]) => `${pathPrefix}${name}${node.type === "dir" ? "/" : ""}`);
  }

  if (cmd === "decode" && tokens.length <= (hasTrailingSpace ? 1 : 2)) {
    return ["base64", "hex"].filter((m) => m.startsWith(currentArg.toLowerCase()));
  }

  return [];
}

export function executeCommand(
  rawInput: string,
  incident: IncidentConfig,
  state: IncidentRuntimeState
): CommandExecutionResult {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { lines: [], nextState: state };
  }

  const tokens = tokenizeInput(trimmed);
  const cmd = tokens[0].toLowerCase();
  const args = tokens.slice(1);
  const host = incident.hosts[state.currentHostIp];

  if (!host) {
    return {
      lines: [{ type: "alert", text: "CRITICAL: Active host context lost. Returning to gateway." }],
      nextState: { ...state, currentHostIp: incident.gatewayIp, currentPath: "/home/operator" },
      soundEffect: "error",
    };
  }

  switch (cmd) {
    case "help": {
      return {
        lines: [
          { type: "info", text: "KILLSWITCH SOC TERMINAL // COMMAND REFERENCE" },
          { type: "output", text: "  ls [path]                List files & directories" },
          { type: "output", text: "  cd <dir>                 Change directory (.., /, ~, folder)" },
          { type: "output", text: "  cat <file>               Read file contents or logs" },
          { type: "output", text: "  grep <keyword> <file>    Filter matching lines in a file" },
          { type: "output", text: "  scan [subnet|ip]         Enumerate subnet hosts & open ports" },
          { type: "output", text: "  connect <ip>             Connect to a discovered host" },
          { type: "output", text: "  ssh <user>@<ip>          SSH into a host using discovered creds" },
          { type: "output", text: "  disconnect | exit        Return to home gateway" },
          { type: "output", text: "  decode <base64|hex> <s>  Decode obfuscated strings" },
          { type: "output", text: "  block <ip>               Block malicious external IP at firewall" },
          { type: "output", text: "  isolate <ip>             Quarantine compromised internal host" },
          { type: "output", text: "  close-port <port>        Close vulnerable port on current host" },
          { type: "output", text: "  hint                     Display hint for current objective" },
          { type: "output", text: "  incidents | restart      Switch incidents or reset current mission" },
          { type: "output", text: "  clear                    Clear terminal scrollback" },
        ],
        nextState: state,
      };
    }

    case "clear": {
      return {
        lines: [],
        nextState: state,
        clearTerminal: true,
      };
    }

    case "pwd": {
      return {
        lines: [{ type: "output", text: state.currentPath }],
        nextState: state,
      };
    }

    case "whoami": {
      return {
        lines: [{ type: "output", text: `${host.user}@${host.hostname} (${host.ip})` }],
        nextState: state,
      };
    }

    case "ls": {
      const pathArg = args.find((a) => !a.startsWith("-"));
      const targetPath = pathArg
        ? normalizePath(state.currentPath, pathArg)
        : state.currentPath;
      const node = resolveNode(host.filesystem, targetPath);

      if (!node) {
        return {
          lines: [{ type: "warning", text: `ls: cannot access '${pathArg ?? targetPath}': No such file or directory` }],
          nextState: state,
          soundEffect: "error",
        };
      }

      if (node.type === "file") {
        return {
          lines: [{ type: "output", text: targetPath }],
          nextState: state,
        };
      }

      const entries = Object.entries(node.children).sort(([aName, aNode], [bName, bNode]) => {
        if (aNode.type !== bNode.type) return aNode.type === "dir" ? -1 : 1;
        return aName.localeCompare(bName);
      });

      if (entries.length === 0) {
        return {
          lines: [{ type: "info", text: "(empty directory)" }],
          nextState: state,
        };
      }

      const formatted = entries.map(([name, child]) =>
        child.type === "dir" ? `${name}/` : name
      );

      return {
        lines: [{ type: "output", text: formatted.join("   ") }],
        nextState: state,
      };
    }

    case "cd": {
      const targetArg = args[0] ?? "~";
      const targetPath = normalizePath(state.currentPath, targetArg);
      const node = resolveNode(host.filesystem, targetPath);

      if (!node) {
        return {
          lines: [{ type: "warning", text: `cd: ${targetArg}: No such file or directory` }],
          nextState: state,
          soundEffect: "error",
        };
      }

      if (node.type !== "dir") {
        return {
          lines: [{ type: "warning", text: `cd: ${targetArg}: Not a directory` }],
          nextState: state,
          soundEffect: "error",
        };
      }

      return {
        lines: [],
        nextState: { ...state, currentPath: targetPath },
      };
    }

    case "cat": {
      const fileArg = args[0];
      if (!fileArg) {
        return {
          lines: [{ type: "warning", text: "Usage: cat <file>" }],
          nextState: state,
          soundEffect: "error",
        };
      }

      const absPath = normalizePath(state.currentPath, fileArg);
      const node = resolveNode(host.filesystem, absPath);

      if (!node) {
        return {
          lines: [{ type: "warning", text: `cat: ${fileArg}: No such file or directory` }],
          nextState: state,
          soundEffect: "error",
        };
      }

      if (node.type === "dir") {
        return {
          lines: [{ type: "warning", text: `cat: ${fileArg}: Is a directory` }],
          nextState: state,
          soundEffect: "error",
        };
      }

      const fileKey = `${state.currentHostIp}:${absPath}`;
      const nextReadFiles = state.readFiles.includes(fileKey)
        ? state.readFiles
        : [...state.readFiles, fileKey];

      const lines = node.content.split("\n").map((line) => ({
        type: (line.includes("ALERT") || line.includes("MALICIOUS") || line.includes("Failed")
          ? "alert"
          : line.includes("WARN") || line.includes("PAYLOAD")
            ? "warning"
            : "output") as "alert" | "warning" | "output",
        text: line,
      }));

      return {
        lines,
        nextState: { ...state, readFiles: nextReadFiles },
      };
    }

    case "grep": {
      if (args.length < 2) {
        return {
          lines: [{ type: "warning", text: "Usage: grep <keyword> <file>" }],
          nextState: state,
          soundEffect: "error",
        };
      }

      const keyword = args[0];
      const fileArg = args[1];
      const absPath = normalizePath(state.currentPath, fileArg);
      const node = resolveNode(host.filesystem, absPath);

      if (!node || node.type !== "file") {
        return {
          lines: [{ type: "warning", text: `grep: ${fileArg}: No such file` }],
          nextState: state,
          soundEffect: "error",
        };
      }

      const lowerKeyword = keyword.toLowerCase();
      const matches = node.content
        .split("\n")
        .filter((line) => line.toLowerCase().includes(lowerKeyword));

      const grepKey = `${state.currentHostIp}:${absPath}:${lowerKeyword}`;
      const nextGreps = state.greppedQueries.includes(grepKey)
        ? state.greppedQueries
        : [...state.greppedQueries, grepKey];

      if (matches.length === 0) {
        return {
          lines: [{ type: "info", text: `grep: 0 matches for '${keyword}' in ${absPath}` }],
          nextState: { ...state, greppedQueries: nextGreps },
        };
      }

      return {
        lines: [
          { type: "info", text: `Found ${matches.length} matching line(s) in ${absPath}:` },
          ...matches.map((line) => ({
            type: (line.includes("Failed") || line.includes("ALERT")
              ? "alert"
              : "output") as "alert" | "output",
            text: line,
          })),
        ],
        nextState: { ...state, greppedQueries: nextGreps },
      };
    }

    case "scan": {
      const target = args[0] ?? incident.subnet;
      const nextScanned = state.scannedTargets.includes(target)
        ? state.scannedTargets
        : [...state.scannedTargets, target];

      // Subnet scan
      if (target.includes("/") || target === incident.subnet) {
        const allHosts = Object.values(incident.hosts);
        const discovered = Array.from(
          new Set([...state.discoveredIps, ...allHosts.map((h) => h.ip)])
        );

        const lines: Omit<import("@/src/types/terminal").TerminalLine, "id">[] = [
          { type: "info", text: `Scanning subnet ${target}...` },
        ];

        for (const h of allHosts) {
          const isIsolated = state.isolatedHosts.includes(h.ip);
          const closed = state.closedPorts[h.ip] ?? [];
          lines.push({
            type: h.ports.some((p) => p.state === "vulnerable" && !closed.includes(p.port))
              ? "warning"
              : "success",
            text: `HOST ${h.ip.padEnd(13)} (${h.hostname}) — ${h.role}${isIsolated ? " [ISOLATED]" : ""}`,
          });
          for (const portLine of formatPorts(h, closed)) {
            lines.push({
              type: portLine.includes("[VULNERABLE]") ? "alert" : "output",
              text: portLine,
            });
          }
        }

        return {
          lines,
          nextState: {
            ...state,
            discoveredIps: discovered,
            scannedTargets: nextScanned,
          },
        };
      }

      // Single host scan
      const targetHost = incident.hosts[target];
      if (!targetHost) {
        return {
          lines: [{ type: "warning", text: `scan: host '${target}' unreachable or not on ${incident.subnet}` }],
          nextState: { ...state, scannedTargets: nextScanned },
          soundEffect: "error",
        };
      }

      const closed = state.closedPorts[targetHost.ip] ?? [];
      const discovered = state.discoveredIps.includes(targetHost.ip)
        ? state.discoveredIps
        : [...state.discoveredIps, targetHost.ip];

      return {
        lines: [
          { type: "info", text: `Port scan report for ${targetHost.ip} (${targetHost.hostname}):` },
          ...formatPorts(targetHost, closed).map((portLine) => ({
            type: (portLine.includes("[VULNERABLE]") ? "alert" : "output") as "alert" | "output",
            text: portLine,
          })),
        ],
        nextState: {
          ...state,
          discoveredIps: discovered,
          scannedTargets: nextScanned,
        },
      };
    }

    case "connect":
    case "ssh": {
      let targetIp = args[0] ?? "";
      if (cmd === "ssh" && targetIp.includes("@")) {
        targetIp = targetIp.split("@")[1];
      }

      if (!targetIp) {
        return {
          lines: [{ type: "warning", text: `Usage: ${cmd} ${cmd === "ssh" ? "<user>@<ip>" : "<ip>"}` }],
          nextState: state,
          soundEffect: "error",
        };
      }

      const targetHost = incident.hosts[targetIp];
      if (!targetHost) {
        return {
          lines: [{ type: "warning", text: `${cmd}: could not resolve or reach host '${targetIp}'` }],
          nextState: state,
          soundEffect: "error",
        };
      }

      if (state.isolatedHosts.includes(targetIp)) {
        return {
          lines: [{ type: "alert", text: `${cmd}: connection refused — ${targetIp} is currently quarantined.` }],
          nextState: state,
          soundEffect: "error",
        };
      }

      if (targetHost.requiresPassword) {
        const providedPass = args[1];
        const cachedPass = state.discoveredCredentials[targetIp];
        if (
          providedPass !== targetHost.requiresPassword &&
          cachedPass !== targetHost.requiresPassword
        ) {
          return {
            lines: [
              {
                type: "alert",
                text: `Permission denied (password required for ${targetHost.user}@${targetIp}).`,
              },
              {
                type: "info",
                text: "Hint: Decode any captured payload first to extract the temporary credential.",
              },
            ],
            nextState: state,
            soundEffect: "error",
          };
        }
      }

      const discovered = state.discoveredIps.includes(targetIp)
        ? state.discoveredIps
        : [...state.discoveredIps, targetIp];

      return {
        lines: [
          {
            type: "success",
            text: `Connected to ${targetHost.hostname} (${targetHost.ip}) — ${targetHost.os}`,
          },
          ...(targetHost.requiresPassword && state.discoveredCredentials[targetIp]
            ? [{ type: "info" as const, text: "Authenticated using cached incident credential." }]
            : []),
        ],
        nextState: {
          ...state,
          currentHostIp: targetIp,
          currentPath: "/home/operator",
          discoveredIps: discovered,
        },
        soundEffect: "success",
      };
    }

    case "disconnect":
    case "exit": {
      if (state.currentHostIp === incident.gatewayIp) {
        return {
          lines: [{ type: "info", text: "Already on home gateway (killswitch-gw)." }],
          nextState: state,
        };
      }
      return {
        lines: [{ type: "info", text: `Session closed. Returned to ${incident.gatewayIp} (killswitch-gw).` }],
        nextState: {
          ...state,
          currentHostIp: incident.gatewayIp,
          currentPath: "/home/operator",
        },
      };
    }

    case "decode": {
      if (args.length < 2) {
        return {
          lines: [{ type: "warning", text: "Usage: decode <base64|hex> <string>" }],
          nextState: state,
          soundEffect: "error",
        };
      }

      const format = args[0].toLowerCase();
      const payload = args.slice(1).join(" ");

      let decoded: string | null = null;
      if (format === "base64" || format === "b64") {
        decoded = decodeBase64Safe(payload);
      } else if (format === "hex") {
        decoded = decodeHexSafe(payload);
      } else {
        return {
          lines: [{ type: "warning", text: `Unsupported encoding '${format}'. Use base64 or hex.` }],
          nextState: state,
          soundEffect: "error",
        };
      }

      if (decoded === null) {
        return {
          lines: [{ type: "warning", text: `Failed to decode ${format} string.` }],
          nextState: state,
          soundEffect: "error",
        };
      }

      const nextDecoded = state.decodedStrings.includes(payload)
        ? state.decodedStrings
        : [...state.decodedStrings, payload];
      const nextCreds = { ...state.discoveredCredentials };
      const nextIps = [...state.discoveredIps];

      // Auto-extract any pass=<pwd> or IPv4 addresses from decoded payload
      const passMatch = decoded.match(/pass=([^\s|;]+)/i);
      if (passMatch) {
        for (const h of Object.values(incident.hosts)) {
          if (h.requiresPassword === passMatch[1]) {
            nextCreds[h.ip] = passMatch[1];
          }
        }
      }

      const ipMatches = decoded.match(/\b\d{1,3}(?:\.\d{1,3}){3}\b/g);
      if (ipMatches) {
        for (const ip of ipMatches) {
          if (isValidIpv4(ip) && !nextIps.includes(ip)) {
            nextIps.push(ip);
          }
        }
      }

      return {
        lines: [
          { type: "success", text: `DECODED (${format.toUpperCase()}): ${decoded}` },
          ...(passMatch
            ? [{ type: "info" as const, text: `Credential cached in session keyring (pass=${passMatch[1]}).` }]
            : []),
        ],
        nextState: {
          ...state,
          decodedStrings: nextDecoded,
          discoveredCredentials: nextCreds,
          discoveredIps: nextIps,
        },
        soundEffect: "success",
      };
    }

    case "block": {
      const targetIp = args[0];
      if (!targetIp || !isValidIpv4(targetIp)) {
        return {
          lines: [{ type: "warning", text: "Usage: block <valid-ipv4>" }],
          nextState: state,
          soundEffect: "error",
        };
      }

      if (incident.hosts[targetIp]) {
        return {
          lines: [
            {
              type: "warning",
              text: `${targetIp} is an internal host. Use 'isolate ${targetIp}' to quarantine internal hosts.`,
            },
          ],
          nextState: state,
          soundEffect: "error",
        };
      }

      const nextBlocked = state.blockedIps.includes(targetIp)
        ? state.blockedIps
        : [...state.blockedIps, targetIp];

      return {
        lines: [
          {
            type: "success",
            text: `[FIREWALL] Added DENY ALL rule for external IP ${targetIp} (ingress + egress).`,
          },
        ],
        nextState: { ...state, blockedIps: nextBlocked },
        soundEffect: "success",
      };
    }

    case "isolate": {
      const targetIp = args[0];
      if (!targetIp || !isValidIpv4(targetIp)) {
        return {
          lines: [{ type: "warning", text: "Usage: isolate <internal-host-ip>" }],
          nextState: state,
          soundEffect: "error",
        };
      }

      if (targetIp === incident.gatewayIp) {
        return {
          lines: [{ type: "alert", text: "Refusing to isolate the active SOC gateway itself!" }],
          nextState: state,
          soundEffect: "error",
        };
      }

      if (!incident.hosts[targetIp]) {
        return {
          lines: [
            {
              type: "warning",
              text: `${targetIp} is not an internal subnet host. Use 'block ${targetIp}' for external IPs.`,
            },
          ],
          nextState: state,
          soundEffect: "error",
        };
      }

      const nextIsolated = state.isolatedHosts.includes(targetIp)
        ? state.isolatedHosts
        : [...state.isolatedHosts, targetIp];

      const disconnectedFromTarget = state.currentHostIp === targetIp;

      return {
        lines: [
          {
            type: "success",
            text: `[KILLSWITCH] Host ${targetIp} (${incident.hosts[targetIp].hostname}) quarantined on isolated VLAN.`,
          },
          ...(disconnectedFromTarget
            ? [{ type: "info" as const, text: `Active SSH session closed; returned to ${incident.gatewayIp}.` }]
            : []),
        ],
        nextState: {
          ...state,
          isolatedHosts: nextIsolated,
          currentHostIp: disconnectedFromTarget ? incident.gatewayIp : state.currentHostIp,
          currentPath: disconnectedFromTarget ? "/home/operator" : state.currentPath,
        },
        soundEffect: "success",
      };
    }

    case "close-port": {
      const portStr = args[0];
      const portNum = Number(portStr);
      if (!portStr || !Number.isInteger(portNum) || portNum < 1 || portNum > 65535) {
        return {
          lines: [{ type: "warning", text: "Usage: close-port <port-number>" }],
          nextState: state,
          soundEffect: "error",
        };
      }

      const portObj = host.ports.find((p) => p.port === portNum);
      if (!portObj) {
        return {
          lines: [{ type: "warning", text: `Port ${portNum} is not open on ${host.hostname} (${host.ip}).` }],
          nextState: state,
          soundEffect: "error",
        };
      }

      const existing = state.closedPorts[host.ip] ?? [];
      const nextForHost = existing.includes(portNum) ? existing : [...existing, portNum];

      return {
        lines: [
          {
            type: "success",
            text: `[HARDENING] Closed port ${portNum}/tcp (${portObj.service}) on ${host.hostname} (${host.ip}).`,
          },
        ],
        nextState: {
          ...state,
          closedPorts: {
            ...state.closedPorts,
            [host.ip]: nextForHost,
          },
        },
        soundEffect: "success",
      };
    }

    case "hint": {
      const nextStep = incident.steps.find(
        (s) => !state.completedStepIds.includes(s.id)
      );
      if (!nextStep) {
        return {
          lines: [{ type: "success", text: "All objectives for this incident are already complete!" }],
          nextState: state,
        };
      }
      return {
        lines: [
          { type: "hint", text: `[OBJECTIVE] ${nextStep.objective}` },
          { type: "hint", text: `[HINT] Try: ${nextStep.commandHint}` },
        ],
        nextState: state,
      };
    }

    case "incidents": {
      if (args[0]) {
        const num = Number(args[0]);
        const found = INCIDENTS.find((inc) => inc.number === num);
        if (found) {
          return {
            lines: [{ type: "info", text: `Switching to Incident #${found.number}...` }],
            nextState: state,
            switchIncidentId: found.id,
          };
        }
      }
      return {
        lines: [{ type: "info", text: "Opening Incident Selector..." }],
        nextState: state,
        openIncidentsModal: true,
      };
    }

    case "restart": {
      return {
        lines: [],
        nextState: state,
        restartIncident: true,
      };
    }

    default: {
      return {
        lines: [
          {
            type: "warning",
            text: `Unknown command '${cmd}'. Type 'help' for available commands or 'hint' for guidance.`,
          },
        ],
        nextState: state,
        soundEffect: "error",
      };
    }
  }
}
