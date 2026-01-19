
import React from 'react';
import { AwsS3Bucket } from '../types';
import { Database, Lock, Unlock, HardDrive, ShieldAlert, Archive, DollarSign } from 'lucide-react';
import { useLanguage } from '../utils/i18n';

interface StorageLensProps {
    buckets: AwsS3Bucket[];
}

export const StorageLens: React.FC<StorageLensProps> = ({ buckets }) => {
    const { t } = useLanguage();
    
    // Mock Pricing per GB (Monthly)
    const COST_STD = 0.023;
    const COST_INT = 0.0125;
    const COST_GLACIER = 0.004;

    const calculateCost = (b: AwsS3Bucket) => {
        return (
            b.storageClassDistribution.Standard * COST_STD +
            b.storageClassDistribution.IntelligentTiering * COST_INT +
            b.storageClassDistribution.Glacier * COST_GLACIER
        );
    };

    const stats = {
        total: buckets.length,
        public: buckets.filter(b => !b.publicAccessBlock).length,
        unencrypted: buckets.filter(b => b.encryption === 'None').length,
        totalStorage: buckets.reduce((acc, b) => acc + b.storageClassDistribution.Standard + b.storageClassDistribution.IntelligentTiering + b.storageClassDistribution.Glacier, 0),
        totalCost: buckets.reduce((acc, b) => acc + calculateCost(b), 0)
    };

    const formatSize = (gb: number) => {
        if (gb >= 1000) return `${(gb / 1000).toFixed(1)} TB`;
        return `${gb} GB`;
    };

    return (
        <div className="space-y-6">
            {/* KPI Cards */}
             <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                 <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm flex items-center gap-4">
                    <div className="p-3 bg-blue-100 rounded-full">
                        <Database className="w-6 h-6 text-blue-600" />
                    </div>
                    <div>
                        <p className="text-sm text-slate-500">Total Buckets</p>
                        <p className="text-2xl font-bold text-slate-800">{stats.total}</p>
                    </div>
                 </div>
                 <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm flex items-center gap-4">
                    <div className="p-3 bg-red-100 rounded-full">
                        <Unlock className="w-6 h-6 text-red-600" />
                    </div>
                    <div>
                        <p className="text-sm text-slate-500">Public Access</p>
                        <p className={`text-2xl font-bold ${stats.public > 0 ? 'text-red-600' : 'text-slate-800'}`}>{stats.public}</p>
                    </div>
                 </div>
                 <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm flex items-center gap-4">
                    <div className="p-3 bg-emerald-100 rounded-full">
                        <HardDrive className="w-6 h-6 text-emerald-600" />
                    </div>
                    <div>
                        <p className="text-sm text-slate-500">Total Data</p>
                        <p className="text-2xl font-bold text-slate-800">{formatSize(stats.totalStorage)}</p>
                    </div>
                 </div>
                 <div className="bg-white p-4 rounded-lg border border-slate-200 shadow-sm flex items-center gap-4">
                    <div className="p-3 bg-indigo-100 rounded-full">
                        <DollarSign className="w-6 h-6 text-indigo-600" />
                    </div>
                    <div>
                        <p className="text-sm text-slate-500">Est. Monthly Cost</p>
                        <p className="text-2xl font-bold text-slate-800">${stats.totalCost.toFixed(2)}</p>
                    </div>
                 </div>
            </div>

            {/* Bucket Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {buckets.map(bucket => {
                    const totalSize = bucket.storageClassDistribution.Standard + bucket.storageClassDistribution.IntelligentTiering + bucket.storageClassDistribution.Glacier;
                    const monthlyCost = calculateCost(bucket);

                    return (
                        <div key={bucket.name} className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden hover:shadow-md transition-shadow">
                            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-start bg-slate-50/50">
                                <div>
                                    <h3 className="font-bold text-slate-800 text-lg flex items-center gap-2 truncate max-w-[250px]" title={bucket.name}>
                                        <Database className="w-5 h-5 text-blue-500" />
                                        {bucket.name}
                                    </h3>
                                    <p className="text-sm text-slate-500 mt-1 flex items-center gap-2">
                                        {bucket.region} • {formatSize(totalSize)}
                                    </p>
                                </div>
                                <div className="flex flex-col items-end gap-1">
                                    {bucket.publicAccessBlock ? (
                                        <div className="flex items-center gap-1 text-xs bg-emerald-100 text-emerald-700 px-2 py-1 rounded border border-emerald-200" title="Block Public Access: ON">
                                            <Lock className="w-3 h-3" /> Secure
                                        </div>
                                    ) : (
                                        <div className="flex items-center gap-1 text-xs bg-red-100 text-red-700 px-2 py-1 rounded border border-red-200 animate-pulse" title="Block Public Access: OFF">
                                            <Unlock className="w-3 h-3" /> Public
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="p-6 grid grid-cols-2 gap-6">
                                {/* Encryption & Config */}
                                <div className="space-y-3 text-sm">
                                    <h4 className="font-bold text-slate-500 text-xs uppercase tracking-wide mb-2">Configuration</h4>
                                    <div className="flex justify-between">
                                        <span className="text-slate-500">{t('s3Encryption')}</span>
                                        <span className={`font-mono ${bucket.encryption === 'None' ? 'text-red-600 font-bold' : 'text-slate-700'}`}>
                                            {bucket.encryption}
                                        </span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-slate-500">Versioning</span>
                                        <span className="text-slate-700">{bucket.versioning}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-slate-500">{t('s3EstCost')}</span>
                                        <span className="text-slate-800 font-bold">${monthlyCost.toFixed(2)}</span>
                                    </div>
                                </div>

                                {/* Storage Classes */}
                                <div className="space-y-3 text-sm border-l border-slate-100 pl-6">
                                     <h4 className="font-bold text-slate-500 text-xs uppercase tracking-wide mb-2">Storage Class</h4>
                                     <div className="flex items-center justify-between">
                                         <span className="text-slate-600 flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-blue-500"></div> Standard</span>
                                         <span className="font-mono text-slate-700">{formatSize(bucket.storageClassDistribution.Standard)}</span>
                                     </div>
                                     <div className="flex items-center justify-between">
                                         <span className="text-slate-600 flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-teal-400"></div> Int. Tiering</span>
                                         <span className="font-mono text-slate-700">{formatSize(bucket.storageClassDistribution.IntelligentTiering)}</span>
                                     </div>
                                      <div className="flex items-center justify-between">
                                         <span className="text-slate-600 flex items-center gap-1.5"><Archive className="w-3 h-3 text-blue-300" /> Glacier</span>
                                         <span className="font-mono text-slate-700">{formatSize(bucket.storageClassDistribution.Glacier)}</span>
                                     </div>
                                </div>
                            </div>

                             {/* Storage Distribution Bar */}
                             <div className="h-2 w-full flex">
                                 <div className="bg-blue-500 h-full" style={{ width: `${(bucket.storageClassDistribution.Standard / totalSize) * 100}%` }} title="Standard"></div>
                                 <div className="bg-teal-400 h-full" style={{ width: `${(bucket.storageClassDistribution.IntelligentTiering / totalSize) * 100}%` }} title="Intelligent Tiering"></div>
                                 <div className="bg-blue-200 h-full" style={{ width: `${(bucket.storageClassDistribution.Glacier / totalSize) * 100}%` }} title="Glacier"></div>
                             </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};
