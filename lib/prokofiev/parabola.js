'use strict';

function parabola([a, b, c, label], math) {
  const h = -b / (2*a);
  const k = a*h*h + b*h + c;
  const radius = Math.max(2.4, Math.sqrt(Math.abs(k/a)) + 1);
  const xmin = Math.min(h-radius,-0.4), xmax = Math.max(h+radius,0.4);
  const ymin = a > 0 ? Math.min(k-1,-1) : Math.min(-2,k-Math.abs(a)*radius**2);
  const ymax = a > 0 ? Math.max(2,k+Math.abs(a)*radius**2) : Math.max(k+1,1);
  const X = x => 20 + 198*(x-xmin)/(xmax-xmin);
  const Y = y => 8 + 114*(ymax-y)/(ymax-ymin);
  const points = Array.from({length: 129}, (_, i) => {
    const x = xmin + (xmax-xmin)*i/128;
    return X(x).toFixed(2) + ',' + Y(a*x*x+b*x+c).toFixed(2);
  }).join(' ');
  const d = b*b-4*a*c;
  const zeros = d < 0 ? [] : d === 0 ? [h] : [(-b-Math.sqrt(d))/(2*a),(-b+Math.sqrt(d))/(2*a)];
  return `<figure class="pc-mini"><svg viewBox="0 0 240 140" role="img" aria-label="График параболы">
    <g fill="none" stroke="#718494"><path d="M20 ${Y(0)} H220 M${X(0)} 8 V125"/></g>
    <svg x="20" y="8" width="198" height="114" viewBox="20 8 198 114"><polyline fill="none" stroke="#12685e" stroke-width="2.4" points="${points}"/></svg>
    <g fill="#20354b">${zeros.map(x=>`<circle cx="${X(x)}" cy="${Y(0)}" r="2.6"/>`).join('')}<circle cx="${X(h)}" cy="${Y(k)}" r="2.6"/>
    <text x="222" y="${Y(0)+4}" font-size="12">x</text><text x="${X(0)+4}" y="12" font-size="12">y</text></g></svg><figcaption>${math(label)}</figcaption></figure>`;
}
module.exports = parabola;
