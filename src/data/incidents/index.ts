import { incident01Phish } from "./incident01-phish";
import { incident02Bruteforce } from "./incident02-bruteforce";
import { incident03Ransomware } from "./incident03-ransomware";
import { incident04DnsTunnel } from "./incident04-dnstunnel";
import { incident05Container } from "./incident05-container";
import { incident06SupplyChain } from "./incident06-supplychain";
import { incident07Sqli } from "./incident07-sqli";
import { incident08Insider } from "./incident08-insider";
import { incident09Cryptojack } from "./incident09-cryptojack";
import { incident10ZeroDay } from "./incident10-zeroday";
import { IncidentConfig } from "@/src/types/terminal";

export const INCIDENTS: IncidentConfig[] = [
  incident01Phish,
  incident02Bruteforce,
  incident03Ransomware,
  incident04DnsTunnel,
  incident05Container,
  incident06SupplyChain,
  incident07Sqli,
  incident08Insider,
  incident09Cryptojack,
  incident10ZeroDay,
];

export function getIncidentById(id: string): IncidentConfig {
  return INCIDENTS.find((inc) => inc.id === id) ?? incident01Phish;
}
