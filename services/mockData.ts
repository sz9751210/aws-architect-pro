
import { AwsAccount, Ec2Instance, AwsTransitGateway, AwsVpcPeering, SecurityGroup, AwsNetworkAcl, EksCluster, CloudWatchAlarm, CloudFrontDistribution, AwsRouteTable, AwsIamRole, AwsS3Bucket } from '../types';

export const MOCK_DATA: AwsAccount[] = [
  {
    id: "123456789012",
    name: "Management-Account",
    regions: [
      {
        name: "us-east-1",
        vpcs: [
          {
            id: "vpc-0a1b2c3d",
            name: "Shared-Services-VPC",
            primaryCidr: "10.0.0.0/16",
            secondaryCidrs: [],
            isDefault: false,
            connectedToTgwId: "tgw-0123456789abcdef0", // Connected to TGW
            gateways: [{ id: "igw-123", type: "igw", state: "available" }],
            tags: { "Environment": "Shared", "CostCenter": "CC-001" },
            subnets: [
              { id: "subnet-1", name: "Public-A", cidr: "10.0.1.0/24", az: "us-east-1a", availableIps: 251, ownerId: "123456789012", routeTableId: "rtb-public-shared", tags: { "Tier": "Public" } },
              { id: "subnet-2", name: "Private-A", cidr: "10.0.2.0/24", az: "us-east-1a", availableIps: 251, ownerId: "123456789012", routeTableId: "rtb-private-shared", tags: { "Tier": "Private" } }
            ]
          }
        ]
      }
    ]
  },
  {
    id: "234567890123",
    name: "Production-App-1",
    regions: [
      {
        name: "us-east-1",
        vpcs: [
          {
            id: "vpc-prod-1",
            name: "Prod-VPC",
            primaryCidr: "10.10.0.0/16",
            secondaryCidrs: ["100.64.0.0/16"],
            isDefault: false,
            connectedToTgwId: "tgw-0123456789abcdef0", // Connected to TGW
            gateways: [
                { id: "igw-prod", type: "igw", state: "available" },
                { id: "nat-prod-1a", type: "nat", state: "available" }
            ],
            tags: { "Environment": "Production", "Application": "E-Commerce", "Compliance": "PCI" },
            subnets: [
              { id: "subnet-prod-1", name: "App-Layer-1A", cidr: "10.10.1.0/24", az: "us-east-1a", availableIps: 50, ownerId: "234567890123", routeTableId: "rtb-prod-public", tags: { "Tier": "App", "K8s": "Enabled" } },
              { id: "subnet-prod-2", name: "DB-Layer-1A", cidr: "10.10.2.0/24", az: "us-east-1a", availableIps: 200, ownerId: "234567890123", routeTableId: "rtb-prod-private", tags: { "Tier": "Data" } },
              { id: "subnet-shared-ram", name: "TGW-Attachment", cidr: "10.0.50.0/24", az: "us-east-1a", availableIps: 10, ownerId: "123456789012", routeTableId: "rtb-prod-private", tags: { "Type": "Transit" } }
            ]
          }
        ]
      },
      {
        name: "eu-central-1",
        vpcs: [
           {
            id: "vpc-prod-eu",
            name: "Prod-EU-VPC",
            primaryCidr: "10.11.0.0/16",
            secondaryCidrs: [],
            isDefault: false,
            // Not connected to TGW, simulated island
            gateways: [{ id: "igw-eu", type: "igw", state: "available" }],
            tags: { "Environment": "Production", "Region": "EU" },
            subnets: [
              { id: "subnet-eu-1", name: "App-EU-1", cidr: "10.11.0.0/24", az: "eu-central-1a", availableIps: 250, ownerId: "234567890123", routeTableId: "rtb-eu-main" }
            ]
          }
        ]
      }
    ]
  },
  {
    id: "999999999999",
    name: "Sandbox-Dev",
    regions: [
      {
        name: "us-west-2",
        vpcs: [
          {
            id: "vpc-default-west",
            name: "Default VPC",
            primaryCidr: "172.31.0.0/16",
            secondaryCidrs: [],
            isDefault: true,
            // Connected via Peering in our logic, not TGW
            gateways: [{ id: "igw-def", type: "igw", state: "available" }],
            tags: { "Environment": "Sandbox" },
            subnets: [
               { id: "subnet-def-1", name: "", cidr: "172.31.0.0/20", az: "us-west-2a", availableIps: 4000, ownerId: "999999999999", routeTableId: "rtb-default-west" }
            ]
          }
        ]
      }
    ]
  }
];

export const MOCK_TGW: AwsTransitGateway[] = [
    {
        id: "tgw-0123456789abcdef0",
        name: "Global-Transit-Hub",
        region: "us-east-1",
        accountId: "123456789012",
        description: "Main interconnect for Prod and Shared Services",
        state: "available"
    }
];

export const MOCK_PEERING: AwsVpcPeering[] = [
    {
        id: "pcx-12345678",
        requesterVpcId: "vpc-prod-1",
        accepterVpcId: "vpc-default-west", // Peering between Prod and Sandbox (Cross region simulation)
        status: "active"
    }
];

export const MOCK_ROUTE_TABLES: AwsRouteTable[] = [
    {
        id: "rtb-prod-public",
        vpcId: "vpc-prod-1",
        isMain: false,
        tags: { "Name": "Prod-Public-RT" },
        associations: [{ subnetId: "subnet-prod-1" }],
        routes: [
            { destinationCidr: "10.10.0.0/16", target: "local", state: "active" },
            { destinationCidr: "0.0.0.0/0", target: "igw-prod", state: "active" },
            { destinationCidr: "172.31.0.0/16", target: "pcx-12345678", state: "active" } // To Peering
        ]
    },
    {
        id: "rtb-prod-private",
        vpcId: "vpc-prod-1",
        isMain: true,
        tags: { "Name": "Prod-Private-RT" },
        associations: [{ subnetId: "subnet-prod-2" }, { subnetId: "subnet-shared-ram" }],
        routes: [
            { destinationCidr: "10.10.0.0/16", target: "local", state: "active" },
            { destinationCidr: "0.0.0.0/0", target: "nat-prod-1a", state: "active" },
            { destinationCidr: "10.0.0.0/8", target: "tgw-0123456789abcdef0", state: "active" } // To Corp/Shared
        ]
    },
    {
        id: "rtb-public-shared",
        vpcId: "vpc-0a1b2c3d",
        isMain: true,
        tags: { "Name": "Shared-Public-RT" },
        associations: [{ subnetId: "subnet-1" }],
        routes: [
            { destinationCidr: "10.0.0.0/16", target: "local", state: "active" },
            { destinationCidr: "0.0.0.0/0", target: "igw-123", state: "active" }
        ]
    },
    {
         id: "rtb-private-shared",
        vpcId: "vpc-0a1b2c3d",
        isMain: false,
        tags: { "Name": "Shared-Private-RT" },
        associations: [{ subnetId: "subnet-2" }],
        routes: [
            { destinationCidr: "10.0.0.0/16", target: "local", state: "active" },
            { destinationCidr: "10.10.0.0/16", target: "tgw-0123456789abcdef0", state: "active" }
        ]
    },
    {
        id: "rtb-default-west",
        vpcId: "vpc-default-west",
        isMain: true,
        tags: { "Name": "Default-RT" },
        associations: [{ subnetId: "subnet-def-1" }],
        routes: [
            { destinationCidr: "172.31.0.0/16", target: "local", state: "active" },
            { destinationCidr: "0.0.0.0/0", target: "igw-def", state: "active" },
            { destinationCidr: "10.10.0.0/16", target: "pcx-12345678", state: "blackhole" } // Simulate broken route
        ]
    }
];

export const MOCK_SECURITY_GROUPS: SecurityGroup[] = [
    {
        groupId: "sg-web-public",
        groupName: "Web-Public-Access",
        vpcId: "vpc-prod-1",
        description: "Allow HTTP/HTTPS from world",
        inboundRules: [
            { protocol: "tcp", fromPort: 80, toPort: 80, cidrIp: "0.0.0.0/0", description: "HTTP" },
            { protocol: "tcp", fromPort: 443, toPort: 443, cidrIp: "0.0.0.0/0", description: "HTTPS" }
        ],
        outboundRules: [
            { protocol: "all", fromPort: 0, toPort: 0, cidrIp: "0.0.0.0/0", description: "All Traffic" }
        ]
    },
    {
        groupId: "sg-admin-ssh",
        groupName: "Admin-SSH-Jump",
        vpcId: "vpc-prod-1",
        description: "SSH Access for Admins",
        inboundRules: [
            { protocol: "tcp", fromPort: 22, toPort: 22, cidrIp: "0.0.0.0/0", description: "SSH from World (RISK)" } // Intentional Risk
        ],
        outboundRules: [
            { protocol: "all", fromPort: 0, toPort: 0, cidrIp: "0.0.0.0/0" }
        ]
    },
    {
        groupId: "sg-db-private",
        groupName: "Database-Private",
        vpcId: "vpc-prod-1",
        description: "PostgreSQL Access",
        inboundRules: [
            { protocol: "tcp", fromPort: 5432, toPort: 5432, securityGroupId: "sg-web-public", description: "From Web Server" }
        ],
        outboundRules: [
            { protocol: "all", fromPort: 0, toPort: 0, cidrIp: "0.0.0.0/0" } // Typical outbound for updates via NAT
        ]
    },
    {
        groupId: "sg-windows-rdp",
        groupName: "Windows-RDP-Corp",
        vpcId: "vpc-0a1b2c3d",
        description: "RDP from Corporate VPN",
        inboundRules: [
            { protocol: "tcp", fromPort: 3389, toPort: 3389, cidrIp: "10.0.0.0/8", description: "Corp Net" }
        ],
        outboundRules: []
    }
];

export const MOCK_NACLS: AwsNetworkAcl[] = [
    {
        id: "acl-default-prod",
        vpcId: "vpc-prod-1",
        isDefault: true,
        tags: { "Name": "Default-Prod-NACL" },
        associations: [
            { subnetId: "subnet-prod-1" },
            { subnetId: "subnet-prod-2" }
        ],
        entries: [
            { ruleNumber: 100, protocol: "-1", action: "allow", cidrBlock: "0.0.0.0/0", portRange: "ALL", egress: false },
            { ruleNumber: 32767, protocol: "-1", action: "deny", cidrBlock: "0.0.0.0/0", portRange: "ALL", egress: false },
            { ruleNumber: 100, protocol: "-1", action: "allow", cidrBlock: "0.0.0.0/0", portRange: "ALL", egress: true },
            { ruleNumber: 32767, protocol: "-1", action: "deny", cidrBlock: "0.0.0.0/0", portRange: "ALL", egress: true }
        ]
    },
    {
        id: "acl-strict-db",
        vpcId: "vpc-prod-1",
        isDefault: false,
        tags: { "Name": "Strict-DB-Protection", "Compliance": "High" },
        associations: [], // Not currently attached, but exists
        entries: [
            // Inbound
            { ruleNumber: 100, protocol: "6", action: "allow", cidrBlock: "10.10.1.0/24", portRange: "5432", egress: false }, // Allow from App Subnet
            { ruleNumber: 110, protocol: "6", action: "deny", cidrBlock: "0.0.0.0/0", portRange: "22", egress: false }, // Explicit Deny SSH
            { ruleNumber: 32767, protocol: "-1", action: "deny", cidrBlock: "0.0.0.0/0", portRange: "ALL", egress: false },
            // Outbound
            { ruleNumber: 100, protocol: "-1", action: "allow", cidrBlock: "0.0.0.0/0", portRange: "ALL", egress: true },
            { ruleNumber: 32767, protocol: "-1", action: "deny", cidrBlock: "0.0.0.0/0", portRange: "ALL", egress: true }
        ]
    },
    {
        id: "acl-quarantine",
        vpcId: "vpc-0a1b2c3d",
        isDefault: false,
        tags: { "Name": "Quarantine-NACL", "Purpose": "IncidentResponse" },
        associations: [ { subnetId: "subnet-2" } ],
        entries: [
            { ruleNumber: 1, protocol: "-1", action: "deny", cidrBlock: "1.2.3.4/32", portRange: "ALL", egress: false }, // Block malicious IP
            { ruleNumber: 100, protocol: "-1", action: "allow", cidrBlock: "0.0.0.0/0", portRange: "ALL", egress: false },
            { ruleNumber: 32767, protocol: "-1", action: "deny", cidrBlock: "0.0.0.0/0", portRange: "ALL", egress: false },
            { ruleNumber: 100, protocol: "-1", action: "allow", cidrBlock: "0.0.0.0/0", portRange: "ALL", egress: true },
            { ruleNumber: 32767, protocol: "-1", action: "deny", cidrBlock: "0.0.0.0/0", portRange: "ALL", egress: true }
        ]
    }
];

export const MOCK_EC2_INSTANCES: Ec2Instance[] = [
    {
        instanceId: "i-0a1b2c3d4e5f6g7h8",
        name: "Prod-Web-Server-01",
        accountId: "234567890123",
        accountName: "Production-App-1",
        region: "us-east-1",
        az: "us-east-1a",
        type: "t3.medium",
        platform: "Linux/UNIX",
        architecture: "x86_64",
        privateIp: "10.10.1.5",
        publicIp: "54.1.2.3",
        vpcId: "vpc-prod-1",
        subnetId: "subnet-prod-1",
        state: "running",
        launchTime: "2023-10-25T10:00:00Z",
        tags: {
            "Environment": "Production",
            "Project": "E-Commerce",
            "Owner": "Team-Web",
            "CostCenter": "CC-1234"
        },
        securityGroups: ["sg-web-public", "sg-admin-ssh"],
        iamProfile: "WebServerRole"
    },
    {
        instanceId: "i-1234567890abcdef0",
        name: "Prod-DB-Primary",
        accountId: "234567890123",
        accountName: "Production-App-1",
        region: "us-east-1",
        az: "us-east-1b",
        type: "r6g.large",
        platform: "Linux/UNIX",
        architecture: "arm64",
        privateIp: "10.10.2.10",
        vpcId: "vpc-prod-1",
        subnetId: "subnet-prod-2",
        state: "running",
        launchTime: "2023-09-15T08:30:00Z",
        tags: {
            "Environment": "Production",
            "Database": "PostgreSQL",
            "Backup": "Daily"
        },
        securityGroups: ["sg-db-private"],
        iamProfile: "DatabaseRole"
    },
    {
        instanceId: "i-9876543210fedcba9",
        name: "Legacy-Windows-Jumpbox",
        accountId: "123456789012",
        accountName: "Management-Account",
        region: "us-east-1",
        az: "us-east-1a",
        type: "t3.large",
        platform: "Windows",
        architecture: "x86_64",
        privateIp: "10.0.1.50",
        publicIp: "3.2.1.4",
        vpcId: "vpc-0a1b2c3d",
        subnetId: "subnet-1",
        state: "stopped",
        launchTime: "2023-01-10T14:20:00Z",
        tags: {
            "OS": "Windows 2019",
            "PatchGroup": "Manual",
            "Purpose": "Bastion"
        },
        securityGroups: ["sg-windows-rdp"],
        iamProfile: "DomainJoinRole"
    },
    {
        instanceId: "i-eu1234567890abcde",
        name: "EU-Worker-Node",
        accountId: "234567890123",
        accountName: "Production-App-1",
        region: "eu-central-1",
        az: "eu-central-1a",
        type: "c5.xlarge",
        platform: "Linux/UNIX",
        architecture: "x86_64",
        privateIp: "10.11.0.100",
        vpcId: "vpc-prod-eu",
        subnetId: "subnet-eu-1",
        state: "running",
        launchTime: "2023-11-01T09:00:00Z",
        tags: {
            "Region": "EU",
            "Cluster": "K8s-Worker"
        },
        securityGroups: ["sg-k8s-nodes"]
    },
    {
        instanceId: "i-sandbox999999",
        name: "Dev-Experiment-Spot",
        accountId: "999999999999",
        accountName: "Sandbox-Dev",
        region: "us-west-2",
        az: "us-west-2a",
        type: "t4g.nano",
        platform: "Linux/UNIX",
        architecture: "arm64",
        privateIp: "172.31.10.5",
        publicIp: "35.1.1.1",
        vpcId: "vpc-default-west",
        subnetId: "subnet-def-1",
        state: "pending",
        launchTime: "2023-11-15T10:05:00Z",
        tags: {
            "Environment": "Sandbox",
            "AutoStop": "True"
        },
        securityGroups: ["sg-default"]
    }
];

export const MOCK_EKS_CLUSTERS: EksCluster[] = [
    {
        name: "prod-eks-cluster-01",
        arn: "arn:aws:eks:us-east-1:234567890123:cluster/prod-eks-cluster-01",
        version: "1.28",
        status: "ACTIVE",
        endpoint: "https://A0B1C2D3E4F5.gr7.us-east-1.eks.amazonaws.com",
        vpcId: "vpc-prod-1",
        subnets: ["subnet-prod-1", "subnet-prod-2"],
        tags: { "Environment": "Production", "Terraform": "true" },
        nodeGroups: [
            {
                name: "prod-workers-general",
                status: "ACTIVE",
                instanceTypes: ["t3.medium"],
                desiredSize: 3,
                minSize: 1,
                maxSize: 5,
                subnets: ["subnet-prod-1"]
            },
            {
                name: "prod-workers-memory",
                status: "ACTIVE",
                instanceTypes: ["r5.large"],
                desiredSize: 2,
                minSize: 0,
                maxSize: 4,
                subnets: ["subnet-prod-2"]
            }
        ]
    }
];

export const MOCK_CLOUDWATCH_ALARMS: CloudWatchAlarm[] = [
    {
        name: "High-CPU-Prod-WebServer",
        state: "ALARM",
        metricName: "CPUUtilization",
        namespace: "AWS/EC2",
        statistic: "Average",
        threshold: 80,
        period: 300,
        evaluationPeriods: 2,
        comparisonOperator: "GreaterThanThreshold",
        updated: "2024-01-20T14:30:00Z"
    },
    {
        name: "RDS-FreeStorageSpace-Low",
        state: "OK",
        metricName: "FreeStorageSpace",
        namespace: "AWS/RDS",
        statistic: "Minimum",
        threshold: 5000000000,
        period: 60,
        evaluationPeriods: 1,
        comparisonOperator: "LessThanThreshold",
        updated: "2024-01-20T10:00:00Z"
    },
    {
        name: "EKS-Node-NotReady",
        state: "OK",
        metricName: "NodeNotReady",
        namespace: "ContainerInsights",
        statistic: "Sum",
        threshold: 1,
        period: 60,
        evaluationPeriods: 1,
        comparisonOperator: "GreaterThanOrEqualToThreshold",
        updated: "2024-01-20T08:00:00Z"
    },
    {
        name: "ELB-5xx-High-Rate",
        state: "INSUFFICIENT_DATA",
        metricName: "HTTPCode_Target_5XX_Count",
        namespace: "AWS/ApplicationELB",
        statistic: "Sum",
        threshold: 10,
        period: 60,
        evaluationPeriods: 3,
        comparisonOperator: "GreaterThanThreshold",
        updated: "2024-01-19T18:00:00Z"
    }
];

export const MOCK_CLOUDFRONT_DISTRIBUTIONS: CloudFrontDistribution[] = [
    {
        id: "E1A2B3C4D5E6F",
        domainName: "d123456abcdef.cloudfront.net",
        status: "Deployed",
        enabled: true,
        priceClass: "PriceClass_100",
        lastModified: "2023-12-15T10:00:00Z",
        tags: { "Project": "Marketing-Site" },
        origins: [
            {
                id: "S3-marketing-assets",
                domainName: "marketing-assets-bucket.s3.us-east-1.amazonaws.com",
                protocolPolicy: "https-only"
            }
        ]
    },
    {
        id: "E9F8G7H6I5J4K",
        domainName: "d987654fedcba.cloudfront.net",
        status: "InProgress",
        enabled: true,
        priceClass: "PriceClass_All",
        lastModified: "2024-01-20T09:30:00Z",
        tags: { "Project": "App-API-CDN" },
        origins: [
            {
                id: "ALB-Prod-API",
                domainName: "prod-api-alb-123456.us-east-1.elb.amazonaws.com",
                protocolPolicy: "https-only"
            }
        ]
    }
];

// --- NEW IAM ROLES ---
export const MOCK_IAM_ROLES: AwsIamRole[] = [
    {
        roleName: "OrganizationAccountAccessRole",
        roleId: "AROA1234567890EXAMPLE",
        arn: "arn:aws:iam::234567890123:role/OrganizationAccountAccessRole",
        createDate: "2023-01-01T00:00:00Z",
        description: "Admin access for Management Account",
        attachedPolicies: [
            { name: "AdministratorAccess", arn: "arn:aws:iam::aws:policy/AdministratorAccess" }
        ],
        assumeRolePolicyDocument: {
            Version: "2012-10-17",
            Statement: [
                {
                    Effect: "Allow",
                    Action: "sts:AssumeRole",
                    Resource: "*",
                    Condition: { "StringEquals": { "aws:PrincipalOrgID": "o-exampleorgid" } }
                }
            ]
        }
    },
    {
        roleName: "WebServerRole",
        roleId: "AROA9876543210EXAMPLE",
        arn: "arn:aws:iam::234567890123:role/WebServerRole",
        createDate: "2023-05-15T10:00:00Z",
        description: "Allows EC2 to read from S3 and write logs",
        attachedPolicies: [
            { name: "AmazonS3ReadOnlyAccess", arn: "arn:aws:iam::aws:policy/AmazonS3ReadOnlyAccess" },
            { name: "CloudWatchAgentServerPolicy", arn: "arn:aws:iam::aws:policy/CloudWatchAgentServerPolicy" }
        ],
        assumeRolePolicyDocument: {
            Version: "2012-10-17",
            Statement: [{ Effect: "Allow", Action: "sts:AssumeRole", Resource: "arn:aws:iam::234567890123:root" }] // Simplified service principal
        },
        inlinePolicies: [
            {
                name: "LegacyBucketWrite",
                document: {
                    Version: "2012-10-17",
                    Statement: [
                        {
                            Effect: "Allow",
                            Action: ["s3:PutObject", "s3:PutObjectAcl"],
                            Resource: "arn:aws:s3:::legacy-app-logs/*"
                        }
                    ]
                }
            }
        ]
    }
];

// --- NEW S3 BUCKETS ---
export const MOCK_S3_BUCKETS: AwsS3Bucket[] = [
    {
        name: "marketing-assets-bucket",
        region: "us-east-1",
        creationDate: "2022-08-10T14:00:00Z",
        versioning: "Enabled",
        encryption: "AES256",
        publicAccessBlock: true,
        storageClassDistribution: {
            Standard: 500,
            IntelligentTiering: 120,
            Glacier: 0
        },
        tags: { "Project": "Marketing", "Content": "Public" }
    },
    {
        name: "prod-database-backups",
        region: "us-east-1",
        creationDate: "2023-01-20T09:00:00Z",
        versioning: "Enabled",
        encryption: "aws:kms",
        publicAccessBlock: true,
        storageClassDistribution: {
            Standard: 50,
            IntelligentTiering: 0,
            Glacier: 4500
        },
        tags: { "Environment": "Production", "Retention": "7Years" }
    },
    {
        name: "legacy-app-logs-staging",
        region: "us-west-2",
        creationDate: "2021-05-05T11:00:00Z",
        versioning: "Suspended",
        encryption: "None", // RISK
        publicAccessBlock: false, // RISK
        storageClassDistribution: {
            Standard: 200,
            IntelligentTiering: 0,
            Glacier: 0
        },
        tags: { "Legacy": "True", "Deprecate": "Soon" }
    }
];
