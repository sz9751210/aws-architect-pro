import React, { useMemo, useState } from 'react';
import { AwsAccount } from '../types';
import { ipToBigInt, getTotalIps } from '../utils/cidr';
import { Search, Layers, Server, ShieldCheck, Cloud, CornerDownRight, ArrowDown01, FileSpreadsheet } from 'lucide-react';

interface CidrListProps {
  data: AwsAccount[];
}

type FlatItem = {
    type: 'VPC' | 'Subnet' | 'Secondary CIDR';
    cidr: string;
    name: string;
    id: string;
    accountName: string;
    accountId: string;
    region: string;
    vpcName?: string; // For subnets
    az?: string;      // For subnets
    ownerId?: string; // For shared subnet detection
    sortValue: bigint;
};

export const CidrList: React.FC<CidrListProps> = ({ data }) => {
    const [searchQuery, setSearchQuery] = useState('');

    const flatData = useMemo(() => {
        const items: FlatItem[] = [];

        data.forEach(account => {
            account.regions.forEach(region => {
                region.vpcs.forEach(vpc => {
                    // Add Primary VPC CIDR
                    items.push({
                        type: 'VPC',
                        cidr: vpc.primaryCidr,
                        name: vpc.name,
                        id: vpc.id,
                        accountName: account.name,
                        accountId: account.id,
                        region: region.name,
                        sortValue: ipToBigInt(vpc.primaryCidr.split('/')[0])
                    });

                    // Add Secondary CIDRs
                    vpc.secondaryCidrs.forEach(sec => {
                         items.push({
                            type: 'Secondary CIDR',
                            cidr: sec,
                            name: `${vpc.name} (Sec)`,
                            id: vpc.id,
                            accountName: account.name,
                            accountId: account.id,
                            region: region.name,
                            sortValue: ipToBigInt(sec.split('/')[0])
                        });
                    });

                    // Add Subnets
                    vpc.subnets.forEach(subnet => {
                        items.push({
                            type: 'Subnet',
                            cidr: subnet.cidr,
                            name: subnet.name,
                            id: subnet.id,
                            accountName: account.name,
                            accountId: account.id,
                            region: region.name,
                            vpcName: vpc.name,
                            az: subnet.az,
                            ownerId: subnet.ownerId,
                            sortValue: ipToBigInt(subnet.cidr.split('/')[0])
                        });
                    });
                });
            });
        });

        // Sort by IP numerical value
        return items.sort((a, b) => {
            if (a.sortValue < b.sortValue) return -1;
            if (a.sortValue > b.sortValue) return 1;
            // If IPs are same (e.g. Subnet starts at VPC start), put VPC first
            if (a.type === 'VPC' && b.type === 'Subnet') return -1;
            if (a.type === 'Subnet' && b.type === 'VPC') return 1;
            return 0;
        });
    }, [data]);

    const filteredItems = useMemo(() => {
        if (!searchQuery) return flatData;
        const lower = searchQuery.toLowerCase();
        return flatData.filter(item => 
            item.cidr.includes(lower) || 
            item.name.toLowerCase().includes(lower) || 
            item.accountName.toLowerCase().includes(lower)
        );
    }, [flatData, searchQuery]);

    return (
        <div className="space-y-4">
             <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-2 text-slate-700">
                    <div className="bg-blue-100 p-2 rounded-lg">
                         <ArrowDown01 className="w-5 h-5 text-blue-600" />
                    </div>
                    <div>
                        <h3 className="font-bold text-sm">Global CIDR Allocation</h3>
                        <p className="text-xs text-slate-500">Sorted by IP Address</p>
                    </div>
                </div>

                <div className="relative w-full sm:w-80">
                    <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                    <input 
                        type="text" 
                        placeholder="Filter CIDR, Account, or Name..." 
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-9 pr-4 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    />
                </div>
            </div>

            <div className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="min-w-full text-left text-sm">
                        <thead className="bg-slate-50 text-xs uppercase text-slate-500 font-semibold border-b border-slate-200">
                            <tr>
                                <th className="px-4 py-3">CIDR Block</th>
                                <th className="px-4 py-3">Type</th>
                                <th className="px-4 py-3">Resource Name / ID</th>
                                <th className="px-4 py-3">Account & Region</th>
                                <th className="px-4 py-3 text-right">Total IPs</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {filteredItems.map((item, idx) => {
                                const isVpc = item.type === 'VPC' || item.type === 'Secondary CIDR';
                                const totalIps = getTotalIps(item.cidr);
                                const isShared = item.type === 'Subnet' && item.ownerId && item.ownerId !== item.accountId;

                                return (
                                    <tr 
                                        key={`${item.id}-${item.cidr}-${idx}`} 
                                        className={`hover:bg-slate-50 transition-colors ${isVpc ? 'bg-slate-50/30' : ''}`}
                                    >
                                        <td className="px-4 py-2 font-mono text-slate-700 font-medium">
                                            {item.cidr}
                                        </td>
                                        <td className="px-4 py-2">
                                            <span className={`text-[10px] px-2 py-0.5 rounded border font-medium inline-flex items-center gap-1 ${
                                                isVpc 
                                                ? 'bg-purple-50 text-purple-700 border-purple-200' 
                                                : 'bg-white text-slate-600 border-slate-200'
                                            }`}>
                                                {isVpc ? <Layers className="w-3 h-3" /> : <Server className="w-3 h-3 text-slate-400" />}
                                                {item.type}
                                            </span>
                                        </td>
                                        <td className="px-4 py-2">
                                            <div className="flex flex-col">
                                                <div className="flex items-center gap-1">
                                                     <span className={`font-medium ${isVpc ? 'text-slate-800' : 'text-slate-600'}`}>
                                                        {item.name || '-'}
                                                    </span>
                                                    {isShared && (
                                                        <span className="text-[10px] bg-orange-100 text-orange-700 px-1 rounded border border-orange-200" title={`Shared from ${item.ownerId}`}>
                                                            Shared
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="flex items-center gap-1">
                                                    <span className="text-[10px] text-slate-400 font-mono">{item.id}</span>
                                                    {item.az && <span className="text-[10px] text-slate-400">({item.az})</span>}
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-4 py-2">
                                            <div className="flex flex-col text-xs">
                                                <div className="flex items-center gap-1.5 text-slate-700">
                                                    <ShieldCheck className="w-3 h-3 text-blue-500" />
                                                    {item.accountName}
                                                </div>
                                                <div className="flex items-center gap-1.5 text-slate-500 pl-4.5">
                                                    <Cloud className="w-3 h-3" />
                                                    {item.region}
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-4 py-2 text-right font-mono text-slate-600">
                                            {totalIps.toLocaleString()}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
                <div className="bg-slate-50 px-4 py-2 border-t border-slate-200 text-xs text-slate-400 text-center">
                    Showing {filteredItems.length} network segments sorted by address
                </div>
            </div>
        </div>
    );
};
