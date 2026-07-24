'use client';

import { useState } from 'react';

export default function FamilyTabs({ lang, descriptionHtml, technicalUpdateHtml, engines, familySlug }) {
  const tabs = [
    { key: 'main', ru: 'Главное', en: 'Main' },
    { key: 'modifications', ru: 'Модификации', en: 'Modifications' },
    { key: 'applications', ru: 'Применяемость', en: 'Applications' },
  ];
  const [activeTab, setActiveTab] = useState('main');

  return (
    <div className="mt-8">
      <div className="flex gap-2 border-b border-gray-200 pb-3 mb-6 overflow-x-auto max-w-full">
        {tabs.map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`px-5 py-2.5 rounded-full text-sm font-medium transition-colors duration-200 whitespace-nowrap ${
              activeTab === tab.key
                ? 'bg-[#0066B1] text-white shadow-sm'
                : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
            }`}
          >
            {lang === 'ru' ? tab.ru : tab.en}
          </button>
        ))}
      </div>

      {activeTab === 'main' && (
        <div className="space-y-6">
          {descriptionHtml ? (
            <div className="rich-text">
              <div dangerouslySetInnerHTML={{ __html: descriptionHtml }} />
            </div>
          ) : (
            <p className="text-gray-400 text-sm">
              {lang === 'ru' ? 'Нет описания.' : 'No description.'}
            </p>
          )}
          {technicalUpdateHtml && (
            <div className="rich-text">
              <h2 className="section-title">TU</h2>
              <div dangerouslySetInnerHTML={{ __html: technicalUpdateHtml }} />
            </div>
          )}
        </div>
      )}

      {activeTab === 'modifications' && (
        <div className="space-y-8">
          {engines.map(engine => (
            <div key={engine.id} className="border border-gray-200 rounded-xl overflow-hidden">
              <div className="bg-gray-50 p-4">
                <a href={`/${lang}/engines/${familySlug}/${engine.slug}`} className="text-lg font-semibold text-blue-700 hover:underline">
                  {engine.title}
                </a>
                <div className="text-sm text-gray-600 mt-1">
                  {engine.displacement_cc} cc • {engine.engine_mass_kg} kg
                </div>
              </div>
              {engine.engine_versions && engine.engine_versions.length > 0 && (
                <div className="p-4 space-y-3">
                  {engine.engine_versions.map(ver => (
                    <div key={ver.id} className="flex flex-wrap gap-4 text-sm border-b last:border-none pb-2 last:pb-0">
                      <span className="font-medium">{ver.title}</span>
                      <span className="text-gray-500">{ver.power_hp} hp • {ver.torque_nm} Nm</span>
                      <span className="text-gray-500">{ver.market || ''}</span>
                      <span className="text-gray-500">{ver.production_start?.substring(0,4)}–{ver.production_end?.substring(0,4)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {activeTab === 'applications' && (
        <p className="text-gray-400 text-sm">
          {lang === 'ru' ? 'Нет данных о применяемости.' : 'No application data.'}
        </p>
      )}
    </div>
  );
}