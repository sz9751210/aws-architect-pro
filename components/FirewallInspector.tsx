import React, { useState } from 'react';
import { AwsNetworkAcl, AwsAccount, NetworkAclEntry } from '../types';
import { Shield, Ban, CheckCircle2, ArrowRightLeft, Search, Network, Info, AlertOctagon } from 'lucide-react';

interface FirewallInspectorProps {
    nacls: AwsNetworkAcl[];
    accounts: AwsAccount[];
}

export const FirewallInspector: React.FC<FirewallInspectorProps> = ({ nacls, accounts }) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedAclId, setSelectedAclId] = useState<string | null>(nacls.length > 0 ? nacls[0].id : null);

    // Helpers to lookup Names from IDs
    const getVpcName = (vpcId: string) => {
        for (const acc of accounts) {
            for (const reg of acc.regions) {
                const vpc = reg.vpcs.find(v => v.id === vpcId);
                if (vpc) return vpc.name || vpcId;
            }
        }
        return vpcId;
    };

    const getSubnetName = (subnetId: string) => {
        for (const acc of accounts) {
            for (const reg of acc.regions) {
                for (const vpc of reg.vpcs) {
                    const sub = vpc.subnets.find(s => s.id === subnetId);
                    if (sub) return sub.name || subnetId;
                }
            }
        }
        return subnetId;
    };

    const filteredNacls = nacls.filter(acl => 
        acl.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        acl.vpcId.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (acl.tags?.Name && acl.tags.Name.toLowerCase().includes(searchTerm.toLowerCase()))
    );

    const selectedAcl = nacls.find(a => a.id === selectedAclId);
    
    // Split rules into Inbound and Outbound and sort by Rule Number
    const inboundRules = selectedAcl?.entries.filter(e => !e.egress).sort((a, b) => a.ruleNumber - b.ruleNumber) || [];
    const outboundRules = selectedAcl?.entries.filter(e => e.egress).sort((a, b) => a.ruleNumber - b.ruleNumber) || [];

    return (
        <div className="flex gap-6 h-[800px]">
            {/* Sidebar List */}
            <div className="w-80 flex flex-col bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden">
                <div className="p-4 border-b border-slate-200 bg-slate-50">
                    <h3 className="font-bold text-slate-800 flex items-center gap-2">
                        <Shield className="w-5 h-5 text-blue-600" />
                        Network ACLs
                    </h3>
                    <div className="mt-3 relative">
                         <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                         <input 
                            type="text"
                            placeholder="Search ID, VPC, Name..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                         />
                    </div>
                </div>
                <div className="flex-1 overflow-y-auto">
                    {filteredNacls.map(acl => {
                        const name = acl.tags?.Name || acl.id;
                        const isSelected = acl.id === selectedAclId;
                        return (
                            <div 
                                key={acl.id}
                                onClick={() => setSelectedAclId(acl.id)}
                                className={`p-4 border-b border-slate-100 cursor-pointer transition-colors ${
                                    isSelected ? 'bg-blue-50 border-l-4 border-l-blue-500' : 'hover:bg-slate-50 border-l-4 border-l-transparent'
                                }`}
                            >
                                <div className="font-medium text-slate-800 text-sm">{name}</div>
                                <div className="flex items-center gap-2 mt-1">
                                    <span className="text-xs text-slate-500 font-mono">{acl.id}</span>
                                    {acl.isDefault && <span className="text-[10px] bg-slate-200 text-slate-600 px-1.5 rounded">Default</span>}
                                </div>
                                <div className="text-xs text-slate-400 mt-1 truncate">
                                    VPC: {getVpcName(acl.vpcId)}
                                </div>
                            </div>
                        )
                    })}
                </div>
            </div>

            {/* Main Content */}
            <div className="flex-1 flex flex-col bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden">
                {selectedAcl ? (
                    <>
                        {/* Header */}
                        <div className="px-6 py-4 border-b border-slate-200 flex justify-between items-start bg-slate-50/50">
                            <div>
                                <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                                    {selectedAcl.tags?.Name || selectedAcl.id}
                                    {selectedAcl.isDefault && <span className="text-xs font-normal bg-slate-200 text-slate-600 px-2 py-0.5 rounded-full">Default ACL</span>}
                                </h2>
                                <p className="text-slate-500 text-sm mt-1 flex items-center gap-2">
                                    <Network className="w-4 h-4" />
                                    VPC: <span className="font-mono text-slate-700">{selectedAcl.vpcId}</span> ({getVpcName(selectedAcl.vpcId)})
                                </p>
                            </div>
                            <div className="text-right">
                                <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Associated Subnets</div>
                                <div className="flex flex-col items-end gap-1">
                                    {selectedAcl.associations.length > 0 ? (
                                        selectedAcl.associations.map(assoc => (
                                            <span key={assoc.subnetId} className="text-xs bg-indigo-50 text-indigo-700 px-2 py-1 rounded border border-indigo-100 font-mono">
                                                {getSubnetName(assoc.subnetId)}
                                            </span>
                                        ))
                                    ) : (
                                        <span className="text-xs text-slate-400 italic">No subnets associated</span>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Rules Container */}
                        <div className="flex-1 overflow-y-auto p-6 space-y-8">
                            
                            {/* Inbound Rules */}
                            <div>
                                <h3 className="text-lg font-bold text-slate-700 mb-3 flex items-center gap-2">
                                    <ArrowRightLeft className="w-5 h-5 text-emerald-600 rotate-90" />
                                    Inbound Rules
                                </h3>
                                <RuleTable rules={inboundRules} />
                            </div>

                             {/* Outbound Rules */}
                             <div>
                                <h3 className="text-lg font-bold text-slate-700 mb-3 flex items-center gap-2">
                                    <ArrowRightLeft className="w-5 h-5 text-blue-600 rotate-90" />
                                    Outbound Rules
                                </h3>
                                <RuleTable rules={outboundRules} />
                            </div>
                        </div>
                    </>
                ) : (
                    <div className="flex flex-col items-center justify-center h-full text-slate-400">
                        <Shield className="w-16 h-16 mb-4 opacity-20" />
                        <p>Select a Network ACL to inspect rules.</p>
                    </div>
                )}
            </div>
        </div>
    );
};

const RuleTable = ({ rules }: { rules: NetworkAclEntry[] }) => (
    <div className="border border-slate-200 rounded-lg overflow-hidden shadow-sm">
        <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-100 text-slate-600 font-semibold border-b border-slate-200">
                <tr>
                    <th className="px-4 py-3 w-24">Rule #</th>
                    <th className="px-4 py-3 w-24">Type</th>
                    <th className="px-4 py-3 w-24">Protocol</th>
                    <th className="px-4 py-3 w-32">Port Range</th>
                    <th className="px-4 py-3">Source / Destination</th>
                    <th className="px-4 py-3 w-32">Action</th>
                </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
                {rules.map((rule, idx) => {
                    const isDeny = rule.action === 'deny';
                    const isAll = rule.protocol === '-1';
                    
                    return (
                        <tr key={idx} className={`hover:bg-slate-50 ${isDeny && rule.ruleNumber !== 32767 ? 'bg-red-50/50' : ''}`}>
                            <td className="px-4 py-3 font-mono font-medium text-slate-700">
                                {rule.ruleNumber === 32767 ? '*' : rule.ruleNumber}
                            </td>
                            <td className="px-4 py-3 text-slate-600">
                                {rule.cidrBlock.includes(':') ? 'IPv6' : 'IPv4'}
                            </td>
                            <td className="px-4 py-3 text-slate-600">
                                {isAll ? 'ALL' : rule.protocol === '6' ? 'TCP (6)' : rule.protocol === '17' ? 'UDP (17)' : rule.protocol}
                            </td>
                            <td className="px-4 py-3 font-mono text-slate-700">
                                {rule.portRange || 'ALL'}
                            </td>
                            <td className="px-4 py-3 font-mono text-slate-700">
                                {rule.cidrBlock}
                            </td>
                            <td className="px-4 py-3">
                                <span className={`flex items-center gap-1.5 px-2 py-1 rounded-full text-xs font-bold uppercase w-fit ${
                                    isDeny 
                                    ? 'bg-red-100 text-red-700 border border-red-200' 
                                    : 'bg-emerald-100 text-emerald-700 border border-emerald-200'
                                }`}>
                                    {isDeny ? <Ban className="w-3 h-3" /> : <CheckCircle2 className="w-3 h-3" />}
                                    {rule.action}
                                </span>
                            </td>
                        </tr>
                    );
                })}
            </tbody>
        </table>
        {rules.length === 0 && (
            <div className="p-4 text-center text-slate-400 text-sm italic">No rules defined.</div>
        )}
    </div>
);
