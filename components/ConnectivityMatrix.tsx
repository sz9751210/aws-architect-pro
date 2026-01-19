
import React, { useMemo, useState } from 'react';
import { AwsAccount, AwsVpcPeering, AwsTransitGateway } from '../types';
import { Network, ArrowRightLeft, Share2, Info, MapPin } from 'lucide-react';
import { useLanguage } from '../utils/i18n';

interface ConnectivityMatrixProps {
    data: AwsAccount[];
    tgws: AwsTransitGateway[];
    peerings: AwsVpcPeering[];
}

export const ConnectivityMatrix: React.FC<ConnectivityMatrixProps> = ({ data, tgws, peerings }) => {
    const { t } = useLanguage();
    const [hoveredRow, setHoveredRow] = useState<string | null>(null);
    const [hoveredCol, setHoveredCol] = useState<string | null>(null);

    // 1. Flatten all VPCs
    const vpcs = useMemo(() => {
        const list: { id: string; name: string; acc: string; reg: string; tgwId?: string }[] = [];
        data.forEach(acc => {
            acc.regions.forEach(reg => {
                reg.vpcs.forEach(vpc => {
                    list.push({
                        id: vpc.id,
                        name: vpc.name || vpc.id,
                        acc: acc.name,
                        reg: reg.name,
                        tgwId: vpc.connectedToTgwId
                    });
                });
            });
        });
        return list;
    }, [data]);

    // 2. Determine connectivity type
    const getConnectionType = (source: typeof vpcs[0], dest: typeof vpcs[0]) => {
        if (source.id === dest.id) return 'self';

        // Check Peering
        const isPeered = peerings.some(p => 
            (p.requesterVpcId === source.id && p.accepterVpcId === dest.id) ||
            (p.requesterVpcId === dest.id && p.accepterVpcId === source.id)
        );
        if (isPeered) return 'peering';

        // Check TGW (Simplified: if both on same TGW, assume routing exists)
        if (source.tgwId && dest.tgwId && source.tgwId === dest.tgwId) return 'tgw';

        return 'none';
    };

    return (
        <div className="space-y-6">
            <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm overflow-hidden">
                <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
                    <div>
                        <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                            <Network className="w-5 h-5 text-indigo-600" />
                            {t('matrixTitle')}
                        </h3>
                        <p className="text-sm text-slate-500 mt-1">
                            {t('matrixSubtitle')}
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-4 text-xs font-medium bg-slate-50 p-3 rounded-lg border border-slate-100">
                        <div className="flex items-center gap-2">
                            <div className="w-3 h-3 bg-purple-500 rounded shadow-sm"></div>
                            <span className="text-slate-700">{t('matrixLegendTgw')}</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <div className="w-3 h-3 bg-emerald-500 rounded shadow-sm"></div>
                            <span className="text-slate-700">{t('matrixLegendPeering')}</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <div className="w-3 h-3 bg-slate-200 rounded border border-slate-300"></div>
                            <span className="text-slate-500">{t('matrixLegendIsolated')}</span>
                        </div>
                    </div>
                </div>

                <div className="overflow-auto pb-12 pl-2">
                    <table className="border-separate border-spacing-0">
                        <thead>
                            <tr>
                                {/* Empty Top-Left Corner */}
                                <th className="sticky left-0 top-0 z-20 bg-white min-w-[200px] p-2 align-bottom text-left border-b-2 border-r-2 border-slate-100">
                                    <div className="flex flex-col gap-1 text-xs font-bold text-slate-400 p-2">
                                        <div className="flex items-center gap-1">
                                            <ArrowRightLeft className="w-3 h-3 rotate-45" />
                                            <span>{t('matrixAxisDest')}</span>
                                        </div>
                                        <div className="flex items-center gap-1 pl-4">
                                            <span>{t('matrixAxisSource')}</span>
                                            <ArrowRightLeft className="w-3 h-3 rotate-[135deg]" />
                                        </div>
                                    </div>
                                </th>
                                
                                {/* Column Headers (Angled) */}
                                {vpcs.map((v, idx) => (
                                    <th key={v.id} className="sticky top-0 z-10 bg-white p-0 align-bottom h-[160px] w-[50px] relative">
                                        <div 
                                            className={`absolute bottom-2 left-1/2 origin-bottom-left -rotate-45 w-[200px] flex items-center gap-2 transition-all duration-200 ${
                                                hoveredCol === v.id ? 'translate-x-1 font-bold text-blue-700 z-30' : 'text-slate-500'
                                            }`}
                                        >
                                            <span className="text-sm truncate">{v.name}</span>
                                            <span className="text-[10px] bg-slate-100 text-slate-400 px-1 rounded border border-slate-200">{v.reg}</span>
                                        </div>
                                        {/* Column highlight guide line */}
                                        <div className={`absolute bottom-0 left-0 right-0 h-1 transition-colors ${hoveredCol === v.id ? 'bg-blue-500' : 'bg-transparent'}`}></div>
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {vpcs.map((source) => (
                                <tr key={source.id} className="group">
                                    {/* Row Header */}
                                    <th className={`sticky left-0 z-10 bg-white p-3 text-right border-r-2 transition-colors border-b border-slate-50 ${
                                        hoveredRow === source.id ? 'bg-blue-50 border-r-blue-500' : 'border-r-slate-100'
                                    }`}>
                                        <div className="flex flex-col items-end w-48">
                                            <span className={`text-sm font-medium transition-colors ${
                                                hoveredRow === source.id ? 'text-blue-700' : 'text-slate-700'
                                            }`}>
                                                {source.name}
                                            </span>
                                            <div className="flex items-center gap-1.5 mt-0.5">
                                                 <span className="text-[10px] text-slate-400 font-mono bg-slate-50 px-1 rounded">{source.acc}</span>
                                                 <MapPin className="w-3 h-3 text-slate-300" />
                                            </div>
                                        </div>
                                    </th>

                                    {/* Cells */}
                                    {vpcs.map((dest) => {
                                        const type = getConnectionType(source, dest);
                                        const isHovered = hoveredRow === source.id || hoveredCol === dest.id;
                                        const isCrosshair = hoveredRow === source.id && hoveredCol === dest.id;

                                        let content = null;
                                        let cellClass = "border-b border-r border-slate-100 p-0 text-center relative transition-all duration-200 h-[50px] min-w-[50px]";

                                        if (type === 'self') {
                                            cellClass += " bg-slate-50";
                                            content = <div className="w-2 h-2 bg-slate-300 rounded-full mx-auto" title={t('matrixLegendSelf')}></div>;
                                        } else if (type === 'tgw') {
                                            cellClass += " bg-purple-50/50 hover:bg-purple-100";
                                            content = (
                                                <div className="flex justify-center items-center h-full w-full">
                                                    <Share2 className={`w-4 h-4 text-purple-500 transition-transform ${isCrosshair ? 'scale-125' : ''}`} />
                                                </div>
                                            );
                                        } else if (type === 'peering') {
                                            cellClass += " bg-emerald-50/50 hover:bg-emerald-100";
                                            content = (
                                                 <div className="flex justify-center items-center h-full w-full">
                                                    <ArrowRightLeft className={`w-4 h-4 text-emerald-500 transition-transform ${isCrosshair ? 'scale-125' : ''}`} />
                                                 </div>
                                            );
                                        } else {
                                            cellClass += " hover:bg-slate-50";
                                            content = <div className="w-1 h-1 bg-slate-200 rounded-full mx-auto"></div>;
                                        }

                                        // Crosshair Highlighting Logic
                                        if (isCrosshair) {
                                            cellClass += " ring-2 ring-inset ring-blue-500 z-10 bg-white";
                                        } else if (hoveredRow === source.id) {
                                            cellClass += " bg-blue-50/30";
                                        } else if (hoveredCol === dest.id) {
                                            cellClass += " bg-blue-50/30";
                                        }

                                        return (
                                            <td 
                                                key={`${source.id}-${dest.id}`} 
                                                className={cellClass}
                                                onMouseEnter={() => {
                                                    setHoveredRow(source.id);
                                                    setHoveredCol(dest.id);
                                                }}
                                                onMouseLeave={() => {
                                                    setHoveredRow(null);
                                                    setHoveredCol(null);
                                                }}
                                                title={`${source.name} ➔ ${dest.name} [${type}]`}
                                            >
                                                {content}
                                            </td>
                                        );
                                    })}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                
                <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 flex items-start gap-2 text-xs text-slate-500 mt-4">
                    <Info className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
                    <p>
                        Hover over any cell to highlight the connection path.
                        Connections shown are based on Transit Gateway attachment status and VPC Peering relationships found in the configuration.
                        Routing tables are assumed to propagate routes for these connections.
                    </p>
                </div>
            </div>
        </div>
    );
};
