import React from 'react';
import {useLanguage} from '../context/LanguageContext';
const copy={en:{title:'My Applications',sub:'Intelligent document and financial management',features:['Document archive','OCR and PDF extraction','Financial analysis','AI and semantic search','Multilingual interface'],pending:'Private application — deployment pending',launch:'Launch application'},de:{title:'Meine Anwendungen',sub:'Intelligente Dokumenten- und Finanzverwaltung',features:['Dokumentenarchiv','OCR und PDF-Extraktion','Finanzanalyse','KI und semantische Suche','Mehrsprachige Oberfläche'],pending:'Private Anwendung — Bereitstellung ausstehend',launch:'Anwendung öffnen'},ar:{title:'تطبيقاتي',sub:'الإدارة الذكية للمستندات والبيانات المالية',features:['أرشيف المستندات','استخراج النصوص وملفات PDF','التحليل المالي','الذكاء الاصطناعي والبحث الدلالي','واجهة متعددة اللغات'],pending:'تطبيق خاص — النشر قيد الإعداد',launch:'فتح التطبيق'}};
// The installer enables launch only after the owner explicitly configures it.
const ready=import.meta.env.VITE_DOCUANALYTICS_READY==='true';

function XcAgentCard({lang, launchLabel, pendingLabel}) {
  const translations = {
    en: {
      description: 'Full-stack agent management application',
      features: [
        'Agent portal',
        'REST API',
        'Authentication',
        'PostgreSQL database'
      ],
      local: 'Launch Local Application'
    },
    de: {
      description: 'Full-Stack-Anwendung zur Agentenverwaltung',
      features: [
        'Agentenportal',
        'REST-API',
        'Authentifizierung',
        'PostgreSQL-Datenbank'
      ],
      local: 'Lokale Anwendung öffnen'
    },
    ar: {
      description: 'تطبيق متكامل لإدارة الوكلاء',
      features: [
        'بوابة الوكلاء',
        'واجهة REST API',
        'المصادقة',
        'قاعدة بيانات PostgreSQL'
      ],
      local: 'فتح التطبيق المحلي'
    }
  };

  const t = translations[lang] || translations.en;

  const ready =
    import.meta.env.VITE_XC_AGENT_READY === 'true';

  let productionUrl = null;

  if (ready && import.meta.env.VITE_XC_AGENT_URL) {
    try {
      const url = new URL(
        import.meta.env.VITE_XC_AGENT_URL
      );

      if (
        url.protocol === 'https:' &&
        !url.username &&
        !url.password
      ) {
        productionUrl = url.href;
      }
    } catch {
      productionUrl = null;
    }
  }

  return (
    <article className="mt-8 rounded-3xl border border-slate-700 bg-slate-950 p-6 sm:p-10">

      <h2 className="text-3xl font-bold text-blue-300">
        XC Agent Portal
      </h2>

      <p className="mt-3 text-slate-300">
        {t.description}
      </p>

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {t.features.map(feature => (
          <div
            key={feature}
            className="rounded-xl border border-slate-800 bg-slate-900 p-4"
          >
            {feature}
          </div>
        ))}
      </div>

      <div className="my-6 flex flex-wrap gap-2">
        {[
          'React',
          'TypeScript',
          'Express',
          'PostgreSQL',
          'Tailwind CSS'
        ].map(technology => (
          <span
            key={technology}
            className="rounded-lg bg-blue-950 px-3 py-1 text-sm text-blue-200"
          >
            {technology}
          </span>
        ))}
      </div>

      {import.meta.env.DEV && (
        <a
          href="http://127.0.0.1:5176"
          target="_blank"
          rel="noopener noreferrer"
          className="my-4 inline-flex rounded-xl bg-blue-600 px-6 py-3 font-bold text-white transition hover:bg-blue-500"
        >
          {t.local} ↗
        </a>
      )}

      {productionUrl ? (
        <a
          href={productionUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-block rounded-xl bg-blue-600 px-6 py-3 font-bold text-white"
        >
          {launchLabel} ↗
        </a>
      ) : (
        <p className="rounded-xl border border-slate-700 p-3 text-slate-300">
          {pendingLabel}
        </p>
      )}

    </article>
  );
}

export default function Applications(){
 const c=useLanguage(); const language=c.language||c.lang||c.currentLanguage||(c.t?.nav?.home==='Startseite'?'de':c.t?.nav?.home==='الرئيسية'?'ar':'en');
 const lang=String(language).toLowerCase().split('-')[0]; const t=copy[lang]||copy.en;
 return <main dir={lang==='ar'?'rtl':'ltr'} className="mx-auto max-w-6xl px-6 py-16 text-slate-100"><p className="text-sm font-bold tracking-widest text-blue-400">SOFTWARE APPLICATIONS</p><h1 className="mt-3 text-4xl font-bold">{t.title}</h1><article className="mt-8 rounded-3xl border border-slate-700 bg-slate-950 p-6 sm:p-10"><h2 className="text-3xl font-bold text-blue-300">DocuAnalytics</h2><p className="mt-3 text-slate-300">{t.sub}</p><div className="mt-6 grid gap-3 sm:grid-cols-2">{t.features.map(f=><div key={f} className="rounded-xl border border-slate-800 bg-slate-900 p-4">{f}</div>)}</div><div className="my-6 flex flex-wrap gap-2">{['React','TypeScript','Express','PostgreSQL','Ollama'].map(s=><span key={s} className="rounded-lg bg-blue-950 px-3 py-1 text-sm text-blue-200">{s}</span>)}</div>
{import.meta.env.DEV && (
  <a
    href="http://127.0.0.1:5175"
    target="_blank"
    rel="noopener noreferrer"
    className="my-4 inline-flex items-center justify-center
               rounded-xl bg-blue-600 px-6 py-3
               font-bold text-white no-underline
               transition hover:bg-blue-500"
  >
    {lang === 'ar'
      ? 'فتح التطبيق المحلي'
      : lang === 'de'
      ? 'Lokale Anwendung öffnen'
      : 'Launch Local Application'} ↗
  </a>
)}
{ready?<a href="https://docuanalytics.saleh-alkarabubi.site" target="_blank" rel="noopener noreferrer" className="inline-block rounded-xl bg-blue-600 px-6 py-3 font-bold text-white">{t.launch} ↗</a>:<p className="rounded-xl border border-slate-700 p-3 text-slate-300">{t.pending}</p>}</article>
<XcAgentCard lang={lang} launchLabel={t.launch} pendingLabel={t.pending} />
</main>
}
