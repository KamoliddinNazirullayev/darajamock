/** Bosh sahifa manzarasi: Registon uslubidagi peshtoq, gumbazlar va minoralar. Yorug'lik chapdan. */
const Dome = ({ x, y, r }: { x: number; y: number; r: number }) => {
  const body = `M${-r} 0C${-r * 1.16} ${-r * 0.75} ${-r * 0.55} ${-r * 1.25} 0 ${-r * 1.62}C${r * 0.55} ${-r * 1.25} ${r * 1.16} ${-r * 0.75} ${r} 0Z`;
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d={body} fill="#1FB5BC" />
      <path d={`M${r * 0.12} 0C${r * 0.4} ${-r * 0.8} ${r * 0.2} ${-r * 1.3} 0 ${-r * 1.62}C${r * 0.55} ${-r * 1.25} ${r * 1.16} ${-r * 0.75} ${r} 0Z`} fill="#118E9C" />
      {[-0.72, -0.4, -0.1, 0.42, 0.74].map((k) => <path key={k} d={`M${r * k} 0C${r * k * 1.16} ${-r * 0.75} ${r * k * 0.5} ${-r * 1.25} 0 ${-r * 1.6}`} fill="none" stroke="#fff" strokeOpacity=".28" strokeWidth="2" />)}
      <rect x="-2" y={-r * 1.62 - 22} width="4" height="24" fill="#F3D9B1" /><circle cy={-r * 1.62 - 24} r="5" fill="#F3D9B1" />
      <rect x={-r * 0.92} y="-2" width={r * 1.84} height={r * 0.5} fill="#EBCB9F" /><rect x={r * 0.1} y="-2" width={r * 0.82} height={r * 0.5} fill="#CC9C6C" />
      <rect x={-r * 0.92} y={r * 0.12} width={r * 1.84} height={r * 0.14} fill="#1840B8" />
    </g>
  );
};
const Minaret = ({ x, h }: { x: number; h: number }) => (
  <g transform={`translate(${x} ${420 - h})`}>
    <path d={`M-15 0H15L20 ${h}H-20Z`} fill="#EBCB9F" /><path d={`M2 0H15L20 ${h}H2Z`} fill="#CC9C6C" />
    {Array.from({ length: Math.floor(h / 46) }, (_, i) => <path key={i} d={`M-17 ${34 + i * 46}L0 ${22 + i * 46}L17 ${34 + i * 46}L0 ${46 + i * 46}Z`} fill={i % 2 ? "#1840B8" : "#1FB5BC"} />)}
    <path d="M-22 0L-17 -16H17L22 0Z" fill="#F3D9B1" /><path d="M2 0V-16H17L22 0Z" fill="#CC9C6C" />
    <path d="M-15 -16C-16 -34 -5 -40 0 -48C5 -40 16 -34 15 -16Z" fill="#1FB5BC" /><path d="M2 -16C8 -30 4 -40 0 -48C5 -40 16 -34 15 -16Z" fill="#118E9C" />
  </g>
);
const arch = (x: number, y: number, w: number, h: number) => `M${x} ${y}V${y - h * 0.55}C${x} ${y - h * 0.85} ${x + w * 0.32} ${y - h * 0.92} ${x + w / 2} ${y - h}C${x + w * 0.68} ${y - h * 0.92} ${x + w} ${y - h * 0.85} ${x + w} ${y - h * 0.55}V${y}Z`;

export function SiteSkyline() {
  return (
    <svg className="st-sky" viewBox="-240 0 1920 420" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <path d="M-300 420V332H-190C-184 280 -116 280 -110 332H-40V318H90V286C110 250 150 250 170 286V318H300V262H330V318H470C480 262 560 262 570 318H760V270H1000V318H1090C1100 246 1200 246 1210 318H1330V280H1356V318H1500V300H1530V332H1580C1586 276 1658 276 1664 332H1760V420Z" fill="#7DB8FA" opacity=".55" />
      <rect x="110" y="290" width="1240" height="130" fill="#EBCB9F" />
      {Array.from({ length: 21 }, (_, i) => 128 + i * 58).filter((x) => x < 560 || x > 836).map((x) => <g key={x}><path d={arch(x, 420, 40, 96)} fill="#B98556" /><path d={arch(x + 9, 420, 31, 82)} fill="#1C3478" /></g>)}
      <rect x="110" y="290" width="1240" height="12" fill="#1840B8" /><rect x="110" y="302" width="1240" height="4" fill="#1FB5BC" />
      <Dome x={400} y={268} r={66} /><Dome x={1040} y={268} r={66} />
      <path d="M570 420V128H868V420Z" fill="#F3D9B1" /><path d="M868 128L892 146V420H868Z" fill="#B98556" />
      <path d="M584 420V142H854V420H826V172H612V420Z" fill="#1840B8" />
      {Array.from({ length: 10 }, (_, i) => <path key={i} d={`M${622 + i * 22} 157l8 -8l8 8l-8 8Z`} fill="#6FD6D8" />)}
      {Array.from({ length: 10 }, (_, i) => <g key={i} fill="#6FD6D8"><path d={`M598 ${186 + i * 23}l7 -8l7 8l-7 8Z`} transform="translate(-7)" /><path d={`M840 ${186 + i * 23}l7 -8l7 8l-7 8Z`} transform="translate(-7)" /></g>)}
      <rect x="612" y="172" width="214" height="248" fill="#1FB5BC" />
      <path d={arch(628, 420, 182, 226)} fill="#F3D9B1" /><path d={arch(640, 420, 158, 208)} fill="#CC9C6C" /><path d={arch(662, 420, 136, 186)} fill="#A06C43" />
      <path d={arch(692, 420, 54, 104)} fill="#1C3478" />
      <Minaret x={150} h={262} /><Minaret x={540} h={250} /><Minaret x={918} h={250} /><Minaret x={1300} h={262} />
      <rect x="-300" y="408" width="2060" height="12" fill="#A06C43" />
    </svg>
  );
}
