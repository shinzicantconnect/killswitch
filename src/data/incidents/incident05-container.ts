import { IncidentConfig } from "@/src/types/terminal";

export const incident05Container: IncidentConfig = {
  id: "incident-05-container",
  number: 5,
  title: "Rogue Container Escape",
  subtitle: "Unauthenticated Docker API exploitation on CI runner",
  severity: "CRITICAL",
  defaultHintMode: "pro",
  initialThreat: 52,
  subnet: "10.24.0.0/24",
  gatewayIp: "10.24.0.1",
  initialAlert: [
    "[ALERT] Privileged container breakout detected on CI/CD subnet 10.24.0.0/24",
    "[KUBE-AUDIT] Host filesystem mount requested via unauthenticated Docker daemon.",
    "[SOC-SIEM] Scan the subnet to locate the exposed Docker API.",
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
                  "readme.txt": { type: "file", content: "Scan subnet and check /var/log/syslog for docker events." },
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
                      "2026-12-04T08:15:01Z systemd[1]: CI Runner telemetry online.",
                      "2026-12-04T08:16:40Z dockerd[771]: ALERT privileged container started by remote client 103.27.14.92 on 10.24.0.51:2375",
                    ].join("\n"),
                  },
                },
              },
            },
          },
        },
      },
    },
    "10.24.0.51": {
      ip: "10.24.0.51",
      hostname: "ci-runner-01",
      os: "Ubuntu 24.04 Build Node",
      role: "CI/CD Container Runner",
      user: "operator",
      ports: [
        { port: 22, service: "ssh", state: "open" },
        { port: 2375, service: "docker-api", state: "vulnerable" },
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
                  "runner.txt": { type: "file", content: "Check /var/log/container_audit.log." },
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
                  "container_audit.log": {
                    type: "file",
                    content: "ALERT: --privileged -v /:/host alpine chroot /host executed by 103.27.14.92",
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
      id: "cont-step-1",
      title: "Scan Subnet for Docker API",
      objective: "Step 1/5: Scan 10.24.0.0/24 to find the host exposing unauthenticated Docker port 2375.",
      conceptualHint: "Run scan 10.24.0.0/24.",
      commandHint: "scan 10.24.0.0/24",
      quickCommands: ["scan 10.24.0.0/24"],
      checkCompleted: (state) => state.scannedTargets.includes("10.24.0.0/24"),
      onCompleteMessage: "[STEP 1 SOLVED] Found vulnerable docker-api (2375) on ci-runner-01 (10.24.0.51).",
      threatDelta: -10,
    },
    {
      id: "cont-step-2",
      title: "Trace Attacker in Syslog",
      objective: "Step 2/5: Filter /var/log/syslog for 'docker' to identify the remote attacker IP.",
      conceptualHint: "Use grep docker /var/log/syslog.",
      commandHint: "grep docker /var/log/syslog",
      quickCommands: ["grep docker /var/log/syslog"],
      checkCompleted: (state) =>
        state.greppedQueries.some((q) => q.startsWith("10.24.0.1:/var/log/syslog:docker")) ||
        state.readFiles.includes("10.24.0.1:/var/log/syslog"),
      onCompleteMessage: "[STEP 2 SOLVED] Remote attacker IP 103.27.14.92 identified.",
      threatDelta: -10,
    },
    {
      id: "cont-step-3",
      title: "Block Attacker IP",
      objective: "Step 3/5: Block 103.27.14.92 at the perimeter firewall.",
      conceptualHint: "Run block 103.27.14.92.",
      commandHint: "block 103.27.14.92",
      quickCommands: ["block 103.27.14.92"],
      checkCompleted: (state) => state.blockedIps.includes("103.27.14.92"),
      onCompleteMessage: "[STEP 3 SOLVED] Blocked external attacker 103.27.14.92.",
      threatDelta: -10,
    },
    {
      id: "cont-step-4",
      title: "Audit CI Runner",
      objective: "Step 4/5: Connect to 10.24.0.51 and read /var/log/container_audit.log.",
      conceptualHint: "Connect to 10.24.0.51 and cat /var/log/container_audit.log.",
      commandHint: "connect 10.24.0.51 -> cat /var/log/container_audit.log",
      quickCommands: ["connect 10.24.0.51", "cat /var/log/container_audit.log"],
      checkCompleted: (state) =>
        state.readFiles.includes("10.24.0.51:/var/log/container_audit.log"),
      onCompleteMessage: "[STEP 4 SOLVED] Confirmed privileged host-mount breakout attempt.",
      threatDelta: -10,
    },
    {
      id: "cont-step-5",
      title: "Close Exposed Docker Port",
      objective: "Step 5/5: Close port 2375 on 10.24.0.51 to lock down the Docker daemon.",
      conceptualHint: "Run close-port 2375 on ci-runner-01.",
      commandHint: "close-port 2375",
      quickCommands: ["close-port 2375"],
      checkCompleted: (state) => (state.closedPorts["10.24.0.51"] ?? []).includes(2375),
      onCompleteMessage: "[KILLSWITCH ENGAGED] Port 2375 closed on ci-runner-01!",
      threatDelta: -100,
    },
  ],
  debriefSummary:
    "You discovered exposed Docker port 2375 on ci-runner-01, traced the breakout to 103.27.14.92, blocked the attacker, audited the container logs, and closed port 2375.",
  mitigationLessons: [
    "Never expose Docker TCP socket 2375 without mutual TLS (port 2376) or Unix socket-only binding.",
    "Disallow --privileged containers and host root mounts in CI/CD pipelines.",
  ],
};
