import { IncidentConfig } from "@/src/types/terminal";

export const incident10ZeroDay: IncidentConfig = {
  id: "incident-10-zeroday",
  number: 10,
  title: "Zero-Day Edge Exploit",
  subtitle: "Active APT implant on perimeter VPN appliance",
  severity: "CRITICAL",
  defaultHintMode: "pro",
  initialThreat: 62,
  subnet: "10.24.0.0/24",
  gatewayIp: "10.24.0.1",
  initialAlert: [
    "[ALERT] CRITICAL APT MEMORY IMPLANT DETECTED ON vpn-edge-01 (10.24.0.100)",
    "[SOC-SIEM] Zero-day pre-auth RCE signature matched in /var/log/ids.log.",
    "[SOC-SIEM] Filter /var/log/ids.log for EXPLOIT immediately!",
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
                  "readme.txt": { type: "file", content: "Grep EXPLOIT in /var/log/ids.log." },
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
                  "ids.log": {
                    type: "file",
                    content: [
                      "2026-12-04T14:00:01Z suricata[101]: Signatures loaded.",
                      "2026-12-04T14:01:22Z suricata[101]: ALERT EXPLOIT CVE-2026-XXXX pre-auth RCE from 194.26.135.66 -> 10.24.0.100:8443",
                      "2026-12-04T14:01:24Z suricata[101]: IMPLANT_CFG base64='YzI9MTk0LjI2LjEzNS42NnxwYXNzPWFwdDAwMA=='",
                    ].join("\n"),
                  },
                },
              },
            },
          },
        },
      },
    },
    "10.24.0.100": {
      ip: "10.24.0.100",
      hostname: "vpn-edge-01",
      os: "Hardened VPNOS 9.1",
      role: "Edge VPN Concentrator",
      user: "operator",
      requiresPassword: "apt000",
      ports: [
        { port: 22, service: "ssh", state: "open" },
        { port: 8443, service: "vpn-portal", state: "vulnerable" },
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
                  "triage.txt": { type: "file", content: "Inspect /tmp/.apt_implant." },
                },
              },
            },
          },
          tmp: {
            type: "dir",
            children: {
              ".apt_implant": {
                type: "file",
                content: [
                  "# APT MEMORY-RESIDENT WEB SHELL",
                  "C2_CALLBACK=194.26.135.66:443",
                  "STATUS=ACTIVE_BEACON",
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
      id: "apt-step-1",
      title: "Filter IDS Log for Zero-Day",
      objective: "Step 1/5: Filter /var/log/ids.log for 'EXPLOIT' to uncover the APT C2 and payload.",
      conceptualHint: "Run grep EXPLOIT /var/log/ids.log.",
      commandHint: "grep EXPLOIT /var/log/ids.log",
      quickCommands: ["grep EXPLOIT /var/log/ids.log", "cat /var/log/ids.log"],
      checkCompleted: (state) =>
        state.greppedQueries.some((q) => q.startsWith("10.24.0.1:/var/log/ids.log:exploit")) ||
        state.readFiles.includes("10.24.0.1:/var/log/ids.log"),
      onCompleteMessage: "[STEP 1 SOLVED] APT exploit traced to 194.26.135.66 against 10.24.0.100.",
      threatDelta: -10,
    },
    {
      id: "apt-step-2",
      title: "Decode Implant Config",
      objective: "Step 2/5: Decode Base64 string YzI9MTk0LjI2LjEzNS42NnxwYXNzPWFwdDAwMA==.",
      conceptualHint: "Run decode base64 on the IMPLANT_CFG string.",
      commandHint: "decode base64 YzI9MTk0LjI2LjEzNS42NnxwYXNzPWFwdDAwMA==",
      quickCommands: ["decode base64 YzI9MTk0LjI2LjEzNS42NnxwYXNzPWFwdDAwMA=="],
      checkCompleted: (state) => state.decodedStrings.includes("YzI9MTk0LjI2LjEzNS42NnxwYXNzPWFwdDAwMA=="),
      onCompleteMessage: "[STEP 2 SOLVED] Decoded C2=194.26.135.66 and pass=apt000.",
      threatDelta: -10,
    },
    {
      id: "apt-step-3",
      title: "Inspect Edge VPN Implant",
      objective: "Step 3/5: Connect to 10.24.0.100 and read /tmp/.apt_implant.",
      conceptualHint: "Connect to 10.24.0.100 and cat /tmp/.apt_implant.",
      commandHint: "connect 10.24.0.100 -> cat /tmp/.apt_implant",
      quickCommands: ["connect 10.24.0.100", "cat /tmp/.apt_implant"],
      checkCompleted: (state) => state.readFiles.includes("10.24.0.100:/tmp/.apt_implant"),
      onCompleteMessage: "[STEP 3 SOLVED] Active APT web shell verified on vpn-edge-01.",
      threatDelta: -10,
    },
    {
      id: "apt-step-4",
      title: "Block APT C2 Server",
      objective: "Step 4/5: Block 194.26.135.66 at the perimeter firewall.",
      conceptualHint: "Run block 194.26.135.66.",
      commandHint: "block 194.26.135.66",
      quickCommands: ["block 194.26.135.66"],
      checkCompleted: (state) => state.blockedIps.includes("194.26.135.66"),
      onCompleteMessage: "[STEP 4 SOLVED] APT C2 server 194.26.135.66 blocked.",
      threatDelta: -10,
    },
    {
      id: "apt-step-5",
      title: "Isolate Compromised VPN Edge",
      objective: "Step 5/5: Isolate 10.24.0.100 to sever the APT foothold.",
      conceptualHint: "Run isolate 10.24.0.100.",
      commandHint: "isolate 10.24.0.100",
      quickCommands: ["isolate 10.24.0.100"],
      checkCompleted: (state) => state.isolatedHosts.includes("10.24.0.100"),
      onCompleteMessage: "[KILLSWITCH ENGAGED] vpn-edge-01 (10.24.0.100) isolated. All 10 incidents neutralized!",
      threatDelta: -100,
    },
  ],
  debriefSummary:
    "You caught the zero-day pre-auth RCE in ids.log, decoded the APT implant config, inspected /tmp/.apt_implant on vpn-edge-01, blocked 194.26.135.66, and isolated the compromised VPN appliance.",
  mitigationLessons: [
    "Apply emergency virtual patching / WAF rules and isolate edge appliances during zero-day disclosures.",
    "Never expose VPN management interfaces directly to the public internet.",
  ],
};
