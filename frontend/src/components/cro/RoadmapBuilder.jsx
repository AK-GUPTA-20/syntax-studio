import React, { useState } from 'react';
import { Plus, Check, ChevronRight, Layers, CreditCard, Shield, Database, Smartphone, Globe } from 'lucide-react';
import { Link } from 'react-router-dom';

const FEATURES = [
  { id: 'auth', name: 'User Authentication', icon: Shield, time: '+1 week', cost: '$$' },
  { id: 'payments', name: 'Stripe Payments', icon: CreditCard, time: '+1 week', cost: '$$$' },
  { id: 'db', name: 'Custom Database', icon: Database, time: '+2 weeks', cost: '$$$' },
  { id: 'mobile', name: 'Responsive Mobile UI', icon: Smartphone, time: 'Included', cost: 'Free' },
  { id: 'admin', name: 'Admin Dashboard', icon: Layers, time: '+1.5 weeks', cost: '$$' },
  { id: 'seo', name: 'SEO Optimization', icon: Globe, time: '+3 days', cost: '$' }
];

export default function RoadmapBuilder() {
  const [selectedFeatures, setSelectedFeatures] = useState(['mobile']);

  const toggleFeature = (id) => {
    if (id === 'mobile') return; // Always included
    setSelectedFeatures(prev => 
      prev.includes(id) ? prev.filter(f => f !== id) : [...prev, id]
    );
  };

  const getEstimatedWeeks = () => {
    let weeks = 2; // base
    if (selectedFeatures.includes('auth')) weeks += 1;
    if (selectedFeatures.includes('payments')) weeks += 1;
    if (selectedFeatures.includes('db')) weeks += 2;
    if (selectedFeatures.includes('admin')) weeks += 1.5;
    if (selectedFeatures.includes('seo')) weeks += 0.5;
    return weeks;
  };

  return (
    <div className="bg-surface border border-border rounded-2xl p-6 sm:p-10 shadow-xl">
      <div className="text-center max-w-2xl mx-auto mb-10">
        <h3 className="text-2xl sm:text-3xl font-display font-bold text-text mb-3">
          Build Your Project Roadmap
        </h3>
        <p className="text-sm text-muted font-sans">
          Select the core features you need. We'll instantly generate a rough timeline estimate and a custom roadmap for your MVP.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Feature Selector */}
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {FEATURES.map(feature => {
            const Icon = feature.icon;
            const isSelected = selectedFeatures.includes(feature.id);
            const isLocked = feature.id === 'mobile';
            return (
              <button
                key={feature.id}
                onClick={() => toggleFeature(feature.id)}
                className={`flex items-center justify-between p-4 rounded-xl border text-left transition-all ${
                  isSelected 
                    ? 'bg-amber/10 border-amber/40 shadow-glow-amber text-amber' 
                    : 'bg-surface2 border-border hover:border-amber/30 text-text'
                } ${isLocked ? 'cursor-default opacity-80' : 'cursor-pointer active:scale-[0.98]'}`}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${isSelected ? 'bg-amber text-ink' : 'bg-surface border border-border text-muted'}`}>
                    <Icon size={16} />
                  </div>
                  <div>
                    <div className="text-sm font-bold">{feature.name}</div>
                    <div className="text-[10px] font-mono text-muted/80">{feature.time}</div>
                  </div>
                </div>
                <div className="w-5 h-5 rounded-full border border-current flex items-center justify-center">
                  {isSelected && <Check size={12} />}
                  {isLocked && !isSelected && <Check size={12} />}
                </div>
              </button>
            );
          })}
        </div>

        {/* Timeline Result */}
        <div className="lg:col-span-5 flex flex-col h-full">
          <div className="flex-1 bg-surface2/50 border border-border rounded-xl p-6 flex flex-col justify-center">
            <h4 className="text-xs font-mono text-muted uppercase tracking-wider mb-6 text-center">
              Estimated Timeline
            </h4>
            
            <div className="text-center mb-8">
              <div className="text-5xl font-display font-bold text-text mb-2 flex items-baseline justify-center gap-2">
                ~{getEstimatedWeeks()} <span className="text-xl text-muted font-mono font-normal">Weeks</span>
              </div>
              <p className="text-xs text-muted/70 font-sans">For an MVP grade delivery</p>
            </div>

            <div className="space-y-4 mb-8">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted">Selected Features:</span>
                <span className="font-mono text-text">{selectedFeatures.length} / {FEATURES.length}</span>
              </div>
              <div className="h-2 bg-surface border border-border rounded-full overflow-hidden">
                <div 
                  className="h-full bg-amber transition-all duration-500 ease-out" 
                  style={{ width: `${(selectedFeatures.length / FEATURES.length) * 100}%` }}
                />
              </div>
            </div>

            <Link
              to="/contact"
              className="w-full bg-text text-ink font-mono font-bold text-sm py-3.5 rounded-lg hover:bg-text/90 transition-all flex items-center justify-center gap-2"
            >
              Lock in this Roadmap <ChevronRight size={16} />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
