// app/[lang]/models/[series]/[generation]/tabs.js
'use client';

import { useState } from 'react';

function formatDate(dateString) {
  if (!dateString) return '...';
  const d = new Date(dateString);
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return `${month}.${year}`;
}

function renderRichText(blocks) {
  if (!blocks || !Array.isArray(blocks)) return '';
  return blocks.map((block) => {
    if (block.type === 'paragraph') {
      const text = block.children?.map((c) => {
        let content = c.text || '';
        if (c.bold) content = `<strong>${content}</strong>`;
        if (c.italic) content = `<em>${content}</em>`;
        return content;
      }).join('');
      return text ? `<p>${text}</p>` : '';
    }
    if (block.type === 'heading') {
      const level = block.level || 2;
      const text = block.children?.map((c) => c.text).join('');
      return `<h${level}>${text}</h${level}>`;
    }
    if (block.type === 'list') {
      const tag = block.format === 'ordered' ? 'ol' : 'ul';
      const items = renderListItems(block.children);
      return `<${tag}>${items}</${tag}>`;
    }
    return '';
  }).join('');
}

function renderListItems(children) {
  if (!children || !Array.isArray(children)) return '';
  return children.map((child) => {
    if (child.type === 'list-item') {
      const text = child.children?.filter((c) => c.type === 'text')?.map((c) => c.text || '').join('') || '';
      return `<li>${text}</li>`;
    }
    if (child.type === 'list') {
      const tag = child.format === 'ordered' ? 'ol' : 'ul';
      return `<${tag}>${renderListItems(child.children)}</${tag}>`;
    }
    return '';
  }).join('');
}

function translateFuelType(type, lang) {
  if (lang === 'ru') {
    if (type === 'Petrol') return 'Бензин';
    if (type === 'Diesel') return 'Дизель';
  }
  return type;
}

export default function Tabs({ lang, gen, engines, modifications, specialVersions, modelCodes }) {
  const [activeTab, setActiveTab] = useState('main');

  const familyMap = {};
  engines.forEach((engine) => {
    const fam = engine.engine_family;
    if (fam && !familyMap[fam.slug]) {
      familyMap[fam.slug] = fam;
    }
  });
  const families = Object.values(familyMap).sort((a, b) => (a.title || '').localeCompare(b.title || ''));

  const groupedFamilies = {};
  families.forEach((family) => {
    const fuel = family.fuel_type;
    const configurations = lang === 'ru'
      ? { inline: 'Рядный', v: 'V', flat: 'Оппозитный' }
      : { inline: 'Inline', v: 'V', flat: 'Flat' };
    const config = [configurations[family.configuration], family.cylinder_count].filter(Boolean).join(' ');
    if (!groupedFamilies[fuel]) groupedFamilies[fuel] = {};
    if (!groupedFamilies[fuel][config]) groupedFamilies[fuel][config] = [];
    groupedFamilies[fuel][config].push(family);
  });

  const tabs = [
    { key: 'main', ru: 'Главное', en: 'Main' },
    { key: 'lci', ru: 'LCI', en: 'LCI' },
    { key: 'engines', ru: 'Двигатели', en: 'Engines' },
    { key: 'modifications', ru: 'Модификации', en: 'Modifications' },
    ...(modelCodes.length > 0
      ? [{ key: 'codes', ru: 'Коды моделей', en: 'Model Codes' }]
      : []),
  ];

  return (
    <div className="mt-8">
      <div className="flex gap-2 border-b border-gray-200 pb-3 mb-6 overflow-x-auto max-w-full">
        {tabs.map((tab) => (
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

      {/* Вкладка: Главное */}
      {activeTab === 'main' && (
        <>
          {gen.general_info ? (
            <div className="rich-text">
              <div dangerouslySetInnerHTML={{ __html: renderRichText(gen.general_info) }} />
            </div>
          ) : (
            <p className="text-gray-400 text-sm">
              {lang === 'ru' ? 'Нет общей информации.' : 'No general info.'}
            </p>
          )}
        </>
      )}

      {/* Вкладка: LCI */}
      {activeTab === 'lci' && (
        <>
          {gen.lci_info ? (
            <div className="rich-text">
              <div dangerouslySetInnerHTML={{ __html: renderRichText(gen.lci_info) }} />
            </div>
          ) : (
            <p className="text-gray-400 text-sm">
              {lang === 'ru' ? 'Нет информации об обновлениях.' : 'No LCI info.'}
            </p>
          )}
        </>
      )}

      {/* Вкладка: Двигатели */}
      {activeTab === 'engines' && (
        <div className="space-y-8">
          {Object.keys(groupedFamilies).length === 0 && (
            <p className="text-gray-400 text-sm">{lang === 'ru' ? 'Нет данных о двигателях.' : 'No engine data.'}</p>
          )}
          {Object.entries(groupedFamilies)
            .sort(([a], [b]) => {
              if (a === 'petrol') return -1;
              if (b === 'petrol') return 1;
              return 0;
            })
            .map(([fuel, configs]) => (
              <div key={fuel}>
                <h2 className="section-title mb-4">
                  {fuel === 'petrol'
                    ? lang === 'ru' ? 'Бензиновые' : 'Petrol'
                    : lang === 'ru' ? 'Дизельные' : 'Diesel'}
                </h2>
                {Object.entries(configs).map(([config, familiesInConfig]) => (
                  <div key={config} className="mb-6">
                    <h3 className="text-lg font-medium text-gray-700 mb-2">{config}</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {familiesInConfig.map((family) => (
                        <a key={family.slug} href={`/${lang}/engines/${family.slug}`} className="card-link">
                          <span className="card-title">{family.title}</span>
                          <div className="card-text mt-2 space-y-1">
                            <div>
                              {family.cylinder_count} cyl •{' '}
                              {family.layout === 'longitudinal'
                                ? lang === 'ru' ? 'Продольное' : 'Longitudinal'
                                : lang === 'ru' ? 'Поперечное' : 'Transverse'}
                            </div>
                            <div className="text-xs text-gray-400">
                              {family.production_start?.substring(0, 4)}–{family.production_end?.substring(0, 4)}
                            </div>
                          </div>
                        </a>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ))}
        </div>
      )}

      {/* Вкладка: Модификации */}
      {activeTab === 'modifications' && (
        <div className="space-y-10">
          {modifications.length > 0 && (
            <div>
              <h2 className="section-title">{lang === 'ru' ? 'Модификации' : 'Modifications'}</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {modifications.map((mod) => (
                  <div key={mod.id} className="card">
                    <div className="flex justify-between items-start gap-2">
                      <span className="card-title !mb-0">{mod.title}</span>
                      {mod.lci && (
                        <span className={`card-badge ${mod.lci === 'LCI' ? 'card-badge-green' : 'card-badge-gray'}`}>
                          {mod.lci === 'LCI' ? 'LCI' : 'Pre-LCI'}
                        </span>
                      )}
                    </div>
                    <div className="card-text mt-2 space-y-1">
                      <div>{translateFuelType(mod.fuel_type, lang)}</div>
                      {mod.displacement && <div>{mod.displacement} cc</div>}
                      {mod.acceleration_0_100 && <div>0–100: {mod.acceleration_0_100} s</div>}
                      {mod.max_speed && <div>{lang === 'ru' ? 'Макс. скорость' : 'Max speed'}: {mod.max_speed} km/h</div>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {specialVersions.length > 0 && (
            <div>
              <h2 className="section-title">{lang === 'ru' ? 'Спецверсии' : 'Special Versions'}</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {specialVersions.map((sv) => (
                  <a key={sv.id} href={`/${lang}/special-versions/${sv.special_version_category?.slug || 'other'}/${sv.slug}`} className="card-link">
                    <span className="card-title">{sv.title}</span>
                    {sv.engine && (
                      <div className="card-text mt-2 space-y-1">
                        <div>{sv.engine.title}{sv.power_hp && ` • ${sv.power_hp} hp`}</div>
                      </div>
                    )}
                    <div className="card-text text-xs mt-1">
                      {sv.production_start?.substring(0, 4)}–{sv.production_end?.substring(0, 4)}
                      {sv.production_count && ` • ${sv.production_count} ${lang === 'ru' ? 'шт.' : 'units'}`}
                    </div>
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Вкладка: Коды моделей */}
      {activeTab === 'codes' && (
        modelCodes.length > 0 ? (
          <div className="overflow-x-auto rounded-xl border border-gray-200 shadow-sm">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b">
                  <th className="text-left p-3 font-medium text-gray-600">{lang === 'ru' ? 'Код' : 'Code'}</th>
                  <th className="text-left p-3 font-medium text-gray-600">{lang === 'ru' ? 'Период выпуска' : 'Production period'}</th>
                  <th className="text-left p-3 font-medium text-gray-600">{lang === 'ru' ? 'Модель' : 'Model'}</th>
                  <th className="text-left p-3 font-medium text-gray-600">{lang === 'ru' ? 'Кузов' : 'Body'}</th>
                  <th className="text-left p-3 font-medium text-gray-600">{lang === 'ru' ? 'Двигатель' : 'Engine'}</th>
                  <th className="text-left p-3 font-medium text-gray-600">{lang === 'ru' ? 'Мощность' : 'Power'}</th>
                  <th className="text-left p-3 font-medium text-gray-600">{lang === 'ru' ? 'Привод' : 'Drivetrain'}</th>
                  <th className="text-left p-3 font-medium text-gray-600">{lang === 'ru' ? 'Руль' : 'Steering'}</th>
                  <th className="text-left p-3 font-medium text-gray-600">{lang === 'ru' ? 'Регион' : 'Region'}</th>
                </tr>
              </thead>
              <tbody className="bg-white">
                {modelCodes.map((mc) => (
                  <tr key={mc.id} className="border-b last:border-none hover:bg-gray-50 transition-colors">
                    <td className="p-3 font-mono font-semibold text-gray-800">{mc.code || '—'}</td>
                    <td className="p-3 text-gray-600">
                      {mc.production_start
                        ? `${formatDate(mc.production_start)} – ${formatDate(mc.production_end)}`
                        : '—'}
                    </td>
                    <td className="p-3 text-gray-700">{mc.modification?.title || '—'}</td>
                    <td className="p-3 text-gray-700">
                      {mc.body?.title
                        ? (lang === 'ru'
                            ? { Sedan: 'Седан', Touring: 'Универсал', Coupe: 'Купе', Cabriolet: 'Кабриолет', Compact: 'Компакт', Hatchback: 'Хэтчбек', 'Long wheelbase': 'Лонг' }[mc.body.title] || mc.body.title
                            : mc.body.title)
                        : '—'}
                    </td>
                    <td className="p-3 text-gray-700">{mc.engine_versions?.map(v => v.engine?.title || '—').join(' / ') || '—'}</td>
                    <td className="p-3 text-gray-700">{mc.engine_versions?.map(v => v.power_hp ? `${v.power_hp} hp` : '—').join(' / ') || '—'}</td>
                    <td className="p-3 text-gray-700">
                      {mc.drivetrain
                        ? (lang === 'ru'
                            ? { RWD: 'Задний', FWD: 'Передний', AWD: 'Полный' }[mc.drivetrain] || mc.drivetrain
                            : mc.drivetrain)
                        : '—'}
                    </td>
                    <td className="p-3 text-gray-700">
                      {mc.steering
                        ? (lang === 'ru'
                            ? { 'LHD': 'Левый', 'RHD': 'Правый' }[mc.steering] || mc.steering
                            : mc.steering)
                        : '—'}
                    </td>
                    <td className="p-3 text-gray-700">
                      {mc.market?.title
                        ? (lang === 'ru'
                            ? {
                                Russia: 'Россия', Germany: 'Германия', Europe: 'Европа', USA: 'США', Japan: 'Япония',
                                Egypt: 'Египет', Malaysia: 'Малайзия', Indonesia: 'Индонезия', Thailand: 'Таиланд',
                                Philippines: 'Филиппины', Vietnam: 'Вьетнам', Mexico: 'Мексика',
                              }[mc.market.title] || mc.market.title
                            : mc.market.title)
                        : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null
      )}
    </div>
  );
}