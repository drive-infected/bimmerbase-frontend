// app/[lang]/engines/[family]/page.js
import RelatedLinks from '@/components/RelatedLinks';
import Script from 'next/script';
import OptimizedImage from '@/components/OptimizedImage';
import FamilyTabs from './tabs';

function blocksToText(blocks) {
  if (!blocks || !Array.isArray(blocks)) return '';
  return blocks
    .flatMap(block => {
      if (block.children) {
        return block.children.map(child => child.text || '').join('');
      }
      return '';
    })
    .join(' ')
    .trim();
}

export async function generateMetadata({ params }) {
  const { family, lang } = await params;
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://bimmerbase.ru';

  const metaRes = await fetch(
    `${process.env.NEXT_PUBLIC_API_URL}/api/engine-families?locale=${lang}&filters[slug][$eq]=${family}&populate[engines]=true`,
    { cache: 'no-store' }
  );
  const metaData = await metaRes.json();
  const fam = metaData.data?.[0];

  if (!fam) {
    return { title: lang === 'ru' ? 'Двигатель не найден – BimmerBase' : 'Engine not found – BimmerBase' };
  }

  const title = `${fam.title} – ${lang === 'ru' ? 'двигатель BMW' : 'BMW engine'} – BimmerBase`;
  const descriptionText = blocksToText(fam.description).substring(0, 160) || `${fam.title} – ${lang === 'ru' ? 'двигатель BMW' : 'BMW engine'}`;

  return {
    title,
    description: descriptionText,
    alternates: {
      canonical: `${siteUrl}/${lang}/engines/${fam.slug}`,
      languages: {
        en: `${siteUrl}/en/engines/${fam.slug}`,
        ru: `${siteUrl}/ru/engines/${fam.slug}`,
      },
    },
    openGraph: {
      title,
      description: descriptionText,
      url: `${siteUrl}/${lang}/engines/${fam.slug}`,
      siteName: 'BimmerBase',
      type: 'website',
      images: [`${siteUrl}/images/og-default.jpg`],
    },
  };
}

export default async function EngineFamilyPage({ params }) {
  const { family, lang } = await params;

  const famSearchParams = new URLSearchParams();
  famSearchParams.set('locale', lang);
  famSearchParams.set('filters[slug][$eq]', family);
  famSearchParams.set('populate[engines][populate][engine_versions]', 'true'); // достаточно версий
  famSearchParams.set('populate[articles]', 'true');
  famSearchParams.set('populate[image]', 'true');
  famSearchParams.set('populate[predecessor]', 'true');
  famSearchParams.set('populate[successor]', 'true');

  const famRes = await fetch(
    `${process.env.NEXT_PUBLIC_API_URL}/api/engine-families?${famSearchParams.toString()}`,
    { cache: 'no-store' }
  );
  const famData = await famRes.json();
  const fam = famData.data?.[0];

  if (!fam) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-10">
        <a href={`/${lang}/engines`} className="text-blue-700 no-underline">
          ← {lang === 'ru' ? 'Двигатели' : 'Engines'}
        </a>
        <h1 className="text-2xl mt-4">
          {lang === 'ru' ? 'Двигатель не найден' : 'Engine not found'}
        </h1>
      </div>
    );
  }

  // Применяемость пока не загружаем, будет позже
  const engines = (fam.engines || []).sort((a, b) => {
    if (a.displacement_cc !== b.displacement_cc) return (a.displacement_cc || 0) - (b.displacement_cc || 0);
    return (a.title || '').localeCompare(b.title || '');
  });

  const articles = (fam.articles || []).filter((a) => a.locale === lang);

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://bimmerbase.ru';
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
      {
        '@type': 'ListItem',
        position: 2,
        name: fam.title,
      },
    ],
  };

  const engineDescription = blocksToText(fam.description).substring(0, 500) || `${fam.title} engine`;
  const engineSchema = {
    '@context': 'https://schema.org',
    '@type': 'EngineSpecification',
    name: fam.title,
    description: engineDescription,
    fuelType: fam.fuel_type,
    engineDisplacement: fam.cylinder_count ? `${fam.cylinder_count} cyl` : undefined,
    ...(fam.predecessor && { predecessorOf: { '@type': 'EngineSpecification', name: fam.predecessor.title } }),
    ...(fam.successor && { successorOf: { '@type': 'EngineSpecification', name: fam.successor.title } }),
  };

  const featuresHtml = fam.features ? renderRichText(fam.features) : null;
  const descriptionHtml = fam.description ? renderRichText(fam.description) : null;
  const tuHtml = fam.technical_update ? renderRichText(fam.technical_update) : null;

  return (
    <>
      <div className="max-w-5xl mx-auto px-4 py-10">
        <a href={`/${lang}/engines`} className="text-blue-700 no-underline">
          ← {lang === 'ru' ? 'Двигатели' : 'Engines'}
        </a>

        {/* Шапка – теперь features наверху, описание перенесено в таб */}
        <div className="flex flex-col md:flex-row gap-8 mt-4">
          <div className="md:w-1/3 flex-shrink-0 relative">
          {fam.image?.url ? (
            <OptimizedImage
              image={fam.image}
              alt={fam.title}
              width={400}
              height={300}
              className="w-full h-auto rounded-lg shadow-md object-contain"
              priority
            />
          ) : (
            <div className="w-full h-48 flex items-center justify-center bg-gray-100 rounded-lg shadow-md text-gray-400">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.066 2.573c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.573 1.066c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.066-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
              </svg>
            </div>
          )}
        </div>
          <div className="flex-1">
            <h1 className="text-4xl font-bold mt-2">
              <span className="text-[#0066B1]">{fam.title}</span>
            </h1>
            <div className="flex flex-wrap gap-2 mt-3 text-sm text-gray-500">
              <span>{fam.production_start?.substring(0, 4)}–{fam.production_end?.substring(0, 4)}</span>
              <span>•</span>
              <span>{fam.cylinder_count} cyl</span>
              <span>•</span>
              <span>
                {fam.configuration === 'inline'
                  ? (lang === 'ru' ? 'Рядный' : 'Inline')
                  : fam.configuration === 'v'
                  ? `V${fam.cylinder_count}`
                  : fam.configuration}
              </span>
              <span>•</span>
              <span>{fam.head_material === 'aluminium' ? 'Al' : fam.head_material} / {fam.block_material === 'aluminium' ? 'Al' : fam.block_material}</span>
            </div>

            <div className="flex flex-wrap gap-x-6 gap-y-1 mt-2 text-sm">
              {fam.predecessor && (
                <div>
                  <span className="text-gray-500">
                    {lang === 'ru' ? '← Предшественник' : '← Predecessor'}:{' '}
                  </span>
                  <a href={`/${lang}/engines/${fam.predecessor.slug}`} className="text-blue-700 hover:underline">
                    {fam.predecessor.title}
                  </a>
                </div>
              )}
              {fam.successor && (
                <div>
                  <span className="text-gray-500">
                    {lang === 'ru' ? 'Преемник' : 'Successor'}:{' '}
                  </span>
                  <a href={`/${lang}/engines/${fam.successor.slug}`} className="text-blue-700 hover:underline">
                    {fam.successor.title}
                  </a>
                  {' →'}
                </div>
              )}
            </div>

            {featuresHtml && (
              <div className="mt-4 rich-text text-gray-700 leading-relaxed">
                <div dangerouslySetInnerHTML={{ __html: featuresHtml }} />
              </div>
            )}
          </div>
        </div>

        {/* Табы – description, модификации, применяемость, TU */}
        <FamilyTabs
          lang={lang}
          descriptionHtml={descriptionHtml}
          technicalUpdateHtml={tuHtml}
          engines={engines}
          familySlug={fam.slug}
        />

        {/* Статьи (если есть) */}
        {articles.length > 0 && (
          <div className="mt-10">
            <h2 className="section-title">{lang === 'ru' ? 'Статьи' : 'Articles'}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {articles.map(article => (
                <a key={article.id} href={`/${lang}/articles/${article.slug}`} className="card-link">
                  <span className="card-title">{article.title}</span>
                  {article.intro && <p className="card-text mt-1 text-sm">{article.intro.substring(0, 100)}</p>}
                </a>
              ))}
            </div>
          </div>
        )}
      </div>

      <Script
        id="schema-breadcrumbs-family"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <Script
        id="schema-engine"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(engineSchema) }}
      />
    </>
  );
}

function renderRichText(blocks) {
  if (!blocks || !Array.isArray(blocks)) return '';
  return blocks
    .map((block) => {
      if (block.type === 'paragraph') {
        const text = block.children
          ?.map((c) => {
            let t = c.text || '';
            if (c.bold) t = `<strong>${t}</strong>`;
            if (c.italic) t = `<em>${t}</em>`;
            return t;
          })
          .join('');
        return text ? `<p>${text}</p>` : '';
      }
      if (block.type === 'heading') {
        const text = block.children?.map((c) => c.text).join('');
        return `<h${block.level || 2}>${text}</h${block.level || 2}>`;
      }
      if (block.type === 'list') {
        const tag = block.format === 'ordered' ? 'ol' : 'ul';
        const items = renderListItems(block.children);
        return `<${tag}>${items}</${tag}>`;
      }
      return '';
    })
    .join('');
}

function renderListItems(children) {
  if (!children || !Array.isArray(children)) return '';
  return children
    .map((child) => {
      if (child.type === 'list-item') {
        const text =
          child.children
            ?.filter((c) => c.type === 'text')
            ?.map((c) => c.text || '')
            .join('') || '';
        return `<li>${text}</li>`;
      }
      if (child.type === 'list') {
        const tag = child.format === 'ordered' ? 'ol' : 'ul';
        return `<${tag}>${renderListItems(child.children)}</${tag}>`;
      }
      return '';
    })
    .join('');
}