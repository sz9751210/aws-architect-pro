import React, { useState } from 'react';
import { AwsAccount, ConflictResult } from '../types';
import { checkOverlap, isValidCidr, getTotalIps } from '../utils/cidr';
import { Search, AlertTriangle, CheckCircle, Info, Network } from 'lucide-react';

interface CidrPlannerProps {
  data: AwsAccount[];
  onAnalysisComplete?: (ids: string[]) => void;
  onRequestViewTopology?: () => void;
}

export const CidrPlanner: React.FC<CidrPlannerProps> = ({ data, onAnalysisComplete, onRequestViewTopology }) => {
  const [candidateCidr, setCandidateCidr] = useState('');
  const [result, setResult] = useState<ConflictResult | null>(null);

  const handleCheck = () => {
    if (!isValidCidr(candidateCidr)) {
      alert("Invalid CIDR format. Use x.x.x.x/y");
      return;
    }

    const conflicts: ConflictResult['conflicts'] = [];

    data.forEach(account => {
      account.regions.forEach(region => {
        region.vpcs.forEach(vpc => {
          // Check Primary CIDR
          if (checkOverlap(candidateCidr, vpc.primaryCidr)) {
            conflicts.push({
              type: 'VPC',
              id: vpc.id,
              name: vpc.name,
              cidr: vpc.primaryCidr,
              location: `${account.name} / ${region.name}`
            });
          }
          // Check Secondary CIDRs
          vpc.secondaryCidrs.forEach(sec => {
            if (checkOverlap(candidateCidr, sec)) {
               conflicts.push({
                type: 'VPC',
                id: vpc.id,
                name: `${vpc.name} (Secondary)`,
                cidr: sec,
                location: `${account.name} / ${region.name}`
              });
            }
          });
          // Check Subnets (usually redundant if VPC overlaps, but good for detailed analysis if allocating inside a VPC)
          vpc.subnets.forEach(sub => {
             if (checkOverlap(candidateCidr, sub.cidr)) {
               conflicts.push({
                type: 'Subnet',
                id: sub.id,
                name: sub.name,
                cidr: sub.cidr,
                location: `${account.name} / ${region.name} / ${vpc.name}`
              });
             }
          });
        });
      });
    });

    setResult({
      hasConflict: conflicts.length > 0,
      conflicts
    });

    if (onAnalysisComplete) {
        onAnalysisComplete(conflicts.map(c => c.id));
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm">
        <h3 className="text-lg font-bold text-slate-800 mb-4">New Network Planner</h3>
        <p className="text-sm text-slate-500 mb-6">
          Enter a CIDR block (e.g., <code>10.50.0.0/16</code>) to check for availability across all accounts and regions.
        </p>

        <div className="flex gap-3 max-w-xl">
          <div className="relative flex-1">
             <input
                type="text"
                value={candidateCidr}
                onChange={(e) => setCandidateCidr(e.target.value)}
                placeholder="e.g. 10.100.0.0/16"
                className="w-full pl-10 pr-4 py-2 border border-slate-600 bg-slate-800 text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none font-mono placeholder-slate-400"
              />
              <Search className="absolute left-3 top-2.5 w-5 h-5 text-slate-400" />
          </div>
          <button
            onClick={handleCheck}
            className="bg-blue-600 hover:bg-blue-700 text-white font-medium px-6 py-2 rounded-lg transition-colors"
          >
            Check Availability
          </button>
        </div>
        
        {candidateCidr && isValidCidr(candidateCidr) && (
            <div className="mt-2 text-xs text-slate-400 font-mono">
                Total IPs in block: {getTotalIps(candidateCidr).toLocaleString()}
            </div>
        )}
      </div>

      {result && (
        <div className={`rounded-lg border shadow-sm p-6 ${result.hasConflict ? 'bg-red-50 border-red-200' : 'bg-green-50 border-green-200'}`}>
          <div className="flex items-center gap-3 mb-4">
             {result.hasConflict ? (
                <AlertTriangle className="w-8 h-8 text-red-600" />
             ) : (
                <CheckCircle className="w-8 h-8 text-green-600" />
             )}
             <div>
                <h4 className={`text-lg font-bold ${result.hasConflict ? 'text-red-800' : 'text-green-800'}`}>
                    {result.hasConflict ? 'Conflicts Detected' : 'CIDR Available'}
                </h4>
                <p className={`text-sm ${result.hasConflict ? 'text-red-600' : 'text-green-600'}`}>
                    {result.hasConflict 
                        ? `The block ${candidateCidr} overlaps with ${result.conflicts.length} existing resources.` 
                        : `The block ${candidateCidr} does not overlap with any existing VPCs or Subnets.`}
                </p>
             </div>
          </div>

          {result.hasConflict && (
              <div className="bg-white rounded border border-red-100 overflow-hidden">
                  <div className="bg-red-50 px-4 py-2 border-b border-red-100 flex justify-between items-center">
                       <span className="text-red-700 font-semibold text-sm">Conflict Details</span>
                       {onRequestViewTopology && (
                           <button
                               onClick={onRequestViewTopology}
                               className="text-xs bg-white border border-red-200 text-red-700 px-3 py-1 rounded hover:bg-red-100 flex items-center gap-1 transition-colors font-medium shadow-sm"
                           >
                               <Network className="w-3 h-3" />
                               View in Topology
                           </button>
                       )}
                  </div>
                  <table className="min-w-full text-left text-sm">
                      <thead className="bg-red-50/50 text-red-700 font-semibold border-b border-red-100">
                          <tr>
                              <th className="px-4 py-2">Resource Type</th>
                              <th className="px-4 py-2">Location</th>
                              <th className="px-4 py-2">Name / ID</th>
                              <th className="px-4 py-2">Conflicting CIDR</th>
                          </tr>
                      </thead>
                      <tbody className="divide-y divide-red-100">
                          {result.conflicts.map((c, i) => (
                              <tr key={i} className="hover:bg-red-50">
                                  <td className="px-4 py-2">
                                      <span className={`text-xs px-2 py-0.5 rounded font-medium ${c.type === 'VPC' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'}`}>
                                          {c.type}
                                      </span>
                                  </td>
                                  <td className="px-4 py-2 text-slate-600">{c.location}</td>
                                  <td className="px-4 py-2">
                                      <div className="flex flex-col">
                                          <span className="font-medium text-slate-800">{c.name || 'Unnamed'}</span>
                                          <span className="text-xs text-slate-500 font-mono">{c.id}</span>
                                      </div>
                                  </td>
                                  <td className="px-4 py-2 font-mono text-red-600 font-bold">{c.cidr}</td>
                              </tr>
                          ))}
                      </tbody>
                  </table>
              </div>
          )}
        </div>
      )}
    </div>
  );
};
