
import React, { useState } from 'react';
import { AwsIamRole, IamStatement } from '../types';
import { Key, Shield, FileText, Check, X, AlertTriangle, User, Search, Code, Lock } from 'lucide-react';
import { useLanguage } from '../utils/i18n';

interface IamVisualizerProps {
    roles: AwsIamRole[];
}

export const IamVisualizer: React.FC<IamVisualizerProps> = ({ roles }) => {
    const { t } = useLanguage();
    const [selectedRole, setSelectedRole] = useState<AwsIamRole | null>(roles.length > 0 ? roles[0] : null);
    const [searchTerm, setSearchTerm] = useState('');
    const [tab, setTab] = useState<'permissions' | 'trust'>('permissions');

    const filteredRoles = roles.filter(role => 
        role.roleName.toLowerCase().includes(searchTerm.toLowerCase()) || 
        role.roleId.includes(searchTerm)
    );

    const isRisk = (stmt: IamStatement) => {
        if (stmt.Effect === 'Allow') {
            const resources = Array.isArray(stmt.Resource) ? stmt.Resource : [stmt.Resource];
            const actions = Array.isArray(stmt.Action) ? stmt.Action : [stmt.Action];
            
            if (resources.includes('*') && (actions.includes('*') || actions.includes('*:*'))) return true;
        }
        return false;
    };

    return (
        <div className="flex gap-6 h-[800px]">
             {/* Sidebar List */}
             <div className="w-80 flex flex-col bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden">
                <div className="p-4 border-b border-slate-200 bg-slate-50">
                    <h3 className="font-bold text-slate-800 flex items-center gap-2">
                        <Key className="w-5 h-5 text-indigo-600" />
                        IAM Roles
                    </h3>
                    <div className="mt-3 relative">
                        <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                        <input 
                            type="text" 
                            placeholder={t('iamSearchPlaceholder')}
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                    </div>
                </div>
                <div className="flex-1 overflow-y-auto">
                    {filteredRoles.map(role => (
                        <div 
                            key={role.roleId}
                            onClick={() => setSelectedRole(role)}
                            className={`p-4 border-b border-slate-100 cursor-pointer transition-colors ${
                                selectedRole?.roleId === role.roleId 
                                ? 'bg-indigo-50 border-l-4 border-l-indigo-500' 
                                : 'hover:bg-slate-50 border-l-4 border-l-transparent'
                            }`}
                        >
                            <div className="font-medium text-slate-800 text-sm truncate">{role.roleName}</div>
                            <div className="text-xs text-slate-500 font-mono mt-1 truncate">{role.roleId}</div>
                        </div>
                    ))}
                    {filteredRoles.length === 0 && (
                        <div className="p-6 text-center text-slate-400 text-sm">No roles found</div>
                    )}
                </div>
            </div>

            {/* Main Content */}
            <div className="flex-1 flex flex-col bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden">
                {selectedRole ? (
                    <>
                        {/* Header */}
                        <div className="px-6 pt-6 pb-2 border-b border-slate-200 bg-slate-50/50">
                            <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                                <User className="w-5 h-5 text-slate-500" />
                                {selectedRole.roleName}
                            </h2>
                            <p className="text-slate-500 text-sm mt-1 font-mono break-all">{selectedRole.arn}</p>
                            <p className="text-slate-600 text-sm mt-2 mb-4">{selectedRole.description}</p>
                            
                            {/* Tabs */}
                            <div className="flex gap-4">
                                <button 
                                    onClick={() => setTab('permissions')}
                                    className={`pb-2 text-sm font-medium border-b-2 transition-colors ${
                                        tab === 'permissions' ? 'border-indigo-500 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-700'
                                    }`}
                                >
                                    {t('iamPermissions')}
                                </button>
                                <button 
                                    onClick={() => setTab('trust')}
                                    className={`pb-2 text-sm font-medium border-b-2 transition-colors ${
                                        tab === 'trust' ? 'border-indigo-500 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-700'
                                    }`}
                                >
                                    {t('iamTrustRel')}
                                </button>
                            </div>
                        </div>

                        {/* Content Area */}
                        <div className="flex-1 overflow-y-auto p-6 space-y-8 bg-slate-50/30">
                            
                            {tab === 'permissions' ? (
                                <>
                                    {/* Managed Policies */}
                                    {selectedRole.attachedPolicies.length > 0 && (
                                        <div>
                                            <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-3 flex items-center gap-2">
                                                <Shield className="w-4 h-4" /> Attached Managed Policies
                                            </h3>
                                            <div className="grid grid-cols-1 gap-2">
                                                {selectedRole.attachedPolicies.map(p => {
                                                    const isAdmin = p.name === 'AdministratorAccess';
                                                    return (
                                                        <div key={p.arn} className={`flex items-center justify-between p-3 rounded-md border ${isAdmin ? 'bg-red-50 border-red-200' : 'bg-white border-slate-200'}`}>
                                                            <div className="flex items-center gap-2">
                                                                <FileText className="w-4 h-4 text-slate-400" />
                                                                <span className={`text-sm font-medium ${isAdmin ? 'text-red-700' : 'text-slate-700'}`}>{p.name}</span>
                                                            </div>
                                                            <span className="text-xs text-slate-400 font-mono hidden md:block">{p.arn}</span>
                                                        </div>
                                                    )
                                                })}
                                            </div>
                                        </div>
                                    )}

                                    {/* Inline Policies (Visualizer) */}
                                    {selectedRole.inlinePolicies && selectedRole.inlinePolicies.length > 0 && (
                                        <div>
                                            <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-3 flex items-center gap-2">
                                                <FileText className="w-4 h-4" /> Inline Policies
                                            </h3>
                                            {selectedRole.inlinePolicies.map((policy, idx) => (
                                                <div key={idx} className="mb-6 border border-slate-200 rounded-lg overflow-hidden bg-white shadow-sm">
                                                    <div className="bg-slate-100 px-4 py-2 text-sm font-bold text-slate-700 border-b border-slate-200 flex justify-between items-center">
                                                        {policy.name}
                                                        <span className="text-xs text-slate-400 font-normal">Inline Policy</span>
                                                    </div>
                                                    <div className="divide-y divide-slate-100">
                                                        {policy.document.Statement.map((stmt, sIdx) => {
                                                            const risk = isRisk(stmt);
                                                            return (
                                                                <div key={sIdx} className={`p-4 ${risk ? 'bg-red-50/50' : 'bg-white'}`}>
                                                                    <div className="flex items-start gap-4">
                                                                        <div className={`shrink-0 px-2 py-1 rounded text-xs font-bold uppercase w-16 text-center ${
                                                                            stmt.Effect === 'Allow' ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'
                                                                        }`}>
                                                                            {stmt.Effect}
                                                                        </div>
                                                                        <div className="flex-1 space-y-2">
                                                                            <div>
                                                                                <span className="text-xs font-bold text-slate-400 uppercase">Action</span>
                                                                                <div className="text-sm font-mono text-slate-700 break-all">
                                                                                    {Array.isArray(stmt.Action) ? stmt.Action.join(', ') : stmt.Action}
                                                                                </div>
                                                                            </div>
                                                                            <div>
                                                                                <span className="text-xs font-bold text-slate-400 uppercase">Resource</span>
                                                                                <div className="text-sm font-mono text-slate-700 break-all">
                                                                                    {Array.isArray(stmt.Resource) ? stmt.Resource.join(', ') : stmt.Resource}
                                                                                </div>
                                                                            </div>
                                                                        </div>
                                                                        {risk && (
                                                                            <div className="shrink-0 text-red-600 flex flex-col items-center">
                                                                                <AlertTriangle className="w-5 h-5" />
                                                                                <span className="text-[10px] font-bold">RISK</span>
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            )
                                                        })}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </>
                            ) : (
                                <div>
                                    <div className="bg-slate-900 text-slate-300 p-4 rounded-lg font-mono text-sm overflow-x-auto border border-slate-700 shadow-inner">
                                        <pre>{JSON.stringify(selectedRole.assumeRolePolicyDocument, null, 2)}</pre>
                                    </div>
                                    <p className="text-sm text-slate-500 mt-2 flex items-center gap-2">
                                        <Lock className="w-4 h-4" />
                                        This policy defines who (Principal) can assume this role.
                                    </p>
                                </div>
                            )}
                        </div>
                    </>
                ) : (
                    <div className="flex flex-col items-center justify-center h-full text-slate-400">
                        <Key className="w-16 h-16 mb-4 opacity-20" />
                        <p>Select an IAM Role to visualize permissions.</p>
                    </div>
                )}
            </div>
        </div>
    );
};
