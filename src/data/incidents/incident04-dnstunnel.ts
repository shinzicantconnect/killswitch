import { IncidentConfig } from "@/src/types/terminal";

export const incident04DnsTunnel: IncidentConfig = {
  id: "incident-04-dnstunnel",
  number: 4,
  title: "DNS Tunneling Exfil",
  subtitle: "Covert DNS TXT exfiltration from production database",
  severity: "HIGH",
  defaultHintMode: "pro",
  initialThreat: 46,
  subnet: "10.24.0.0/24",
  gatewayIp: "10.24.0.1",
  initialAlert: [
    "[ALERT] High-entropy DNS TXT query spike detected on 10.24.0.0/24",
    "[NDR-SENSOR] Suspected covert DNS tunnel from db-prod-01 (10.24.0.40).",
    "[SOC-SIEM] Inspect /var/log/dns.log to identify the rogue resolver.",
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
                  "readme.txt": { type: "file", content: "Inspect /var/log/dns.log for TXT exfil." },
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
                  "dns.log": {
                    type: "file",
                    content: [
                      "2026-12-04T07:10:02Z dnsmasq[311]: query[A] api.corp.local from 10.24.0.10",
                      "2026-12-04T07:10:15Z dnsmasq[311]: ALERT query[TXT] a9f8e1c2.exfil.bad-actor.net from 10.24.0.40 -> forward 198.51.100.77",
                      "2026-12-04T07:10:16Z dnsmasq[311]: TUNNEL_META base64='ZXhmaWw9c3FsX2R1bXB8cG9ydD01MzUz'",
                    ].join("\n"),
                  },
                },
              },
            },
          },
        },
      },
    },
    "10.24.0.40": {
      ip: "10.24.0.40",
      hostname: "db-prod-01",
      os: "Debian 12 PostgreSQL",
      role: "Production Database Server",
      user: "operator",
      ports: [
        { port: 22, service: "ssh", state: "open" },
        { port: 5432, service: "postgresql", state: "open" },
        { port: 5353, service: "rogue-dns-tunnel", state: "vulnerable" },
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
                  "tunnel.txt": {
                    type: "file",
                    content: "Rogue iodine DNS-tunnel daemon bound to port 5353.",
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
      id: "dns-step-1",
      title: "Inspect DNS Query Logs",
      objective: "Step 1/5: Read /var/log/dns.log to locate the rogue DNS resolver and payload.",
      conceptualHint: "Use cat on /var/log/dns.log.",
      commandHint: "cat /var/log/dns.log",
      quickCommands: ["cat /var/log/dns.log"],
      checkCompleted: (state) => state.readFiles.includes("10.24.0.1:/var/log/dns.log"),
      onCompleteMessage: "[STEP 1 SOLVED] Rogue resolver 198.51.100.77 and Base64 metadata found.",
      threatDelta: -10,
    },
    {
      id: "dns-step-2",
      title: "Decode Tunnel Metadata",
      objective: "Step 2/5: Decode Base64 string ZXhmaWw9c3FsX2R1bXB8cG9ydD01MzUz.",
      conceptualHint: "Use decode base64 on the captured TUNNEL_META string.",
      commandHint: "decode base64 ZXhmaWw9c3FsX2R1bXB8cG9ydD01MzUz",
      quickCommands: ["decode base64 ZXhmaWw9c3FsX2R1bXB8cG9ydD01MzUz"],
      checkCompleted: (state) => state.decodedStrings.includes("ZXhmaWw9c3FsX2R1bXB8cG9ydD01MzUz"),
      onCompleteMessage: "[STEP 2 SOLVED] Tunnel confirmed exfiltrating sql_dump via port 5353.",
      threatDelta: -10,
    },
    {
      id: "dns-step-3",
      title: "Block Rogue DNS Resolver",
      objective: "Step 3/5: Block external resolver IP 198.51.100.77 at the firewall.",
      conceptualHint: "Run block 198.51.100.77.",
      commandHint: "block 198.51.100.77",
      quickCommands: ["block 198.51.100.77"],
      checkCompleted: (state) => state.blockedIps.includes("198.51.100.77"),
      onCompleteMessage: "[STEP 3 SOLVED] Egress to rogue DNS resolver 198.51.100.77 blocked.",
      threatDelta: -10,
    },
    {
      id: "dns-step-4",
      title: "Connect to Database Host",
      objective: "Step 4/5: Connect to db-prod-01 (10.24.0.40).",
      conceptualHint: "Use connect 10.24.0.40.",
      commandHint: "connect 10.24.0.40",
      quickCommands: ["connect 10.24.0.40"],
      checkCompleted: (state) => state.currentHostIp === "10.24.0.40",
      onCompleteMessage: "[STEP 4 SOLVED] Connected to db-prod-01 (10.24.0.40).",
      threatDelta: -10,
    },
    {
      id: "dns-step-5",
      title: "Close Rogue Tunnel Port",
      objective: "Step 5/5: Close port 5353 on 10.24.0.40 to terminate the DNS tunnel.",
      conceptualHint: "Run close-port 5353 while connected to 10.24.0.40.",
      commandHint: "close-port 5353",
      quickCommands: ["close-port 5353"],
      checkCompleted: (state) => (state.closedPorts["10.24.0.40"] ?? []).includes(5353),
      onCompleteMessage: "[KILLSWITCH ENGAGED] Port 5353 closed. DNS exfiltration halted!",
      threatDelta: -100,
    },
  ],
  debriefSummary:
    "You identified covert DNS TXT tunneling in /var/log/dns.log, decoded the tunnel metadata, blocked 198.51.100.77, and closed rogue port 5353 on db-prod-01.",
  mitigationLessons: [
    "Force all internal DNS traffic through a monitored recursive resolver and block direct outbound UDP/53.",
    "Alert on abnormally long or high-entropy TXT/NULL DNS queries.",
  ],
};
