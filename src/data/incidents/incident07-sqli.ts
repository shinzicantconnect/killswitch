import { IncidentConfig } from "@/src/types/terminal";

export const incident07Sqli: IncidentConfig = {
  id: "incident-07-sqli",
  number: 7,
  title: "SQL Injection Breach",
  subtitle: "Automated UNION SELECT dump & exposed MySQL port",
  severity: "HIGH",
  defaultHintMode: "pro",
  initialThreat: 45,
  subnet: "10.24.0.0/24",
  gatewayIp: "10.24.0.1",
  initialAlert: [
    "[ALERT] WAF detected UNION SELECT SQLi burst against web-portal-01 (10.24.0.71)",
    "[IDS-SENSOR] Database error leakage observed in /var/log/nginx-access.log.",
    "[SOC-SIEM] Filter /var/log/nginx-access.log for UNION queries.",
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
                  "readme.txt": { type: "file", content: "Grep UNION in /var/log/nginx-access.log." },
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
                  "nginx-access.log": {
                    type: "file",
                    content: [
                      "10.24.0.14 - - [04/Dec/2026:10:01:02] \"GET /health HTTP/1.1\" 200",
                      "193.32.162.45 - - [04/Dec/2026:10:02:11] \"GET /items?id=1' UNION SELECT username,password_hash FROM users-- HTTP/1.1\" 200",
                      "193.32.162.45 - - [04/Dec/2026:10:02:14] \"GET /items?id=1' UNION SELECT table_name,null FROM information_schema.tables-- HTTP/1.1\" 200",
                    ].join("\n"),
                  },
                },
              },
            },
          },
        },
      },
    },
    "10.24.0.71": {
      ip: "10.24.0.71",
      hostname: "web-portal-01",
      os: "Debian 12 LAMP",
      role: "Customer Web Portal",
      user: "operator",
      ports: [
        { port: 22, service: "ssh", state: "open" },
        { port: 443, service: "https", state: "open" },
        { port: 3306, service: "mysql-public", state: "vulnerable" },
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
                  "db_note.txt": {
                    type: "file",
                    content: "MySQL 3306 is bound to 0.0.0.0 instead of 127.0.0.1. Close port 3306.",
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
      id: "sqli-step-1",
      title: "Filter Access Logs for SQLi",
      objective: "Step 1/5: Filter /var/log/nginx-access.log for 'UNION' to identify the attacker IP.",
      conceptualHint: "Use grep UNION /var/log/nginx-access.log.",
      commandHint: "grep UNION /var/log/nginx-access.log",
      quickCommands: ["grep UNION /var/log/nginx-access.log"],
      checkCompleted: (state) =>
        state.greppedQueries.some((q) => q.startsWith("10.24.0.1:/var/log/nginx-access.log:union")) ||
        state.readFiles.includes("10.24.0.1:/var/log/nginx-access.log"),
      onCompleteMessage: "[STEP 1 SOLVED] SQLi attacker IP 193.32.162.45 identified.",
      threatDelta: -10,
    },
    {
      id: "sqli-step-2",
      title: "Scan Portal Host Ports",
      objective: "Step 2/5: Scan 10.24.0.71 to check for exposed database ports.",
      conceptualHint: "Run scan 10.24.0.71.",
      commandHint: "scan 10.24.0.71",
      quickCommands: ["scan 10.24.0.71"],
      checkCompleted: (state) =>
        state.scannedTargets.includes("10.24.0.71") ||
        state.scannedTargets.includes("10.24.0.0/24"),
      onCompleteMessage: "[STEP 2 SOLVED] Exposed MySQL port 3306 detected on 10.24.0.71.",
      threatDelta: -10,
    },
    {
      id: "sqli-step-3",
      title: "Block SQLi Source IP",
      objective: "Step 3/5: Block attacker IP 193.32.162.45 at the firewall.",
      conceptualHint: "Run block 193.32.162.45.",
      commandHint: "block 193.32.162.45",
      quickCommands: ["block 193.32.162.45"],
      checkCompleted: (state) => state.blockedIps.includes("193.32.162.45"),
      onCompleteMessage: "[STEP 3 SOLVED] Blocked SQLi attacker 193.32.162.45.",
      threatDelta: -10,
    },
    {
      id: "sqli-step-4",
      title: "Connect to Web Portal",
      objective: "Step 4/5: Connect to web-portal-01 (10.24.0.71).",
      conceptualHint: "Run connect 10.24.0.71.",
      commandHint: "connect 10.24.0.71",
      quickCommands: ["connect 10.24.0.71"],
      checkCompleted: (state) => state.currentHostIp === "10.24.0.71",
      onCompleteMessage: "[STEP 4 SOLVED] Connected to web-portal-01 (10.24.0.71).",
      threatDelta: -10,
    },
    {
      id: "sqli-step-5",
      title: "Close Exposed MySQL Port",
      objective: "Step 5/5: Close port 3306 on 10.24.0.71.",
      conceptualHint: "Run close-port 3306.",
      commandHint: "close-port 3306",
      quickCommands: ["close-port 3306"],
      checkCompleted: (state) => (state.closedPorts["10.24.0.71"] ?? []).includes(3306),
      onCompleteMessage: "[KILLSWITCH ENGAGED] Port 3306 closed on web-portal-01!",
      threatDelta: -100,
    },
  ],
  debriefSummary:
    "You filtered nginx-access.log for UNION SELECT payloads, scanned web-portal-01 to uncover exposed MySQL port 3306, blocked 193.32.162.45, and closed port 3306.",
  mitigationLessons: [
    "Always use parameterized prepared statements instead of string-concatenated SQL queries.",
    "Bind databases to localhost or private internal VLANs, never 0.0.0.0.",
  ],
};
