import { IncidentConfig } from "@/src/types/terminal";

export const incident08Insider: IncidentConfig = {
  id: "incident-08-insider",
  number: 8,
  title: "Insider Data Exfil",
  subtitle: "Unauthorized bulk archive staging & cloud drop sync",
  severity: "HIGH",
  defaultHintMode: "pro",
  initialThreat: 48,
  subnet: "10.24.0.0/24",
  gatewayIp: "10.24.0.1",
  initialAlert: [
    "[ALERT] DLP policy violation triggered on wkstn-exec-09 (10.24.0.89)",
    "[DLP-AGENT] 1.8 GB encrypted archive 'secrets.tar.gz' staged for external upload.",
    "[SOC-SIEM] Inspect /var/log/dlp.log immediately.",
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
                  "readme.txt": { type: "file", content: "Inspect /var/log/dlp.log." },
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
                  "dlp.log": {
                    type: "file",
                    content: [
                      "2026-12-04T11:05:10Z dlp[800]: ALERT host=10.24.0.89 user=r.vance archived /srv/ip/secrets.tar.gz",
                      "2026-12-04T11:05:12Z dlp[800]: SYNC_META base64='ZGVzdD0yMDMuMC4xMTMuOTl8cGFzcz1kbHA4MDg='",
                    ].join("\n"),
                  },
                },
              },
            },
          },
        },
      },
    },
    "10.24.0.89": {
      ip: "10.24.0.89",
      hostname: "wkstn-exec-09",
      os: "Ubuntu 24.04 Workstation",
      role: "Executive Workstation",
      user: "operator",
      requiresPassword: "dlp808",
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
                  "note.txt": { type: "file", content: "Check /tmp/.sync_manifest." },
                },
              },
            },
          },
          tmp: {
            type: "dir",
            children: {
              ".sync_manifest": {
                type: "file",
                content: "TARGET=203.0.113.99/drop\nFILE=/home/r.vance/secrets.tar.gz\nSTATUS=UPLOADING",
              },
            },
          },
        },
      },
    },
  },
  steps: [
    {
      id: "dlp-step-1",
      title: "Inspect DLP Alert Log",
      objective: "Step 1/5: Read /var/log/dlp.log to locate the staged host and Base64 metadata.",
      conceptualHint: "Run cat /var/log/dlp.log.",
      commandHint: "cat /var/log/dlp.log",
      quickCommands: ["cat /var/log/dlp.log"],
      checkCompleted: (state) => state.readFiles.includes("10.24.0.1:/var/log/dlp.log"),
      onCompleteMessage: "[STEP 1 SOLVED] DLP violation traced to 10.24.0.89 with Base64 metadata.",
      threatDelta: -10,
    },
    {
      id: "dlp-step-2",
      title: "Decode Sync Metadata",
      objective: "Step 2/5: Decode Base64 string ZGVzdD0yMDMuMC4xMTMuOTl8cGFzcz1kbHA4MDg=.",
      conceptualHint: "Run decode base64 on the SYNC_META value.",
      commandHint: "decode base64 ZGVzdD0yMDMuMC4xMTMuOTl8cGFzcz1kbHA4MDg=",
      quickCommands: ["decode base64 ZGVzdD0yMDMuMC4xMTMuOTl8cGFzcz1kbHA4MDg="],
      checkCompleted: (state) => state.decodedStrings.includes("ZGVzdD0yMDMuMC4xMTMuOTl8cGFzcz1kbHA4MDg="),
      onCompleteMessage: "[STEP 2 SOLVED] Decoded external drop IP 203.0.113.99 and pass=dlp808.",
      threatDelta: -10,
    },
    {
      id: "dlp-step-3",
      title: "Verify Staging Manifest",
      objective: "Step 3/5: Connect to 10.24.0.89 and read /tmp/.sync_manifest.",
      conceptualHint: "Connect to 10.24.0.89 and cat /tmp/.sync_manifest.",
      commandHint: "connect 10.24.0.89 -> cat /tmp/.sync_manifest",
      quickCommands: ["connect 10.24.0.89", "cat /tmp/.sync_manifest"],
      checkCompleted: (state) => state.readFiles.includes("10.24.0.89:/tmp/.sync_manifest"),
      onCompleteMessage: "[STEP 3 SOLVED] Active upload to 203.0.113.99 confirmed.",
      threatDelta: -10,
    },
    {
      id: "dlp-step-4",
      title: "Block External Cloud Drop",
      objective: "Step 4/5: Block 203.0.113.99 at the perimeter firewall.",
      conceptualHint: "Run block 203.0.113.99.",
      commandHint: "block 203.0.113.99",
      quickCommands: ["block 203.0.113.99"],
      checkCompleted: (state) => state.blockedIps.includes("203.0.113.99"),
      onCompleteMessage: "[STEP 4 SOLVED] External drop destination 203.0.113.99 blocked.",
      threatDelta: -10,
    },
    {
      id: "dlp-step-5",
      title: "Isolate Workstation",
      objective: "Step 5/5: Isolate 10.24.0.89 to halt all data transfer.",
      conceptualHint: "Run isolate 10.24.0.89.",
      commandHint: "isolate 10.24.0.89",
      quickCommands: ["isolate 10.24.0.89"],
      checkCompleted: (state) => state.isolatedHosts.includes("10.24.0.89"),
      onCompleteMessage: "[KILLSWITCH ENGAGED] wkstn-exec-09 (10.24.0.89) isolated!",
      threatDelta: -100,
    },
  ],
  debriefSummary:
    "You investigated the DLP alert in /var/log/dlp.log, decoded the sync destination, verified /tmp/.sync_manifest on wkstn-exec-09, blocked 203.0.113.99, and quarantined the workstation.",
  mitigationLessons: [
    "Enforce DLP egress rules on bulk archive uploads and unapproved cloud storage.",
    "Apply least-privilege access controls to sensitive intellectual property shares.",
  ],
};
