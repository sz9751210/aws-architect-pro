
export interface AwsSubnet {
  id: string;
  name: string;
  cidr: string;
  az: string;
  availableIps: number;
  ownerId: string; // Used to detect RAM sharing
  routeTableId?: string; // Link to Route Table
  tags?: Record<string, string>;
}

export interface AwsGateway {
    id: string;
    type: 'igw' | 'nat' | 'tgw-attach';
    state: 'available' | 'pending';
}

export interface AwsVpc {
  id: string;
  name: string;
  primaryCidr: string;
  secondaryCidrs: string[];
  isDefault: boolean;
  subnets: AwsSubnet[];
  tags?: Record<string, string>;
  gateways?: AwsGateway[]; // Internet Gateways, NATs
  connectedToTgwId?: string; // ID of the TGW this VPC is attached to
}

export interface AwsRegion {
  name: string;
  vpcs: AwsVpc[];
}

export interface AwsAccount {
  id: string;
  name: string;
  regions: AwsRegion[];
}

export interface AwsTransitGateway {
    id: string;
    name: string;
    region: string;
    accountId: string;
    description: string;
    state: 'available' | 'pending' | 'deleting';
}

export interface AwsVpcPeering {
    id: string;
    requesterVpcId: string;
    accepterVpcId: string;
    status: 'active' | 'pending-acceptance' | 'rejected';
}

export interface SecurityGroupRule {
    protocol: 'tcp' | 'udp' | 'icmp' | 'all';
    fromPort: number;
    toPort: number;
    cidrIp?: string; // Source/Dest IP
    securityGroupId?: string; // Source/Dest SG
    description?: string;
}

export interface SecurityGroup {
    groupId: string;
    groupName: string;
    vpcId: string;
    description: string;
    inboundRules: SecurityGroupRule[];
    outboundRules: SecurityGroupRule[];
    tags?: Record<string, string>;
}

export interface NetworkAclEntry {
    ruleNumber: number;
    protocol: string; // "6" (TCP), "17" (UDP), "-1" (All)
    action: 'allow' | 'deny';
    cidrBlock: string;
    portRange?: string; // e.g. "80", "22-1024", "ALL"
    egress: boolean; // true = outbound, false = inbound
}

export interface AwsNetworkAcl {
    id: string;
    vpcId: string;
    isDefault: boolean;
    entries: NetworkAclEntry[];
    associations: {
        subnetId: string;
    }[];
    tags?: Record<string, string>;
}

export interface AwsRoute {
    destinationCidr: string;
    target: string; // e.g., 'local', 'igw-xxx', 'nat-xxx', 'tgw-xxx'
    state: 'active' | 'blackhole';
    origin?: string; // 'CreateRoute' | 'EnableVgwRoutePropagation'
}

export interface AwsRouteTable {
    id: string;
    vpcId: string;
    isMain: boolean;
    routes: AwsRoute[];
    associations: {
        subnetId: string;
    }[];
    tags?: Record<string, string>;
}

export interface ConflictResult {
  hasConflict: boolean;
  conflicts: {
    type: 'VPC' | 'Subnet';
    id: string;
    name: string;
    cidr: string;
    location: string; // Account/Region info
  }[];
}

export interface Ec2Instance {
    instanceId: string;
    name: string;
    accountId: string;
    accountName: string;
    region: string;
    az: string;
    type: string;       // e.g. t3.medium
    platform: string;   // e.g. Linux/UNIX, Windows
    architecture: string; // e.g. x86_64, arm64
    privateIp: string;
    publicIp?: string;
    vpcId: string;
    subnetId: string;
    state: 'running' | 'stopped' | 'stopping' | 'pending' | 'shutting-down' | 'terminated';
    launchTime: string; // ISO String
    tags?: Record<string, string>;
    securityGroups?: string[];
    iamProfile?: string;
}

export interface EksNodeGroup {
    name: string;
    status: 'ACTIVE' | 'CREATING' | 'DEGRADING';
    instanceTypes: string[];
    desiredSize: number;
    minSize: number;
    maxSize: number;
    subnets: string[];
}

export interface EksCluster {
    name: string;
    arn: string;
    version: string;
    status: 'ACTIVE' | 'CREATING' | 'FAILED' | 'UPDATING';
    endpoint: string;
    vpcId: string;
    subnets: string[];
    nodeGroups: EksNodeGroup[];
    tags?: Record<string, string>;
}

export interface CloudWatchAlarm {
    name: string;
    state: 'OK' | 'ALARM' | 'INSUFFICIENT_DATA';
    metricName: string;
    namespace: string;
    statistic: string;
    threshold: number;
    period: number;
    evaluationPeriods: number;
    comparisonOperator: string;
    updated: string;
}

export interface CloudFrontOrigin {
    id: string;
    domainName: string;
    protocolPolicy: 'http-only' | 'https-only' | 'match-viewer';
}

export interface CloudFrontDistribution {
    id: string;
    domainName: string;
    status: 'Deployed' | 'InProgress';
    enabled: boolean;
    priceClass: 'PriceClass_100' | 'PriceClass_200' | 'PriceClass_All';
    origins: CloudFrontOrigin[];
    lastModified: string;
    tags?: Record<string, string>;
}

// --- NEW IAM TYPES ---
export interface IamStatement {
    Sid?: string;
    Effect: 'Allow' | 'Deny';
    Action: string | string[];
    Resource: string | string[];
    Condition?: Record<string, any>;
}

export interface IamPolicy {
    Version: string;
    Statement: IamStatement[];
}

export interface AwsIamRole {
    roleName: string;
    roleId: string;
    arn: string;
    createDate: string;
    description?: string;
    assumeRolePolicyDocument: IamPolicy; // Trust Relationship
    attachedPolicies: { name: string; arn: string }[]; // Managed Policies
    inlinePolicies?: { name: string; document: IamPolicy }[]; // Inline Policies
}

// --- NEW S3 TYPES ---
export interface AwsS3Bucket {
    name: string;
    region: string;
    creationDate: string;
    versioning: 'Enabled' | 'Suspended';
    encryption: 'AES256' | 'aws:kms' | 'None';
    publicAccessBlock: boolean; // True if Block Public Access is ON
    storageClassDistribution: {
        Standard: number; // Size in GB
        IntelligentTiering: number;
        Glacier: number;
    };
    tags?: Record<string, string>;
}

export type ViewMode = 'dashboard' | 'atlas' | 'topology' | 'matrix' | 'security' | 'compliance' | 'firewall' | 'routing' | 'reachability' | 'eks' | 'cloudwatch' | 'cloudfront' | 'cost' | 'planner' | 'script' | 'inventory' | 'cidr' | 'iam' | 's3' | 'settings';
