import { IncidentConfig } from "@/src/types/terminal";

export const incident02Bruteforce: IncidentConfig = {
  id: "incident-02-bruteforce",
  number: 2,
  title: "Brute Force at Dawn",
  subtitle: "Automated SSH credential stuffing & exposed dev-service port",
  severity: "HIGH",
  defaultHintMode: "pro",
  initialThreat: 48,
  subnet: "10.24.0.0/24",
  gatewayIp: "10.24.0.1",
  initialAlert: [
    "[ALERT] High-volume SSH authentication failures detected on 10.24.0.0/24",
    "[IDS-SENSOR] Potential credential-stuffing botnet targeting exposed internal dev services.",
    "[SOC-SIEM] Investigate /var/log/auth.log and enumerate the subnet.",
  ],
  hosts: {
    "10.24.0.1": {
      ip: "10.24.0.1",
      hostname: "killswitch-gw",
      os: "Hardened Linux 6.6 LTS",
      role: "SOC Perimeter Gateway",
      user: "operator",
      ports: [
        { port: 22, service: "ssh", state: "open" },
        { port: 443, service: "https-mgmt", state: "open" },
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
                  "readme.txt": {
                    type: "file",
                    content: [
                      "INCIDENT 02 // BRUTE FORCE RESPONSE",
                      "-----------------------------------",
                      "Use 'grep <keyword> <file>' to filter large authentication logs.",
                      "Use 'scan 10.24.0.0/24' to identify hosts with exposed non-standard ports.",
                      "Use 'close-port <port>' after connecting to a vulnerable host.",
                    ].join("\n"),
                  },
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
                  "auth.log": {
                    type: "file",
                    content: [
                      "2026-12-04T05:10:01Z sshd[2201]: Accepted publickey for operator from 10.24.0.5 port 51022",
                      "2026-12-04T05:11:12Z sshd[2240]: Failed password for invalid user admin from 91.214.124.88 port 44102 ssh2",
                      "2026-12-04T05:11:13Z sshd[2241]: Failed password for root from 91.214.124.88 port 44105 ssh2",
                      "2026-12-04T05:11:14Z sshd[2242]: Failed password for invalid user deploy from 91.214.124.88 port 44108 ssh2",
                      "2026-12-04T05:11:15Z sshd[2243]: Failed password for invalid user dev from 91.214.124.88 port 44112 ssh2",
                      "2026-12-04T05:11:16Z sshd[2244]: Failed password for invalid user postgres from 91.214.124.88 port 44118 ssh2",
                      "2026-12-04T05:11:18Z sshd[2245]: Connection closed by authenticating user root 91.214.124.88 [preauth]",
                      "2026-12-04T05:12:00Z systemd-logind[801]: New session 44 of user operator.",
                    ].join("\n"),
                  },
                  syslog: {
                    type: "file",
                    content: [
                      "2026-12-04T05:11:20Z fail2ban[904]: WARN burst threshold exceeded on SSH.",
                      "2026-12-04T05:11:25Z netmon[410]: Notice: staging server port 2222 responding to external probes.",
                    ].join("\n"),
                  },
                },
              },
            },
          },
        },
      },
    },
    "10.24.0.10": {
      ip: "10.24.0.10",
      hostname: "dc-01",
      os: "Linux / Samba AD DC",
      role: "Internal Directory Controller",
      user: "operator",
      ports: [
        { port: 53, service: "dns", state: "open" },
        { port: 389, service: "ldap", state: "open" },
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
                  "status.txt": {
                    type: "file",
                    content: "DC-01 HEALTHY.",
                  },
                },
              },
            },
          },
        },
      },
    },
    "10.24.0.22": {
      ip: "10.24.0.22",
      hostname: "dev-stage-02",
      os: "Debian 12",
      role: "Staging Build Server",
      user: "operator",
      ports: [
        { port: 22, service: "ssh", state: "open" },
        { port: 2222, service: "dev-ssh-debug", state: "vulnerable" },
        { port: 8080, service: "http-staging", state: "open" },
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
                  "deploy_notes.txt": {
                    type: "file",
                    content:
                      "Temporary debug SSH daemon left listening on port 2222 without key-only enforcement. Close port 2222 immediately.",
                  },
                },
              },
            },
          },
          etc: {
            type: "dir",
            children: {
              "sshd_debug.conf": {
                type: "file",
                content: "Port 2222\nPasswordAuthentication yes\nPermitRootLogin yes",
              },
            },
          },
        },
      },
    },
  },
  steps: [
    {
      id: "brute-step-1",
      title: "Filter Auth Logs for Failures",
      objective: "Step 1/5: Filter /var/log/auth.log for failed logins to identify the attacking IP.",
      conceptualHint: "Use grep with the keyword 'Failed' on /var/log/auth.log.",
      commandHint: "grep Failed /var/log/auth.log",
      quickCommands: ["grep Failed /var/log/auth.log", "cat /var/log/auth.log"],
      checkCompleted: (state) =>
        state.greppedQueries.some((q) => q.startsWith("10.24.0.1:/var/log/auth.log:failed")) ||
        state.readFiles.includes("10.24.0.1:/var/log/auth.log"),
      onCompleteMessage:
        "[STEP 1 SOLVED] Attacker IP identified: 91.214.124.88 hammering SSH authentication.",
      threatDelta: -8,
    },
    {
      id: "brute-step-2",
      title: "Scan Subnet for Exposed Ports",
      objective: "Step 2/5: Scan subnet 10.24.0.0/24 to locate any exposed vulnerable dev ports.",
      conceptualHint: "Run a network scan against the 10.24.0.0/24 subnet.",
      commandHint: "scan 10.24.0.0/24",
      quickCommands: ["scan 10.24.0.0/24"],
      checkCompleted: (state) => state.scannedTargets.includes("10.24.0.0/24"),
      onCompleteMessage:
        "[STEP 2 SOLVED] Subnet scan revealed exposed vulnerable port 2222 (dev-ssh-debug) on 10.24.0.22.",
      threatDelta: -8,
    },
    {
      id: "brute-step-3",
      title: "Block Attacking IP",
      objective: "Step 3/5: Block the brute-force source IP (91.214.124.88) at the firewall.",
      conceptualHint: "Use the block command on the attacking external IP found in auth.log.",
      commandHint: "block 91.214.124.88",
      quickCommands: ["block 91.214.124.88"],
      checkCompleted: (state) => state.blockedIps.includes("91.214.124.88"),
      onCompleteMessage:
        "[STEP 3 SOLVED] Attacking IP 91.214.124.88 dropped at perimeter firewall.",
      threatDelta: -10,
    },
    {
      id: "brute-step-4",
      title: "Connect to Staging Server",
      objective: "Step 4/5: Connect to 10.24.0.22 so you can remediate its exposed port.",
      conceptualHint: "Establish a remote session to host 10.24.0.22.",
      commandHint: "connect 10.24.0.22",
      quickCommands: ["connect 10.24.0.22"],
      checkCompleted: (state) => state.currentHostIp === "10.24.0.22",
      onCompleteMessage:
        "[STEP 4 SOLVED] Connected to dev-stage-02 (10.24.0.22).",
      threatDelta: -8,
    },
    {
      id: "brute-step-5",
      title: "Close Vulnerable Dev Port",
      objective: "Step 5/5: Close vulnerable port 2222 on 10.24.0.22 to harden the network.",
      conceptualHint: "Run close-port on the exposed port number while connected to 10.24.0.22.",
      commandHint: "close-port 2222",
      quickCommands: ["close-port 2222"],
      checkCompleted: (state) =>
        (state.closedPorts["10.24.0.22"] ?? []).includes(2222),
      onCompleteMessage:
        "[KILLSWITCH ENGAGED] Port 2222 closed on dev-stage-02. Brute-force vector eliminated!",
      threatDelta: -100,
    },
  ],
  debriefSummary:
    "You filtered /var/log/auth.log to pinpoint the brute-force source (91.214.124.88), scanned 10.24.0.0/24 to discover exposed debug port 2222 on dev-stage-02 (10.24.0.22), blocked the attacker at the firewall, and closed the vulnerable port.",
  mitigationLessons: [
    "Enforce SSH key-only authentication and disable root password login.",
    "Run regular internal subnet scans to catch forgotten debug/staging ports.",
    "Deploy rate-limiting or automated IP blocking (e.g., fail2ban) on edge SSH.",
  ],
};
