import { IncidentConfig } from "@/src/types/terminal";

export const incident09Cryptojack: IncidentConfig = {
  id: "incident-09-cryptojack",
  number: 9,
  title: "Cryptojacking Botnet",
  subtitle: "Unauthenticated Redis hijack & XMRig mining pool egress",
  severity: "HIGH",
  defaultHintMode: "pro",
  initialThreat: 44,
  subnet: "10.24.0.0/24",
  gatewayIp: "10.24.0.1",
  initialAlert: [
    "[ALERT] Sustained 100% CPU spike & Stratum mining traffic on 10.24.0.0/24",
    "[SYS-MON] Rogue xmrig binary detected on cache tier.",
    "[SOC-SIEM] Scan the subnet to locate exposed cache services.",
  ],
  hosts: {
    "10.24.0.1": {
      ip: "10.24.0.1",
      hostname: "killswitch-gw",
      os: "Hardened Linux 6.6 LTS",
      role: "SOC Perimeter Gateway",
      user: "operator",
      ports: [{ port: 22, service: "ssh", state: "open" }],
      filesystem: {
        type: "dir",
        children: {
          home: {
            type: "dir",
            children: {
              operator: {
                type: "dir",
                children: {
                  "readme.txt": { type: "file", content: "Scan subnet and grep xmrig in /var/log/syslog." },
                },
              },
            },
          },
          var: {
            type: "dir",
            children: {
              log: {
                type: "dir",
                children: {
                  syslog: {
                    type: "file",
                    content: [
                      "2026-12-04T12:10:01Z systemd[1]: Redis cache healthy.",
                      "2026-12-04T12:12:44Z edr[612]: ALERT xmrig stratum+tcp://89.208.29.104:3333 spawned via redis-unauth on 10.24.0.92:6379",
                    ].join("\n"),
                  },
                },
              },
            },
          },
        },
      },
    },
    "10.24.0.92": {
      ip: "10.24.0.92",
      hostname: "cache-02",
      os: "Debian 12 Redis",
      role: "In-Memory Cache Node",
      user: "operator",
      ports: [
        { port: 22, service: "ssh", state: "open" },
        { port: 6379, service: "redis-unauth", state: "vulnerable" },
      ],
      filesystem: {
        type: "dir",
        children: {
          home: {
            type: "dir",
            children: {
              operator: {
                type: "dir",
                children: {
                  "redis_note.txt": {
                    type: "file",
                    content: "Redis port 6379 exposed without requirepass. Close port 6379.",
                  },
                },
              },
            },
          },
        },
      },
    },
  },
  steps: [
    {
      id: "xmr-step-1",
      title: "Scan Subnet for Exposed Redis",
      objective: "Step 1/5: Scan 10.24.0.0/24 to locate the exposed Redis port.",
      conceptualHint: "Run scan 10.24.0.0/24.",
      commandHint: "scan 10.24.0.0/24",
      quickCommands: ["scan 10.24.0.0/24"],
      checkCompleted: (state) => state.scannedTargets.includes("10.24.0.0/24"),
      onCompleteMessage: "[STEP 1 SOLVED] Unauthenticated Redis (6379) found on cache-02 (10.24.0.92).",
      threatDelta: -10,
    },
    {
      id: "xmr-step-2",
      title: "Locate Mining Pool IP",
      objective: "Step 2/5: Filter /var/log/syslog for 'xmrig' to find the mining pool IP.",
      conceptualHint: "Run grep xmrig /var/log/syslog.",
      commandHint: "grep xmrig /var/log/syslog",
      quickCommands: ["grep xmrig /var/log/syslog"],
      checkCompleted: (state) =>
        state.greppedQueries.some((q) => q.startsWith("10.24.0.1:/var/log/syslog:xmrig")) ||
        state.readFiles.includes("10.24.0.1:/var/log/syslog"),
      onCompleteMessage: "[STEP 2 SOLVED] Mining pool IP 89.208.29.104 identified.",
      threatDelta: -10,
    },
    {
      id: "xmr-step-3",
      title: "Block Mining Pool IP",
      objective: "Step 3/5: Block 89.208.29.104 at the firewall.",
      conceptualHint: "Run block 89.208.29.104.",
      commandHint: "block 89.208.29.104",
      quickCommands: ["block 89.208.29.104"],
      checkCompleted: (state) => state.blockedIps.includes("89.208.29.104"),
      onCompleteMessage: "[STEP 3 SOLVED] Mining pool 89.208.29.104 blocked.",
      threatDelta: -10,
    },
    {
      id: "xmr-step-4",
      title: "Connect to Cache Node",
      objective: "Step 4/5: Connect to cache-02 (10.24.0.92).",
      conceptualHint: "Run connect 10.24.0.92.",
      commandHint: "connect 10.24.0.92",
      quickCommands: ["connect 10.24.0.92"],
      checkCompleted: (state) => state.currentHostIp === "10.24.0.92",
      onCompleteMessage: "[STEP 4 SOLVED] Connected to cache-02 (10.24.0.92).",
      threatDelta: -10,
    },
    {
      id: "xmr-step-5",
      title: "Close Exposed Redis Port",
      objective: "Step 5/5: Close port 6379 on 10.24.0.92.",
      conceptualHint: "Run close-port 6379.",
      commandHint: "close-port 6379",
      quickCommands: ["close-port 6379"],
      checkCompleted: (state) => (state.closedPorts["10.24.0.92"] ?? []).includes(6379),
      onCompleteMessage: "[KILLSWITCH ENGAGED] Port 6379 closed on cache-02. Cryptojacking stopped!",
      threatDelta: -100,
    },
  ],
  debriefSummary:
    "You scanned the subnet to uncover unauthenticated Redis on cache-02, extracted the mining pool IP from syslog, blocked 89.208.29.104, and closed port 6379.",
  mitigationLessons: [
    "Always require authentication (requirepass/ACL) and bind Redis to private interfaces.",
    "Block outbound Stratum mining pool protocols at the egress firewall.",
  ],
};
