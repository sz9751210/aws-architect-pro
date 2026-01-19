import React from 'react';
import { CloudFrontDistribution } from '../types';
import { Globe, Wifi, CheckCircle2, Clock, ArrowRight, Shield } from 'lucide-react';

interface CloudFrontViewerProps {
    distributions: CloudFrontDistribution[];
}

export const CloudFrontViewer: React.FC<CloudFrontViewerProps> = ({ distributions }) => {
    return (
        <div className="space-y-6">
            <div className="bg-gradient-to-r from-purple-900 to-indigo-900 rounded-lg p-8 text-white shadow-lg relative overflow-hidden">
                <div className="absolute right-0 top-0 opacity-10">
                    <Globe className="w-64 h-64 -mr-16 -mt-16" />
                </div>
                <h2 className="text-2xl font-bold mb-2">Global Content Delivery</h2>
                <p className="text-purple-200 max-w-xl">
                    Accelerating content delivery through AWS Edge locations. 
                    Monitoring {distributions.length} active distributions.
                </p>
                <div className="flex gap-6 mt-6">
                    <div className="flex flex-col">
                        <span className="text-3xl font-bold">{distributions.filter(d => d.status === 'Deployed').length}</span>
                        <span className="text-xs text-purple-300 uppercase tracking-wide">Deployed</span>
                    </div>
                    <div className="flex flex-col">
                        <span className="text-3xl font-bold">{distributions.filter(d => d.enabled).length}</span>
                        <span className="text-xs text-purple-300 uppercase tracking-wide">Enabled</span>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 gap-4">
                {distributions.map(dist => (
                    <div key={dist.id} className="bg-white rounded-lg border border-slate-200 shadow-sm p-6 flex flex-col md:flex-row gap-6 hover:shadow-md transition-shadow">
                        <div className="flex items-start gap-4 flex-1">
                            <div className="bg-purple-50 p-3 rounded-full shrink-0">
                                <Globe className="w-6 h-6 text-purple-600" />
                            </div>
                            <div>
                                <h3 className="text-lg font-bold text-slate-800">{dist.domainName}</h3>
                                <div className="text-xs text-slate-400 font-mono mt-0.5">{dist.id}</div>
                                
                                <div className="flex gap-2 mt-3">
                                    {dist.tags && Object.entries(dist.tags).map(([k, v]) => (
                                        <span key={k} className="text-[10px] bg-slate-100 border border-slate-200 text-slate-600 px-2 py-0.5 rounded">
                                            {k}: {v}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        </div>

                        <div className="flex flex-col gap-2 min-w-[200px] text-sm">
                            <div className="flex justify-between items-center">
                                <span className="text-slate-500">Status</span>
                                <span className={`flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium ${
                                    dist.status === 'Deployed' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'
                                }`}>
                                    {dist.status === 'Deployed' ? <CheckCircle2 className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                                    {dist.status}
                                </span>
                            </div>
                             <div className="flex justify-between items-center">
                                <span className="text-slate-500">State</span>
                                <span className={`flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium ${
                                    dist.enabled ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                                }`}>
                                    {dist.enabled ? 'Enabled' : 'Disabled'}
                                </span>
                            </div>
                            <div className="flex justify-between items-center">
                                <span className="text-slate-500">Price Class</span>
                                <span className="text-slate-700 font-medium">{dist.priceClass.replace('PriceClass_', '')}</span>
                            </div>
                        </div>

                        {/* Origin Flow */}
                        <div className="md:border-l md:border-slate-100 md:pl-6 flex-1">
                            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Origins</p>
                            <div className="space-y-3">
                                {dist.origins.map(origin => (
                                    <div key={origin.id} className="flex items-center gap-3 text-sm group">
                                        <div className="flex flex-col items-center">
                                            <div className="w-2 h-2 rounded-full bg-slate-300"></div>
                                            <div className="w-0.5 h-6 bg-slate-200 group-last:hidden"></div>
                                        </div>
                                        <div className="bg-slate-50 rounded border border-slate-200 p-2 flex-1 flex items-center justify-between">
                                            <div className="flex items-center gap-2">
                                                <ArrowRight className="w-3 h-3 text-slate-400" />
                                                <span className="font-mono text-slate-700 truncate max-w-[180px]" title={origin.domainName}>{origin.domainName}</span>
                                            </div>
                                            {origin.protocolPolicy === 'https-only' && <Shield className="w-3 h-3 text-emerald-500" title="HTTPS Only" />}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};
