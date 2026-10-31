import React, { useState } from 'react';
import { X, Ruler, Check } from 'lucide-react';
import { APPAREL_SIZE_CHART, FOOTWEAR_SIZE_CHART } from '../data/fashionData';

interface SizeChartModalProps {
  isOpen: boolean;
  onClose: () => void;
  sizeType: 'apparel' | 'footwear';
  productTitle: string;
}

export const SizeChartModal: React.FC<SizeChartModalProps> = ({
  isOpen,
  onClose,
  sizeType,
  productTitle,
}) => {
  const [unit, setUnit] = useState<'cm' | 'inches'>('cm');

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
      <div className="relative w-full max-w-lg rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
        {/* Modal Header */}
        <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2">
            <Ruler className="w-5 h-5 text-blue-600" />
            <div>
              <h3 className="font-bold text-slate-900 text-sm">
                Standard Indian Size Guide
              </h3>
              <p className="text-[11px] text-slate-500 truncate max-w-xs">{productTitle}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-200"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Unit Selector */}
        <div className="px-5 pt-3 pb-2 flex justify-between items-center text-xs">
          <span className="text-slate-500 font-medium">All measurements in:</span>
          <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50">
            <button
              onClick={() => setUnit('cm')}
              className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
                unit === 'cm' ? 'bg-white shadow-xs text-blue-600' : 'text-slate-500'
              }`}
            >
              Centimeters (cm)
            </button>
            <button
              onClick={() => setUnit('inches')}
              className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
                unit === 'inches' ? 'bg-white shadow-xs text-blue-600' : 'text-slate-500'
              }`}
            >
              Inches (in)
            </button>
          </div>
        </div>

        {/* Sizing Table */}
        <div className="p-5 overflow-x-auto">
          {sizeType === 'apparel' ? (
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                  <th className="p-2.5">Standard Size</th>
                  <th className="p-2.5">Chest / Bust</th>
                  <th className="p-2.5">Waist</th>
                  <th className="p-2.5">Shoulder</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {APPAREL_SIZE_CHART.map((row) => (
                  <tr key={row.size} className="hover:bg-slate-50 font-medium">
                    <td className="p-2.5 font-bold text-blue-600">{row.size}</td>
                    <td className="p-2.5">
                      {unit === 'cm' ? `${row.chestCm} cm` : `${row.chestInches} in`}
                    </td>
                    <td className="p-2.5">
                      {unit === 'cm' ? `${parseInt(row.waistInches) * 2.54 | 0}-${(parseInt(row.waistInches) + 2) * 2.54 | 0} cm` : `${row.waistInches} in`}
                    </td>
                    <td className="p-2.5">{row.shoulderCm} cm</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                  <th className="p-2.5">Indian / UK Size</th>
                  <th className="p-2.5">Euro Size</th>
                  <th className="p-2.5">US Size</th>
                  <th className="p-2.5">Foot Length</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {FOOTWEAR_SIZE_CHART.map((row) => (
                  <tr key={row.indianUkSize} className="hover:bg-slate-50 font-medium">
                    <td className="p-2.5 font-bold text-blue-600">{row.indianUkSize}</td>
                    <td className="p-2.5">{row.euSize}</td>
                    <td className="p-2.5">{row.usSize}</td>
                    <td className="p-2.5 font-semibold text-slate-900">
                      {unit === 'cm' ? `${row.footLengthCm} cm` : `${row.footLengthInches} in`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Measuring Guide Tip */}
        <div className="bg-blue-50/70 p-4 border-t border-blue-100 text-[11px] text-blue-900 flex items-start gap-2.5">
          <Check className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold">Indian Fit Recommendation:</span> If your measurements fall between two sizes, choose the larger size for a relaxed comfortable drape. Footwear sizes strictly follow Indian Standard (BIS / UK sizing).
          </div>
        </div>
      </div>
    </div>
  );
};
