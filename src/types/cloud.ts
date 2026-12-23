export type NavPageId =
  | 'dashboard'
  | 'infrastructure'
  | 'monitoring'
  | 'threats'
  | 'scanner'
  | 'vulnerabilities'
  | 'alerts'
  | 'assistant'
  | 'cost'
  | 'analytics'
  | 'integrations'
  | 'settings';

export type CloudEnv = 'production' | 'staging' | 'all';
export type DateRangeKey = '24h' | '7d' | '30d' | '90d';
export type Severity = 'critical' | 'high' | 'medium' | 'low';
export type ResourceStatus = 'healthy' | 'warning' | 'degraded' | 'idle';
export type ThreatStatus = 'open' | 'investigating' | 'contained' | 'resolved';
export type AlertStatus = 'active' | 'acknowledged' | 'resolved';
export type VulnStatus = 'open' | 'in_progress' | 'remediated' | 'accepted';

export interface CloudResource {
  id: string;
  name: string;
  provider: 'AWS' | 'GCP' | 'Azure';
  env: 'production' | 'staging';
  region: string;
  type: 'EC2' | 'EKS' | 'RDS' | 'S3' | 'Lambda' | 'VPC' | 'ALB' | 'IAM' | 'CloudFront' | 'KMS';
  status: ResourceStatus;
  cpu: number;
  memory: number;
  storage: number;
  networkMbps: number;
  monthlyCost: number;
  owner: string;
  tags: string[];
  lastChecked: string;
  securityFindings: number;
  ipOrEndpoint: string;
  topologyLayer: 'edge' | 'compute' | 'service' | 'data' | 'security';
  connectedTo: string[];
}

export interface ThreatEvent {
  id: string;
  title: string;
  category:
    | 'Identity Anomaly'
    | 'Data Exfiltration'
    | 'Crypto Mining'
    | 'Lateral Movement'
    | 'API Abuse'
    | 'Network Intrusion'
    | 'Privilege Escalation';
  env: 'production' | 'staging';
  affectedResourceId: string;
  affectedResourceName: string;
  severity: Severity;
  riskScore: number;
  detectedAt: string;
  relativeTime: string;
  status: ThreatStatus;
  summary: string;
  aiExplanation: string;
  riskAssessment: string;
  recommendedAction: string;
  relatedEventIds: string[];
  investigationHistory: { timestamp: string; actor: string; note: string }[];
  sourceIp: string;
  region: string;
}

export interface ScannerFinding {
  id: string;
  title: string;
  category:
    | 'Public Storage Exposure'
    | 'Weak Access Permissions'
    | 'Missing Encryption'
    | 'Unrestricted Network Access'
    | 'Insecure Cloud Configuration';
  env: 'production' | 'staging';
  resourceId: string;
  resourceName: string;
  severity: Severity;
  cvss: number;
  status: VulnStatus;
  riskExplanation: string;
  businessImpact: string;
  remediationSteps: string[];
  remediationSnippet: string;
  scanTimestamp: string;
  standardRef: string;
}

export interface ScanRun {
  id: string;
  startedAt: string;
  env: CloudEnv;
  resourcesScanned: number;
  criticalCount: number;
  highCount: number;
  mediumCount: number;
  passedChecks: number;
  durationSec: number;
  status: 'completed' | 'failed';
}

export interface SecurityAlert {
  id: string;
  title: string;
  env: 'production' | 'staging';
  source: 'Threat Engine' | 'Security Scanner' | 'Cost Anomaly' | 'IAM Monitor';
  resourceName: string;
  severity: Severity;
  createdAt: string;
  relativeTime: string;
  status: AlertStatus;
  description: string;
  recommendedStep: string;
}

export interface CostRecommendation {
  id: string;
  resourceId: string;
  resourceName: string;
  env: 'production' | 'staging';
  service: string;
  currentMonthlyCost: number;
  estimatedSavings: number;
  suggestion: string;
  rationale: string;
  confidence: 'High' | 'Medium';
  status: 'pending' | 'applied' | 'dismissed';
}

export interface ReportRecord {
  id: string;
  name: string;
  type: 'Executive Security' | 'Vulnerability Audit' | 'FinOps Forecast' | 'Threat Summary';
  format: 'PDF' | 'CSV';
  dateRange: DateRangeKey;
  env: CloudEnv;
  generatedAt: string;
  sizeLabel: string;
}

export interface IntegrationItem {
  id: string;
  name: string;
  category: 'Cloud Provider' | 'Monitoring' | 'Alerting' | 'Ticketing';
  description: string;
  connected: boolean;
  mode: 'Demo Simulation' | 'Read-Only Blueprint';
  region?: string;
  lastSync?: string;
  resourcesSynced?: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  model?: string;
  error?: boolean;
}

export interface ChatConversation {
  id: string;
  title: string;
  updatedAt: string;
  messages: ChatMessage[];
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant: 'success' | 'info' | 'warning' | 'error';
}
