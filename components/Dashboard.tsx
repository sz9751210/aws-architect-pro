
import React, { useMemo } from 'react';
import { AwsAccount, Ec2Instance } from '../types';
import { Globe, Layers, Server, ShieldCheck, Activity, Map, Cpu, Zap } from 'lucide-react';
import { useLanguage } from '../utils/i18n';

interface DashboardProps {
    data: AwsAccount[];
    ec2Data: Ec2Instance[];
}

export const Dashboard: React.FC<DashboardProps> = ({ data, ec2Data }) => {
    const { t } = useLanguage();
    
    // Calculate Stats
    const stats = useMemo(() => {
        let vpcCount = 0;
        let subnetCount = 0;
        let regionSet = new Set<string>();

        data.forEach(acc => {
            acc.regions.forEach(reg => {
                regionSet.add(reg.name);
                vpcCount += reg.vpcs.length;
                subnetCount += reg.vpcs.reduce((sum, v) => sum + v.subnets.length, 0);
            });
        });

        const runningInstances = ec2Data.filter(i => i.state === 'running').length;
        const totalInstances = ec2Data.length;

        return {
            accountCount: data.length,
            regionCount: regionSet.size,
            vpcCount,
            subnetCount,
            runningInstances,
            totalInstances
        };
    }, [data, ec2Data]);

    // Calculate Regional Distribution
    const regionDist = useMemo(() => {
        const dist: Record<string, number> = {};
        ec2Data.forEach(i => {
            dist[i.region] = (dist[i.region] || 0) + 1;
        });
        return Object.entries(dist).sort((a, b) => b[1] - a[1]);
    }, [ec2Data]);

    // Calculate Instance Type Distribution (Top 5)
    const typeDist = useMemo(() => {
        const dist: Record<string, number> = {};
        ec2Data.forEach(i => {
            dist[i.type] = (dist[i.type] || 0) + 1;
        });
        return Object.entries(dist).sort((a, b) => b[1] - a[1]).slice(0, 5);
    }, [ec2Data]);

    return (
        <div className="space-y-6">
            {/* Top Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard 
                    title={t('dashTotalAcc')} 
                    value={stats.accountCount} 
                    icon={<ShieldCheck className="w-6 h-6 text-blue-500" />} 
                    trend="Active"
                    trendColor="text-emerald-600"
                />
                <StatCard 
                    title={t('dashVpcNet')} 
                    value={stats.vpcCount} 
                    subValue={`${stats.subnetCount} Subnets`}
                    icon={<Layers className="w-6 h-6 text-purple-500" />} 
                />
                <StatCard 
                    title={t('dashActiveReg')} 
                    value={stats.regionCount} 
                    icon={<Globe className="w-6 h-6 text-amber-500" />} 
                />
                 <StatCard 
                    title={t('dashWorkload')} 
                    value={stats.runningInstances} 
                    subValue={`of ${stats.totalInstances} total`}
                    icon={<Server className="w-6 h-6 text-emerald-500" />} 
                />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Regional Map (Simulated List) */}
                <div className="lg:col-span-2 bg-white rounded-lg border border-slate-200 shadow-sm p-6">
                    <div className="flex items-center justify-between mb-6">
                        <div className="flex items-center gap-2">
                             <div className="p-2 bg-blue-50 rounded-lg">
                                <Map className="w-5 h-5 text-blue-600" />
                             </div>
                             <h3 className="font-bold text-slate-800">{t('dashFootprint')}</h3>
                        </div>
                    </div>
                    
                    <div className="space-y-4">
                        {regionDist.map(([region, count], idx) => {
                            const percent = (count / stats.totalInstances) * 100;
                            return (
                                <div key={region} className="group">
                                    <div className="flex justify-between text-sm mb-1">
                                        <span className="font-medium text-slate-700 flex items-center gap-2">
                                            <span className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center text-xs text-slate-500 font-mono">{idx + 1}</span>
                                            {region}
                                        </span>
                                        <span className="text-slate-600 font-mono">{count} Instances</span>
                                    </div>
                                    <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                                        <div 
                                            className="h-2 rounded-full bg-blue-500 group-hover:bg-blue-600 transition-all duration-500" 
                                            style={{ width: `${percent}%` }}
                                        ></div>
                                    </div>
                                </div>
                            )
                        })}
                        {regionDist.length === 0 && <p className="text-slate-400 italic">No resources found.</p>}
                    </div>
                </div>

                {/* Instance Types */}
                <div className="bg-white rounded-lg border border-slate-200 shadow-sm p-6">
                     <div className="flex items-center justify-between mb-6">
                        <div className="flex items-center gap-2">
                             <div className="p-2 bg-purple-50 rounded-lg">
                                <Cpu className="w-5 h-5 text-purple-600" />
                             </div>
                             <h3 className="font-bold text-slate-800">{t('dashTypes')}</h3>
                        </div>
                    </div>
                    
                    <div className="divide-y divide-slate-100">
                        {typeDist.map(([type, count]) => (
                             <div key={type} className="py-3 flex items-center justify-between">
                                 <div className="flex items-center gap-3">
                                     <div className="p-1.5 bg-slate-50 rounded text-slate-500">
                                        <Zap className="w-4 h-4" />
                                     </div>
                                     <span className="font-mono text-sm text-slate-700 font-medium">{type}</span>
                                 </div>
                                 <span className="bg-slate-100 text-slate-600 px-2 py-0.5 rounded text-xs font-bold">{count}</span>
                             </div>
                        ))}
                         {typeDist.length === 0 && <p className="text-slate-400 italic">No instances found.</p>}
                    </div>
                    
                    <div className="mt-6 pt-4 border-t border-slate-100">
                        <div className="flex items-center gap-2 text-xs text-slate-400">
                            <Activity className="w-4 h-4" />
                            <span>System Healthy.</span>
                        </div>
                    </div>
                </div>

            </div>
        </div>
    );
};

const StatCard = ({ title, value, subValue, icon, trend, trendColor }: any) => (
    <div className="bg-white rounded-lg p-6 border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
        <div className="flex items-start justify-between">
            <div>
                <p className="text-sm font-medium text-slate-500 mb-1">{title}</p>
                <h3 className="text-2xl font-bold text-slate-800">{value}</h3>
                {subValue && <p className="text-xs text-slate-400 mt-1">{subValue}</p>}
                {trend && <p className={`text-xs font-medium mt-1 ${trendColor}`}>{trend}</p>}
            </div>
            <div className="p-2 bg-slate-50 rounded-lg">
                {icon}
            </div>
        </div>
    </div>
);
