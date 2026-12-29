export function GuideCoreSections({ guide }: { guide: any }) {
  const { authenticity, sizing, paymentShipping, returns } = guide;

  return (
    <div className="space-y-16 md:space-y-20">
      <section id="authenticity" className="scroll-mt-28">
        <p className="text-xs font-bold tracking-widest text-ariwatch-red uppercase mb-3">
          {authenticity.kicker}
        </p>
        <h2 className="font-serif text-2xl md:text-3xl text-ariwatch-black mb-4">
          {authenticity.title}
        </h2>
        <p className="text-ariwatch-gray text-sm md:text-base leading-8 mb-6 max-w-3xl">
          {authenticity.intro}
        </p>
        <div className="overflow-x-auto border border-gray-200">
          <table className="w-full text-sm text-start border-collapse min-w-[640px]">
            <thead className="bg-ariwatch-cream border-b border-gray-200">
              <tr>
                {authenticity.headers.map((header: string) => (
                  <th key={header} className="p-4 text-start font-bold text-ariwatch-black">
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {authenticity.rows.map((row: string[]) => (
                <tr key={row[0]} className="align-top">
                  <td className="p-4 font-bold text-ariwatch-black whitespace-nowrap">{row[0]}</td>
                  <td className="p-4 text-gray-700 leading-6">{row[1]}</td>
                  <td className="p-4 text-gray-600 leading-6">{row[2]}</td>
                  <td className="p-4 text-gray-700 leading-6">{row[3]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section id="size-guide" className="scroll-mt-28">
        <p className="text-xs font-bold tracking-widest text-ariwatch-red uppercase mb-3">
          {sizing.kicker}
        </p>
        <h2 className="font-serif text-2xl md:text-3xl text-ariwatch-black mb-4">
          {sizing.title}
        </h2>
        <p className="text-ariwatch-gray text-sm md:text-base leading-8 mb-6 max-w-3xl">
          {sizing.intro}
        </p>
        <div className="overflow-x-auto border border-gray-200 mb-6">
          <table className="w-full text-sm text-start border-collapse min-w-[560px]">
            <thead className="bg-ariwatch-cream border-b border-gray-200">
              <tr>
                {sizing.headers.map((header: string) => (
                  <th key={header} className="p-4 text-start font-bold text-ariwatch-black">
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {sizing.rows.map((row: string[]) => (
                <tr key={row[0]}>
                  <td className="p-4 font-bold text-ariwatch-black whitespace-nowrap">{row[0]}</td>
                  <td className="p-4 text-gray-700">{row[1]}</td>
                  <td className="p-4 text-gray-700">{row[2]}</td>
                  <td className="p-4 text-gray-600">{row[3]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="bg-gray-50 border border-gray-200 p-5 md:p-6">
          <h3 className="text-sm font-bold text-ariwatch-black mb-2">{sizing.tipTitle}</h3>
          <p className="text-sm text-gray-600 leading-7">{sizing.tipBody}</p>
        </div>
      </section>

      <section id="shipping-payment" className="scroll-mt-28">
        <p className="text-xs font-bold tracking-widest text-ariwatch-red uppercase mb-3">
          {paymentShipping.kicker}
        </p>
        <h2 className="font-serif text-2xl md:text-3xl text-ariwatch-black mb-6">
          {paymentShipping.title}
        </h2>
        <div className="grid md:grid-cols-2 gap-6 mb-8">
          {paymentShipping.paths.map((item: { badge: string; title: string; body: string }) => (
            <div key={item.title} className="border border-gray-200 p-6 md:p-7 bg-white">
              <span className="inline-block text-[11px] font-bold text-ariwatch-red bg-ariwatch-cream px-3 py-1 mb-4">
                {item.badge}
              </span>
              <h3 className="font-serif text-xl text-ariwatch-black mb-3">{item.title}</h3>
              <p className="text-sm text-gray-600 leading-7">{item.body}</p>
            </div>
          ))}
        </div>
        <div className="bg-ariwatch-cream border border-gray-100 p-6 md:p-7">
          <h3 className="text-sm font-bold text-ariwatch-black mb-4">{paymentShipping.shippingTitle}</h3>
          <ul className="space-y-2.5 text-sm text-gray-700 leading-7 list-disc ps-5">
            {paymentShipping.shippingItems.map((line: string) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
      </section>

      <section id="returns" className="scroll-mt-28">
        <p className="text-xs font-bold tracking-widest text-ariwatch-red uppercase mb-3">
          {returns.kicker}
        </p>
        <h2 className="font-serif text-2xl md:text-3xl text-ariwatch-black mb-6">
          {returns.title}
        </h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-6">
          {returns.steps.map((step: { num: string; title: string; body: string }) => (
            <div key={step.num} className="border border-gray-200 p-5 bg-white">
              <span className="text-xs font-bold text-ariwatch-red tracking-widest block mb-3">{step.num}</span>
              <h3 className="font-bold text-sm text-ariwatch-black mb-2">{step.title}</h3>
              <p className="text-xs text-gray-600 leading-6">{step.body}</p>
            </div>
          ))}
        </div>
        <p className="text-sm text-gray-600 leading-7 bg-gray-50 border border-gray-200 p-5">
          {returns.note}
        </p>
      </section>
    </div>
  );
}
