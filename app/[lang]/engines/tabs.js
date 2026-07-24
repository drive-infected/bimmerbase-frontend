'use client';

import { useState } from 'react';
import OptimizedImage from '@/components/OptimizedImage';

export default function EngineTabs({ lang, petrolFamilies, dieselFamilies }) {
  const [tab, setTab] = useState('petrol');
  const families = tab === 'petrol' ? petrolFamilies : dieselFamilies;

  const grouped = {};
  families.forEach(family => {
    const config = family.configuration === 'inline'
      ? (lang === 'ru' ? 'Рядный' : 'Inline') + ' ' + family.cylinder_count
      : family.configuration === 'v'
      ? `V${family.cylinder_count}`
      : family.configuration + family.cylinder_count;
    if (!grouped[config]) grouped[config] = [];
    grouped[config].push(family);
  });

  return (
    <div className="mt-8">
      <div className="flex gap-2 border-b border-gray-200 pb-3 mb-6 overflow-x-auto max-w-full">
        <button onClick={() => setTab('petrol')}
          className={`px-5 py-2.5 rounded-full text-sm font-medium transition-colors duration-200 whitespace-nowrap ${
            tab === 'petrol' ? 'bg-[#0066B1] text-white shadow-sm' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
          }`}>
          {lang === 'ru' ? 'Бензиновые' : 'Petrol'} ({petrolFamilies.length})
        </button>
        <button onClick={() => setTab('diesel')}
          className={`px-5 py-2.5 rounded-full text-sm font-medium transition-colors duration-200 whitespace-nowrap ${
            tab === 'diesel' ? 'bg-[#0066B1] text-white shadow-sm' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
          }`}>
          {lang === 'ru' ? 'Дизельные' : 'Diesel'} ({dieselFamilies.length})
        </button>
      </div>

      {Object.entries(grouped).map(([config, familiesInGroup]) => (
        <div key={config} className="mb-10">
          <h2 className="text-lg font-semibold text-gray-700 mb-4">{config}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {familiesInGroup.map(family => (
              <a key={family.id} href={`/${lang}/engines/${family.slug}`} className="card-link flex flex-col overflow-hidden group !p-0">
                <div className="h-56 relative flex-shrink-0">
                  {family.image?.url ? (
                    <OptimizedImage
                      image={family.image}
                      alt={family.title}
                      fill
                      className="object-cover transition-transform duration-300 group-hover:scale-105"
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-gray-100 text-gray-400">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.066 2.573c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.573 1.066c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.066-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                      </svg>
                    </div>
                  )}
                </div>
                <div className="px-4 pb-4 pt-3 flex flex-col flex-1">
                  <span className="card-title text-lg">{family.title}</span>
                  <div className="mt-auto text-xs text-gray-400 pt-2">
                    {family.production_start?.substring(0, 4)}–{family.production_end?.substring(0, 4)}
                  </div>
                </div>
              </a>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}