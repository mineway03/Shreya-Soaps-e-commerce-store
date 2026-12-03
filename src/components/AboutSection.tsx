export function AboutSection() {
  const pillars = [
    {
      index: '01. Whole Botanicals',
      title: 'Cold-Pressed Oils & Unrefined Butters',
      copy: 'Every bar begins with food-grade extra virgin olive oil, raw West African shea butter, and wild-harvested botanicals—never synthetic surfactants or petroleum fillers.',
    },
    {
      index: '02. Cold-Process Method',
      title: 'Low-Temperature Saponification',
      copy: 'We blend small 24-bar batches at gentle temperatures so delicate plant polyphenols, vitamin E, and pure essential oils stay intact.',
    },
    {
      index: '03. Six-Week Cedar Cure',
      title: 'Naturally Rich in Glycerin',
      copy: 'Each hand-cut bar cures on breathable cedar racks for six weeks, evaporating excess water to yield a dense, silky lather that leaves skin supple.',
    },
  ];

  const testimonials = [
    {
      quote:
        'Switched from bottled body washes to Shreya’s Raw Shea & Oat bar six months ago. My dry forearm patches cleared completely within three weeks without needing heavy lotion.',
      name: 'Shruti Narayanan',
      meta: 'Architect · Bengaluru',
    },
    {
      quote:
        'We gifted The Botanical Trio to thirty wedding guests. Every bar arrived plastic-free in crisp linen sleeves, smelling like a sunlit herb garden.',
      name: 'Vikramaditya Joshi',
      meta: 'Hospitality Consultant · Pune',
    },
  ];

  return (
    <section id="about" className="border-t border-[#E3E0D8] bg-[#F1EFE9]/65 py-16 lg:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-medium tracking-wide text-[#2D4F3E]">About Our Soaps</p>
          <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[#1F2421] sm:text-4xl">
            Honest ingredients, cured the patient way.
          </h2>
          <p className="mt-4 text-base leading-relaxed text-[#5C635E]">
            Founded by soapmaker Shreya Kulkarni in Bengaluru, our workshop pairs time-honored Indian botanicals with cold-process formulation for daily skin resilience.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-8 md:grid-cols-3">
          {pillars.map((item) => (
            <div
              key={item.index}
              className="rounded-xl border border-[#E3E0D8] bg-[#FAF8F4] p-6"
            >
              <p className="text-xs font-semibold text-[#2D4F3E]">{item.index}</p>
              <h3 className="mt-3 font-display text-xl font-semibold text-[#1F2421]">
                {item.title}
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-[#5C635E]">{item.copy}</p>
            </div>
          ))}
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 border-t border-[#E3E0D8] pt-10 md:grid-cols-2">
          {testimonials.map((t) => (
            <blockquote
              key={t.name}
              className="rounded-xl border border-[#E3E0D8] bg-white p-6"
            >
              <p className="text-sm leading-relaxed text-[#1F2421]">“{t.quote}”</p>
              <footer className="mt-4 text-xs text-[#5C635E]">
                <span className="font-semibold text-[#1F2421]">{t.name}</span> · {t.meta}
              </footer>
            </blockquote>
          ))}
        </div>
      </div>
    </section>
  );
}
