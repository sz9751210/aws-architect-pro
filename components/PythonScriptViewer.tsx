import React, { useState } from 'react';
import { Copy, Terminal, FileJson, Check, Network, Server } from 'lucide-react';

const NETWORK_SCRIPT = `import boto3
import json
import concurrent.futures
import time
from botocore.exceptions import ClientError
from botocore.config import Config

# --- Configuration ---
ROLE_NAME = "OrganizationAccountAccessRole"  # Role to assume in member accounts
TARGET_REGIONS = []  # List of regions (e.g., ["us-east-1"]). Empty list = scan all enabled regions.
MAX_WORKERS = 10     # Concurrency limit for account processing

# Configure Boto3 with Adaptive Retry Mode.
# This handles AWS API rate limits (ThrottlingException) with exponential backoff automatically.
BOTO_CONFIG = Config(
    retries={
        'mode': 'adaptive',
        'max_attempts': 10
    }
)

def get_accounts():
    """Fetch all active accounts from AWS Organizations."""
    try:
        org_client = boto3.client('organizations', config=BOTO_CONFIG)
        accounts = []
        paginator = org_client.get_paginator('list_accounts')
        
        for page in paginator.paginate():
            for acc in page['Accounts']:
                if acc['Status'] == 'ACTIVE':
                    accounts.append({"id": acc['Id'], "name": acc['Name']})
        return accounts
        
    except ClientError as e:
        print(f"Warning: Could not list organization accounts: {e}")
        # Fallback for testing in a single account without Org permissions
        sts = boto3.client('sts', config=BOTO_CONFIG)
        identity = sts.get_caller_identity()
        return [{"id": identity['Account'], "name": "Current-Account"}]

def scan_region(session, region, account_id):
    """Scan a specific region for VPCs and Subnets."""
    ec2 = session.client('ec2', region_name=region, config=BOTO_CONFIG)
    region_data = {"name": region, "vpcs": []}
    
    try:
        # 1. Fetch VPCs
        vpcs_response = ec2.describe_vpcs()
        vpcs = vpcs_response['Vpcs']
        
        if not vpcs:
            return None

        # 2. Fetch all Subnets in the region (more efficient than per-VPC)
        subnets_response = ec2.describe_subnets()
        all_subnets = subnets_response['Subnets']
        
        # Helper to find tag value
        def get_tag(resource, key):
            for t in resource.get('Tags', []):
                if t['Key'] == key:
                    return t['Value']
            return ""

        for vpc in vpcs:
            vpc_id = vpc['VpcId']
            
            # Filter subnets belonging to this VPC
            vpc_subnets = [s for s in all_subnets if s['VpcId'] == vpc_id]
            
            vpc_obj = {
                "id": vpc_id,
                "name": get_tag(vpc, 'Name'),
                "primaryCidr": vpc['CidrBlock'],
                "secondaryCidrs": [
                    cb['CidrBlock'] 
                    for cb in vpc.get('CidrBlockAssociationSet', []) 
                    if cb['CidrBlock'] != vpc['CidrBlock']
                ],
                "isDefault": vpc['IsDefault'],
                "subnets": []
            }
            
            for sub in vpc_subnets:
                vpc_obj['subnets'].append({
                    "id": sub['SubnetId'],
                    "name": get_tag(sub, 'Name'),
                    "cidr": sub['CidrBlock'],
                    "az": sub['AvailabilityZone'],
                    "availableIps": sub['AvailableIpAddressCount'],
                    "ownerId": sub['OwnerId'] # Important for detecting RAM shared subnets
                })
            
            region_data['vpcs'].append(vpc_obj)
            
    except ClientError as e:
        # Common error: Region is disabled or opt-in required
        if 'AuthFailure' in str(e) or 'OptInRequired' in str(e):
            return None
        print(f"Error scanning region {region} in account {account_id}: {e}")
        return None
        
    return region_data if region_data['vpcs'] else None

def process_account(account):
    """Assume Role and scan regions for a single account."""
    account_id = account['id']
    account_name = account['name']
    
    print(f"Scanning Account: {account_name} ({account_id})...")
    
    sts = boto3.client('sts', config=BOTO_CONFIG)
    session = None

    try:
        # Check if we are already in the target account (for single-account run)
        current_identity = sts.get_caller_identity()
        if current_identity['Account'] == account_id:
            session = boto3.session.Session()
        else:
            # Assume Role
            assumed = sts.assume_role(
                RoleArn=f"arn:aws:iam::{account_id}:role/{ROLE_NAME}",
                RoleSessionName="NetworkAtlasScanner"
            )
            creds = assumed['Credentials']
            session = boto3.session.Session(
                aws_access_key_id=creds['AccessKeyId'],
                aws_secret_access_key=creds['SecretAccessKey'],
                aws_session_token=creds['SessionToken']
            )
        
        # Get regions
        ec2_global = session.client('ec2', region_name='us-east-1', config=BOTO_CONFIG)
        if TARGET_REGIONS:
            regions = TARGET_REGIONS
        else:
            # Only scan regions that are enabled for this account
            regions_resp = ec2_global.describe_regions(Filters=[{'Name': 'opt-in-status', 'Values': ['opt-in-not-required', 'opted-in']}])
            regions = [r['RegionName'] for r in regions_resp['Regions']]
            
        account_data = {
            "id": account_id,
            "name": account_name,
            "regions": []
        }
        
        # Scan regions in parallel within the account
        with concurrent.futures.ThreadPoolExecutor(max_workers=5) as executor:
            future_to_region = {executor.submit(scan_region, session, r, account_id): r for r in regions}
            for future in concurrent.futures.as_completed(future_to_region):
                res = future.result()
                if res:
                    account_data['regions'].append(res)
                    
        return account_data

    except Exception as e:
        print(f"Failed to process account {account_name} ({account_id}): {e}")
        return None

def main():
    start_time = time.time()
    accounts = get_accounts()
    results = []
    
    print(f"Found {len(accounts)} accounts. Starting scan with {MAX_WORKERS} workers...")
    
    # Process accounts in parallel
    with concurrent.futures.ThreadPoolExecutor(max_workers=MAX_WORKERS) as executor:
        future_to_acc = {executor.submit(process_account, acc): acc for acc in accounts}
        for future in concurrent.futures.as_completed(future_to_acc):
            data = future.result()
            if data:
                results.append(data)
                
    # Output JSON
    output_filename = 'network_atlas_data.json'
    with open(output_filename, 'w') as f:
        json.dump(results, f, indent=2)
        
    print(f"\nScan complete in {time.time() - start_time:.2f}s.")
    print(f"Data saved to {output_filename}")

if __name__ == "__main__":
    main()
`;

const EC2_INVENTORY_SCRIPT = `import boto3
import json
import concurrent.futures
import time
from botocore.exceptions import ClientError
from botocore.config import Config

# --- Configuration ---
MAX_WORKERS = 20     # Higher concurrency for multi-region EC2 scanning

BOTO_CONFIG = Config(
    retries={'mode': 'adaptive', 'max_attempts': 10},
    max_pool_connections=50  # Increase connection pool for threads
)

def get_all_enabled_regions():
    """Fetch all regions that are enabled for the current account."""
    ec2 = boto3.client('ec2', region_name='us-east-1', config=BOTO_CONFIG)
    try:
        response = ec2.describe_regions(Filters=[{'Name': 'opt-in-status', 'Values': ['opt-in-not-required', 'opted-in']}])
        return [r['RegionName'] for r in response['Regions']]
    except ClientError as e:
        print(f"Error fetching regions: {e}")
        return []

def scan_region_instances(region):
    """Scan a specific region for EC2 instances using pagination."""
    # print(f"Scanning {region}...")
    ec2 = boto3.client('ec2', region_name=region, config=BOTO_CONFIG)
    instances = []
    
    try:
        # Filter for active instances only (ignore terminated ones)
        paginator = ec2.get_paginator('describe_instances')
        page_iterator = paginator.paginate(
            Filters=[{
                'Name': 'instance-state-name', 
                'Values': ['pending', 'running', 'shutting-down', 'stopping', 'stopped']
            }]
        )

        for page in page_iterator:
            for reservation in page['Reservations']:
                for i in reservation['Instances']:
                    # Extract Name Tag
                    name = next((t['Value'] for t in i.get('Tags', []) if t['Key'] == 'Name'), "")
                    
                    instances.append({
                        "instanceId": i['InstanceId'],
                        "name": name,
                        "region": region,
                        "az": i['Placement']['AvailabilityZone'],
                        "type": i['InstanceType'],
                        "platform": i.get('PlatformDetails', 'Linux/UNIX'), # simplified
                        "architecture": i['Architecture'],
                        "privateIp": i.get('PrivateIpAddress', ''),
                        "publicIp": i.get('PublicIpAddress'),
                        "vpcId": i.get('VpcId', ''),
                        "subnetId": i.get('SubnetId', ''),
                        "state": i['State']['Name'],
                        "launchTime": i['LaunchTime'].isoformat()
                    })
                    
    except ClientError as e:
        # Handle SCP Denials or Auth errors gracefully
        if 'AuthFailure' not in str(e):
             print(f"Error scanning {region}: {e}")
        return []
        
    return instances

def main():
    start_time = time.time()
    regions = get_all_enabled_regions()
    all_instances = []
    
    print(f"Targeting {len(regions)} regions with {MAX_WORKERS} threads...")
    
    # Use ThreadPoolExecutor for concurrent region scanning
    with concurrent.futures.ThreadPoolExecutor(max_workers=MAX_WORKERS) as executor:
        future_to_region = {executor.submit(scan_region_instances, r): r for r in regions}
        
        for future in concurrent.futures.as_completed(future_to_region):
            region = future_to_region[future]
            try:
                data = future.result()
                if data:
                    all_instances.extend(data)
                    print(f"  - {region}: Found {len(data)} instances")
            except Exception as exc:
                print(f"  - {region} generated an exception: {exc}")

    # Output JSON
    output_filename = 'global_ec2_inventory.json'
    with open(output_filename, 'w') as f:
        json.dump(all_instances, f, indent=2)
        
    print(f"\nScan complete in {time.time() - start_time:.2f}s.")
    print(f"Total Instances Found: {len(all_instances)}")
    print(f"Data saved to {output_filename}")

if __name__ == "__main__":
    main()
`;

const SCHEMA_DEFINITION = `{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "title": "AWS Network Atlas Data",
  "type": "array",
  "items": {
    "type": "object",
    "description": "An AWS Account",
    "required": ["id", "name", "regions"],
    "properties": {
      "id": { "type": "string", "pattern": "^\\\\d{12}$", "description": "12-digit AWS Account ID" },
      "name": { "type": "string", "description": "Account Alias or Name" },
      "regions": {
        "type": "array",
        "items": {
          "type": "object",
          "description": "An AWS Region (e.g., us-east-1)",
          "required": ["name", "vpcs"],
          "properties": {
            "name": { "type": "string" },
            "vpcs": {
              "type": "array",
              "items": {
                "type": "object",
                "description": "Virtual Private Cloud",
                "required": ["id", "primaryCidr", "subnets"],
                "properties": {
                  "id": { "type": "string", "pattern": "^vpc-" },
                  "name": { "type": "string" },
                  "primaryCidr": { "type": "string", "description": "IPv4 CIDR block" },
                  "secondaryCidrs": { "type": "array", "items": { "type": "string" } },
                  "isDefault": { "type": "boolean" },
                  "subnets": {
                    "type": "array",
                    "items": {
                      "type": "object",
                      "required": ["id", "cidr", "az", "ownerId"],
                      "properties": {
                        "id": { "type": "string", "pattern": "^subnet-" },
                        "name": { "type": "string" },
                        "cidr": { "type": "string" },
                        "az": { "type": "string" },
                        "availableIps": { "type": "integer" },
                        "ownerId": { "type": "string", "description": "Owner Account ID to detect RAM sharing" }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  }
}`;

export const PythonScriptViewer = () => {
    const [scriptType, setScriptType] = useState<'network' | 'ec2' | 'schema'>('network');
    const [copied, setCopied] = useState(false);

    const handleCopy = (text: string) => {
        navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    }

    let content = NETWORK_SCRIPT;
    let filename = 'fetch_network_data.py';
    if (scriptType === 'ec2') {
        content = EC2_INVENTORY_SCRIPT;
        filename = 'global_ec2_inventory.py';
    } else if (scriptType === 'schema') {
        content = SCHEMA_DEFINITION;
        filename = 'schema.json';
    }

    return (
        <div className="space-y-4">
            <div className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden">
                <div className="bg-slate-50 px-6 py-4 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <h3 className="text-lg font-bold text-slate-800">Integration Guide</h3>
                        <p className="text-sm text-slate-500 mt-1">
                            Use the Python scripts to fetch data for the different views of the application.
                        </p>
                    </div>
                    
                    <div className="flex bg-slate-200 p-1 rounded-lg self-start">
                        <button
                            onClick={() => setScriptType('network')}
                            className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-all ${
                                scriptType === 'network' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                            }`}
                        >
                            <Network className="w-3 h-3" />
                            Network Topology
                        </button>
                        <button
                            onClick={() => setScriptType('ec2')}
                             className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-all ${
                                scriptType === 'ec2' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                            }`}
                        >
                            <Server className="w-3 h-3" />
                            EC2 Inventory
                        </button>
                        <button
                            onClick={() => setScriptType('schema')}
                             className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-all ${
                                scriptType === 'schema' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                            }`}
                        >
                            <FileJson className="w-3 h-3" />
                            JSON Schema
                        </button>
                    </div>
                </div>

                <div className="p-0 relative">
                    <div className="absolute top-4 right-4 z-10">
                        <button 
                            onClick={() => handleCopy(content)}
                            className="flex items-center gap-2 bg-slate-800 text-white px-3 py-1.5 rounded text-xs hover:bg-slate-700 transition shadow-lg opacity-90 hover:opacity-100"
                        >
                            {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />} 
                            {copied ? 'Copied' : 'Copy Code'}
                        </button>
                    </div>
                    
                    <div className="relative bg-slate-900">
                        <div className="absolute top-0 left-0 p-2 text-slate-500 text-xs flex items-center gap-2 border-b border-slate-800 w-full bg-slate-950/50">
                            {scriptType === 'schema' ? <FileJson className="w-3 h-3" /> : <Terminal className="w-3 h-3" />}
                            {filename}
                        </div>
                        <pre className="text-slate-50 p-6 pt-12 overflow-x-auto text-sm font-mono leading-relaxed h-[600px] scrollbar-thin scrollbar-thumb-slate-700 scrollbar-track-slate-900">
                            <code>{content}</code>
                        </pre>
                    </div>
                </div>
            </div>
        </div>
    );
};
