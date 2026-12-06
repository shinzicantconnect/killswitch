import { IncidentConfig } from "@/src/types/terminal";

export const incident03Ransomware: IncidentConfig = {
  id: "incident-03-ransomware",
  number: 3,
  title: "Ransomware Shadow Drop",
  subtitle: "SMB lateral staging & hex-encoded encryption key drop",
  severity: "CRITICAL",
  defaultHintMode: "pro",
  initialThreat: 55,
  subnet: "10.24.0.0/24",
  gatewayIp: "10.24.0.1",
  initialAlert: [
    "[ALERT] Mass file-rename burst detected on file server 10.24.0.35 (fs-corp-01)",
    "[EDR-SENSOR] Shadow-copy deletion attempt flagged in /var/log/syslog.",
    "[SOC-SIEM] Filter /var/log/syslog for ENCRYPT events immediately.",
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
                    content: "Check /var/log/syslog for ransomware staging indicators.",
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
                  syslog: {
                    type: "file",
                    content: [
                      "2026-12-04T06:01:10Z systemd[1]: Started SMB Audit Daemon.",
                      "2026-12-04T06:02:14Z edr[501]: ALERT ENCRYPT_STAGE host=10.24.0.35 drop=/tmp/.ransom_note",
                      "2026-12-04T06:02:15Z edr[501]: ENCRYPT_HEX=63323d34352e3133352e3233322e31397c706173733d6b6579393931",
                      "2026-12-04T06:02:18Z netflow[902]: EGRESS 10.24.0.35 -> 45.135.232.19:443",
                    ].join("\n"),
                  },
                },
              },
            },
          },
        },
      },
    },
    "10.24.0.35": {
      ip: "10.24.0.35",
      hostname: "fs-corp-01",
      os: "Ubuntu 24.04 File Server",
      role: "Corporate SMB File Share",
      user: "operator",
      requiresPassword: "key991",
      ports: [
        { port: 22, service: "ssh", state: "open" },
        { port: 445, service: "smb", state: "vulnerable" },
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
                  "shares.txt": {
                    type: "file",
                    content: "Active SMB shares: /srv/finance, /srv/hr. Check /tmp/.ransom_note.",
                  },
                },
              },
            },
          },
          tmp: {
            type: "dir",
            children: {
              ".ransom_note": {
                type: "file",
                content: [
                  "=== LOCKBIT_SIM_V4 ===",
                  "All corporate shares queued for encryption.",
                  "Key escrow beacon: 45.135.232.19",
                ].join("\n"),
              },
            },
          },
        },
      },
    },
  },
  steps: [
    {
      id: "ransom-step-1",
      title: "Locate Encryption Staging Alert",
      objective: "Step 1/5: Filter /var/log/syslog for 'ENCRYPT' to uncover the staged host and hex payload.",
      conceptualHint: "Use grep with keyword ENCRYPT on /var/log/syslog.",
      commandHint: "grep ENCRYPT /var/log/syslog",
      quickCommands: ["grep ENCRYPT /var/log/syslog"],
      checkCompleted: (state) =>
        state.greppedQueries.some((q) => q.startsWith("10.24.0.1:/var/log/syslog:encrypt")) ||
        state.readFiles.includes("10.24.0.1:/var/log/syslog"),
      onCompleteMessage: "[STEP 1 SOLVED] Found ransomware staging on 10.24.0.35 and hex-encoded C2/password.",
      threatDelta: -10,
    },
    {
      id: "ransom-step-2",
      title: "Decode Hex Payload",
      objective: "Step 2/5: Decode the hex string captured in syslog to extract the C2 IP and SSH password.",
      conceptualHint: "Run decode hex <string> on the ENCRYPT_HEX value.",
      commandHint: "decode hex 63323d34352e3133352e3233322e31397c706173733d6b6579393931",
      quickCommands: ["decode hex 63323d34352e3133352e3233322e31397c706173733d6b6579393931"],
      checkCompleted: (state) =>
        state.decodedStrings.includes("63323d34352e3133352e3233322e31397c706173733d6b6579393931"),
      onCompleteMessage: "[STEP 2 SOLVED] Decoded C2=45.135.232.19 and credential pass=key991.",
      threatDelta: -10,
    },
    {
      id: "ransom-step-3",
      title: "Inspect File Server Staging",
      objective: "Step 3/5: Connect to 10.24.0.35 and read /tmp/.ransom_note.",
      conceptualHint: "Connect to 10.24.0.35 and inspect /tmp/.ransom_note.",
      commandHint: "connect 10.24.0.35 -> cat /tmp/.ransom_note",
      quickCommands: ["connect 10.24.0.35", "cat /tmp/.ransom_note"],
      checkCompleted: (state) => state.readFiles.includes("10.24.0.35:/tmp/.ransom_note"),
      onCompleteMessage: "[STEP 3 SOLVED] Confirmed ransomware staging artifact on fs-corp-01.",
      threatDelta: -10,
    },
    {
      id: "ransom-step-4",
      title: "Block Key Escrow C2",
      objective: "Step 4/5: Block the ransomware C2 IP (45.135.232.19) at the firewall.",
      conceptualHint: "Use block on the external C2 IP 45.135.232.19.",
      commandHint: "block 45.135.232.19",
      quickCommands: ["block 45.135.232.19"],
      checkCompleted: (state) => state.blockedIps.includes("45.135.232.19"),
      onCompleteMessage: "[STEP 4 SOLVED] Blocked key escrow server 45.135.232.19.",
      threatDelta: -10,
    },
    {
      id: "ransom-step-5",
      title: "Isolate File Server",
      objective: "Step 5/5: Isolate 10.24.0.35 immediately to halt SMB lateral encryption.",
      conceptualHint: "Run isolate on internal host 10.24.0.35.",
      commandHint: "isolate 10.24.0.35",
      quickCommands: ["isolate 10.24.0.35"],
      checkCompleted: (state) => state.isolatedHosts.includes("10.24.0.35"),
      onCompleteMessage: "[KILLSWITCH ENGAGED] fs-corp-01 (10.24.0.35) isolated before share encryption!",
      threatDelta: -100,
    },
  ],
  debriefSummary:
    "You spotted the ransomware staging in syslog, decoded the hex C2 configuration, verified /tmp/.ransom_note on fs-corp-01, blocked 45.135.232.19, and quarantined the file server before encryption could spread.",
  mitigationLessons: [
    "Restrict SMB (445) lateral access between workstations and file servers.",
    "Maintain immutable, offline volume shadow copies and backups.",
    "Alert on rapid mass file-rename bursts and hidden staging files in /tmp.",
  ],
};
