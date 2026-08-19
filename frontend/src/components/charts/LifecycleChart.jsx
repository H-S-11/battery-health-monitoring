import React from 'react';

export default function LifecycleChart({ currentCycle, predictedRul }) {
  const totalPredictedCycles = currentCycle + predictedRul;
  
  // Calculate percentages for the progress bar
  const usedPercentage = (currentCycle / totalPredictedCycles) * 100;
  const remainingPercentage = (predictedRul / totalPredictedCycles) * 100;

  // Determine color based on RUL
  const getRemainingColor = () => {
    if (predictedRul <= 20) return 'bg-red-500';
    if (predictedRul <= 30) return 'bg-amber-500';
    return 'bg-emerald-500';
  };

  return (
    <div className="w-full">
      <div className="flex justify-between text-sm mb-2">
        <span className="font-medium text-slate-700">Cycle {currentCycle}</span>
        <span className="text-slate-500">Est. EOL: {totalPredictedCycles}</span>
      </div>
      
      <div className="h-4 w-full bg-slate-100 rounded-full overflow-hidden flex">
        <div 
          className="h-full bg-slate-800 transition-all duration-1000"
          style={{ width: `${usedPercentage}%` }}
          title={`Used: ${currentCycle} cycles`}
        ></div>
        <div 
          className={`h-full ${getRemainingColor()} transition-all duration-1000 opacity-90`}
          style={{ width: `${remainingPercentage}%` }}
          title={`Remaining: ${predictedRul} cycles`}
        ></div>
      </div>
      
      <div className="mt-4 flex items-center justify-between text-xs text-slate-500">
        <div className="flex items-center">
          <div className="w-3 h-3 bg-slate-800 rounded-sm mr-2"></div>
          Cycles Elapsed
        </div>
        <div className="flex items-center">
          <div className={`w-3 h-3 ${getRemainingColor()} rounded-sm mr-2 opacity-90`}></div>
          Remaining Useful Life ({predictedRul})
        </div>
      </div>
    </div>
  );
}
