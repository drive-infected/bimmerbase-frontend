// app/[lang]/engines/[family]/[engine]/page.js
import RelatedLinks from '@/components/RelatedLinks';
import { getEngineSections } from '@/lib/relatedLinks';
import Script from 'next/script';

export async function generateMetadata({ params }) {
  const { engine, family, lang } = await params;
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://bimmerbase.ru';

  const metaRes = await fetch(
    `${process.env.NEXT_PUBLIC_API_URL}/api/engines?locale=${lang}&filters[slug][$eq]=${engine}&populate=engine_family`,
    { cache: 'no-store' }
  );
  const metaData = await metaRes.json();
  const eng = metaData.data?.[0];

  if (!eng) {
    return { title: lang === 'ru' ? 'Двигатель не найден – BimmerBase' : 'Engine not found – BimmerBase' };
  }

  const title = `${lang === 'ru' ? 'Двигатель' : 'Engine'} ${eng.title} – ${eng.engine_family?.title || ''} – BimmerBase`;
  const description = `${eng.title} (${eng.engine_family?.title || ''}) – ${eng.displacement_cc} cc. ${lang === 'ru' ? 'Характеристики, обслуживание, применяемость.' : 'Specifications, maintenance, applications.'}`.substring(0, 160);

  return {
    title,
    description,
    alternates: {
      canonical: `${siteUrl}/${lang}/engines/${eng.engine_family?.slug}/${eng.slug}`,
      languages: {
        en: `${siteUrl}/en/engines/${eng.engine_family?.slug}/${eng.slug}`,
        ru: `${siteUrl}/ru/engines/${eng.engine_family?.slug}/${eng.slug}`,
      },
    },
    openGraph: {
      title,
      description,
      url: `${siteUrl}/${lang}/engines/${eng.engine_family?.slug}/${eng.slug}`,
      siteName: 'BimmerBase',
      type: 'website',
      images: [`${siteUrl}/images/og-default.jpg`],
    },
  };
}

export default async function EnginePage({ params }) {
  const { engine: engineSlug, family: familySlug, lang } = await params;

  const searchParams = new URLSearchParams();
  searchParams.set('locale', lang);
  searchParams.set('filters[slug][$eq]', engineSlug);
  searchParams.set('populate[engine_family]', 'true');
  searchParams.set('populate[articles]', 'true');
  searchParams.set('populate[special_versions]', 'true');
  searchParams.set('populate[engine_versions][populate][model_codes][populate]', '*');

  const url = `${process.env.NEXT_PUBLIC_API_URL}/api/engines?${searchParams.toString()}`;

  let engine;
  try {
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    engine = data.data?.[0];
  } catch (err) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-10">
        <h1 className="text-2xl font-bold text-red-600">
          {lang === 'ru' ? 'Ошибка загрузки данных' : 'Data loading error'}
        </h1>
        <p className="mt-2 text-gray-700">{err.message}</p>
      </div>
    );
  }

  if (!engine) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-10">
        <a href={`/${lang}/engines/${familySlug}`} className="text-blue-700 no-underline">
          ← {lang === 'ru' ? 'К семейству' : 'Back to family'}
        </a>
        <h1 className="text-2xl font-bold mt-4">
          {lang === 'ru' ? 'Двигатель не найден' : 'Engine not found'}
        </h1>
      </div>
    );
  }

  // Собираем model_codes из всех версий
  const modelCodes = [];
  (engine.engine_versions || []).forEach(version => {
    (version.model_codes || []).forEach(mc => {
      modelCodes.push(mc);
    });
  });

  // Группировка по сериям и поколениям
  const seriesMap = new Map();
  modelCodes.forEach(mc => {
    if (!mc.generation || !mc.generation.series) return;
    const gen = mc.generation;
    const series = gen.series;
    if (!seriesMap.has(series.slug)) {
      seriesMap.set(series.slug, {
        title: series.title,
        slug: series.slug,
        generations: new Map(),
      });
    }
    const seriesEntry = seriesMap.get(series.slug);
    if (!seriesEntry.generations.has(gen.slug)) {
      seriesEntry.generations.set(gen.slug, {
        title: gen.title,
        slug: gen.slug,
        modelCodes: [],
      });
    }
    seriesEntry.generations.get(gen.slug).modelCodes.push(mc);
  });

  const family = engine.engine_family;
  const relatedSections = getEngineSections(engine, lang);
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://bimmerbase.ru';

  const engineSchema = {
    '@context': 'https://schema.org',
    '@type': 'EngineSpecification',
    name: engine.title,
    engineDisplacement: `${engine.displacement_cc} cc`,
    fuelType: family?.fuel_type,
    manufacturer: { '@type': 'Brand', name: 'BMW' },
    ...(family && { model: family.title }),
  };

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: lang === 'ru' ? 'Двигатели' : 'Engines',
        item: `${siteUrl}/${lang}/engines`,
      },
      family && {
        '@type': 'ListItem',
        position: 2,
        name: family.title,
        item: `${siteUrl}/${lang}/engines/${family.slug}`,
      },
      {
        '@type': 'ListItem',
        position: family ? 3 : 2,
        name: engine.title,
      },
    ].filter(Boolean),
  };

  const versions = engine.engine_versions || [];
  const hasVersions = versions.length > 0;

  return (
    <>
      <div className="max-w-5xl mx-auto px-4 py-10">
        <nav className="text-sm text-gray-500 mb-4" aria-label="Breadcrumb">
          <a href={`/${lang}/engines`} className="text-blue-700 no-underline hover:underline">
            {lang === 'ru' ? 'Двигатели' : 'Engines'}
          </a>
          {family && (
            <>
              <span className="mx-2">/</span>
              <a href={`/${lang}/engines/${family.slug}`} className="text-blue-700 no-underline hover:underline">
                {family.title}
              </a>
            </>
          )}
          <span className="mx-2">/</span>
          <span className="text-gray-700">{engine.title}</span>
        </nav>

        <h1 className="text-4xl font-bold mt-2">
          {lang === 'ru' ? 'Двигатель' : 'Engine'}{' '}
          <span className="text-[#0066B1]">{engine.title}</span>
        </h1>
        {family && (
          <p className="text-gray-600 mt-2 text-lg">
            {lang === 'ru' ? 'Семейство' : 'Family'}: {family.title} • {family.cylinder_count} cyl
          </p>
        )}

        {/* Характеристики и версии */}
        <div className="mt-8">
          <h2 className="section-title">
            {lang === 'ru' ? 'Характеристики и версии' : 'Specifications & Versions'}
          </h2>
          {hasVersions ? (
            <>
              <p className="text-sm text-gray-500 mt-1 mb-4">
                {lang === 'ru'
                  ? 'У этого двигателя существует несколько версий'
                  : 'This engine has multiple versions'}
              </p>
              <VersionsTable versions={versions} lang={lang} />
            </>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 mt-4">
              {engine.displacement_cc && <SpecItem label={lang === 'ru' ? 'Объём' : 'Displacement'} value={`${engine.displacement_cc} cc`} />}
              {engine.bore_mm && <SpecItem label={lang === 'ru' ? 'Диаметр × Ход' : 'Bore × Stroke'} value={`${engine.bore_mm} x ${engine.stroke_mm}`} />}
              {engine.firing_order && <SpecItem label={lang === 'ru' ? 'Порядок зажигания' : 'Firing order'} value={engine.firing_order} />}
              {engine.engine_mass_kg && <SpecItem label={lang === 'ru' ? 'Масса' : 'Mass'} value={`${engine.engine_mass_kg} kg`} />}
              {engine.oil_capacity && <SpecItem label={lang === 'ru' ? 'Объём масла' : 'Oil capacity'} value={`${engine.oil_capacity} L`} />}
              {engine.coolant_capacity && <SpecItem label={lang === 'ru' ? 'Объём ОЖ' : 'Coolant capacity'} value={`${engine.coolant_capacity} L`} />}
            </div>
          )}
        </div>

        {/* Применяемость */}
        {seriesMap.size > 0 ? (
          <div className="mt-10">
            <h2 className="section-title">{lang === 'ru' ? 'Применяемость' : 'Applications'}</h2>
            <div className="space-y-8">
              {Array.from(seriesMap.values()).map(series => (
                <div key={series.slug}>
                  <h3 className="text-xl font-semibold text-gray-800 mb-3">
                    <a href={`/${lang}/models/${series.slug}`} className="text-blue-700 hover:underline">
                      {series.title}
                    </a>
                  </h3>
                  {Array.from(series.generations.values()).map(gen => (
                    <div key={gen.slug} className="mb-4">
                      <h4 className="text-lg font-medium text-gray-700 mb-2">
                        <a href={`/${lang}/models/${series.slug}/${gen.slug}`} className="text-blue-600 hover:underline">
                          {gen.title}
                        </a>
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {gen.modelCodes.map(mc => (
                          <div key={mc.id} className="card !p-3">
                            <span className="font-semibold text-sm">{mc.code}</span>
                            <div className="text-xs text-gray-500 mt-1 space-y-0.5">
                              {mc.body && <div>{mc.body.title}</div>}
                              {mc.drivetrain && <div>{mc.drivetrain}</div>}
                              {mc.market && <div>{mc.market.title}</div>}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="mt-10">
            <h2 className="section-title">{lang === 'ru' ? 'Применяемость' : 'Applications'}</h2>
            <p className="text-gray-400 text-sm">
              {lang === 'ru' ? 'Нет данных о применяемости.' : 'No application data.'}
            </p>
          </div>
        )}

        <RelatedLinks sections={relatedSections} lang={lang} />
      </div>

      <Script
        id="schema-engine"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(engineSchema) }}
      />
      <Script
        id="schema-breadcrumbs-engine"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
    </>
  );
}

function VersionsTable({ versions, lang }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-gray-200 shadow-sm mt-4">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-gray-50 border-b">
            <th className="text-left p-3 font-medium text-gray-600">{lang === 'ru' ? 'Версия' : 'Version'}</th>
            <th className="text-left p-3 font-medium text-gray-600">{lang === 'ru' ? 'Мощность' : 'Power'}</th>
            <th className="text-left p-3 font-medium text-gray-600">{lang === 'ru' ? 'Крутящий момент' : 'Torque'}</th>
            <th className="text-left p-3 font-medium text-gray-600">{lang === 'ru' ? 'Обороты макс. мощности' : 'Power RPM'}</th>
            <th className="text-left p-3 font-medium text-gray-600">{lang === 'ru' ? 'Обороты макс. крутящего' : 'Torque RPM'}</th>
            <th className="text-left p-3 font-medium text-gray-600">{lang === 'ru' ? 'Степень сжатия' : 'Compression'}</th>
            <th className="text-left p-3 font-medium text-gray-600">{lang === 'ru' ? 'Система питания' : 'Fuel system'}</th>
            <th className="text-left p-3 font-medium text-gray-600">{lang === 'ru' ? 'ЭБУ' : 'ECU'}</th>
            <th className="text-left p-3 font-medium text-gray-600">{lang === 'ru' ? 'Рынок' : 'Market'}</th>
            <th className="text-left p-3 font-medium text-gray-600">{lang === 'ru' ? 'Период' : 'Period'}</th>
          </tr>
        </thead>
        <tbody className="bg-white">
          {versions.map(ver => (
            <tr key={ver.id} className="border-b last:border-none hover:bg-gray-50 transition-colors">
              <td className="p-3 text-gray-700">{ver.title}</td>
              <td className="p-3 text-gray-700">{ver.power_hp} hp</td>
              <td className="p-3 text-gray-700">{ver.torque_nm} Nm</td>
              <td className="p-3 text-gray-700">{ver.power_rpm || '—'}</td>
              <td className="p-3 text-gray-700">{ver.torque_rpm || '—'}</td>
              <td className="p-3 text-gray-700">{ver.compression_ratio || '—'}</td>
              <td className="p-3 text-gray-700">{ver.fuel_system || '—'}</td>
              <td className="p-3 text-gray-700">{ver.ecu_code || '—'}</td>
              <td className="p-3 text-gray-700">{ver.market || '—'}</td>
              <td className="p-3 text-gray-700">{ver.production_start && `${ver.production_start.substring(0,4)}–${ver.production_end?.substring(0,4)}`}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function SpecItem({ label, value }) {
  return (
    <div className="card !p-3">
      <span className="text-xs text-gray-500">{label}</span>
      <br />
      <span className="text-sm font-semibold">{value}</span>
    </div>
  );
}