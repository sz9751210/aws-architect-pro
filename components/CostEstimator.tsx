import React, { useMemo } from 'react';
import { Ec2Instance, AwsAccount, AwsTransitGateway } from '../types';
import { DollarSign, TrendingUp, Server, Network, Database, PieChart, CreditCard, Box } from 'lucide-react';

interface CostEstimatorProps {
    ec2Data: Ec2Instance[];
    accounts: AwsAccount[];
    tgws: AwsTransitGateway[];
}

// Mock Pricing Data (Monthly approximation)
const PRICING: Record<string, number> = {
    't3.medium': 30.37,
    't3.large': 60.74,
    'r6g.large': 73.00,
    'c5.xlarge': 124.10,
    't4g.nano': 3.00,
    'nat_gateway': 32.85, // ~$0.045/hr
    'tgw_attachment': 36.50, // ~$0.05/hr
    'ebs_gb': 0.08, // GP3
    'data_transfer_gb': 0.09
};

export const CostEstimator: React.FC<CostEstimatorProps> = ({ ec2Data, accounts, tgws }) => {

    const costAnalysis = useMemo(() => {
        let total = 0;
        let compute = 0;
        let networking = 0;
        const breakdown: { category: string; item: string; cost: number; count: number }[] = [];

        // 1. Compute Costs (EC2)
        const instanceCounts: Record<string, number> = {};
        ec2Data.forEach(i => {
            if (i.state !== 'terminated') {
                instanceCounts[i.type] = (instanceCounts[i.type] || 0) + 1;
            }
        });

        Object.entries(instanceCounts).forEach(([type, count]) => {
            const unitPrice = PRICING[type] || 20.00; // Default fallback
            const lineCost = unitPrice * count;
            compute += lineCost;
            breakdown.push({ category: 'Compute', item: `EC2 ${type}`, cost: lineCost, count });
        });

        // 2. Networking Costs (NAT GW & TGW)
        let natCount = 0;
        let tgwAttachmentCount = 0;

        accounts.forEach(acc => {
            acc.regions.forEach(reg => {
                reg.vpcs.forEach(vpc => {
                    // NAT Gateways
                    vpc.gateways?.forEach(gw => {
                        if (gw.type === 'nat') natCount++;
                    });
                    // TGW Attachments (Simulated based on connection)
                    if (vpc.connectedToTgwId) tgwAttachmentCount++;
                });
            });
        });

        if (natCount > 0) {
            const natCost = natCount * PRICING['nat_gateway'];
            networking += natCost;
            breakdown.push({ category: 'Networking', item: 'NAT Gateway', cost: natCost, count: natCount });
        }

        if (tgwAttachmentCount > 0) {
            const tgwCost = tgwAttachmentCount * PRICING['tgw_attachment'];
            networking += tgwCost;
            breakdown.push({ category: 'Networking', item: 'Transit Gateway Attachments', cost: tgwCost, count: tgwAttachmentCount });
        }

        total = compute + networking;

        return { total, compute, networking, breakdown: breakdown.sort((a, b) => b.cost - a.cost) };
    }, [ec2Data, accounts, tgws]);

    return (
        <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-lg p-6 text-white shadow-lg relative overflow-hidden">
                    <div className="relative z-10">
                        <p className="text-slate-400 font-medium mb-1">Estimated Monthly Bill</p>
                        <h2 className="text-4xl font-bold flex items-start gap-1">
                            <span className="text-2xl mt-1">$</span>
                            {costAnalysis.total.toFixed(2)}
                        </h2>
                        <div className="mt-4 flex items-center gap-2 text-sm text-slate-300 bg-slate-700/50 w-fit px-3 py-1 rounded-full border border-slate-600">
                             <TrendingUp className="w-4 h-4 text-emerald-400" />
                             <span>Forecast based on active resources</span>
                        </div>
                    </div>
                    <DollarSign className="absolute right-[-20px] bottom-[-20px] w-40 h-40 text-slate-700/20" />
                </div>

                <div className="bg-white rounded-lg p-6 border border-slate-200 shadow-sm flex flex-col justify-between">
                     <div className="flex items-center gap-3 mb-2">
                        <div className="p-2 bg-purple-100 rounded-lg">
                            <Server className="w-5 h-5 text-purple-600" />
                        </div>
                        <div>
                            <p className="text-sm text-slate-500 font-medium">Compute</p>
                            <p className="text-xl font-bold text-slate-800">${costAnalysis.compute.toFixed(2)}</p>
                        </div>
                     </div>
                     <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                        <div className="h-full bg-purple-500" style={{ width: `${(costAnalysis.compute / costAnalysis.total) * 100}%` }}></div>
                     </div>
                </div>

                 <div className="bg-white rounded-lg p-6 border border-slate-200 shadow-sm flex flex-col justify-between">
                     <div className="flex items-center gap-3 mb-2">
                        <div className="p-2 bg-blue-100 rounded-lg">
                            <Network className="w-5 h-5 text-blue-600" />
                        </div>
                        <div>
                            <p className="text-sm text-slate-500 font-medium">Networking</p>
                            <p className="text-xl font-bold text-slate-800">${costAnalysis.networking.toFixed(2)}</p>
                        </div>
                     </div>
                     <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                        <div className="h-full bg-blue-500" style={{ width: `${(costAnalysis.networking / costAnalysis.total) * 100}%` }}></div>
                     </div>
                </div>
            </div>

            <div className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
                    <h3 className="font-bold text-slate-800 flex items-center gap-2">
                        <CreditCard className="w-5 h-5 text-slate-600" />
                        Cost Breakdown
                    </h3>
                </div>
                <table className="min-w-full text-left text-sm">
                    <thead className="bg-slate-100 text-slate-500 font-semibold border-b border-slate-200">
                        <tr>
                            <th className="px-6 py-3">Category</th>
                            <th className="px-6 py-3">Item / Resource Type</th>
                            <th className="px-6 py-3 text-right">Quantity</th>
                            <th className="px-6 py-3 text-right">Est. Monthly Cost</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {costAnalysis.breakdown.map((item, idx) => (
                            <tr key={idx} className="hover:bg-slate-50">
                                <td className="px-6 py-3">
                                    <span className={`text-xs px-2 py-0.5 rounded font-bold uppercase ${
                                        item.category === 'Compute' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'
                                    }`}>
                                        {item.category}
                                    </span>
                                </td>
                                <td className="px-6 py-3 font-medium text-slate-700">
                                    {item.item}
                                </td>
                                <td className="px-6 py-3 text-right text-slate-600 font-mono">
                                    {item.count}
                                </td>
                                <td className="px-6 py-3 text-right font-bold text-slate-800">
                                    ${item.cost.toFixed(2)}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg text-sm text-amber-800 flex gap-2">
                <PieChart className="w-5 h-5 shrink-0" />
                <p>
                    <strong>Disclaimer:</strong> This is a rough estimation based on public on-demand pricing for the detected resource types. 
                    Actual AWS costs will vary based on Reserved Instances, Savings Plans, Data Transfer volume, and region-specific pricing.
                </p>
            </div>
        </div>
    );
};
