// Abendhimmel: Verlauf, Sonne oben rechts mit atmendem Schein, ziehende Wolken, Sterne bei Nacht.
export const SCENE = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">
<style>
.s0{stop-color:#fde7d6}.s1{stop-color:#f9cdb8}.s2{stop-color:#f3b0a6}.s3{stop-color:#e7a2b4}
.sun{fill:#ffb07a}.halo{fill:#ffc79a}.cloud{fill:#ffffff;opacity:.55}.star{fill:#fff6e8;opacity:0}
.hill1{fill:#efb3a3;opacity:.55}.hill2{fill:#e49aa3;opacity:.45}
@media (prefers-color-scheme: dark){
.s0{stop-color:#1a1020}.s1{stop-color:#2a1630}.s2{stop-color:#4a1f3a}.s3{stop-color:#7a3443}
.sun{fill:#f07a4f}.halo{fill:#e0674f}.cloud{fill:#c27a8a;opacity:.18}.star{opacity:.7}
.hill1{fill:#3a1a32;opacity:.8}.hill2{fill:#24122a;opacity:.85}
}
.halo{transform-origin:1380px 190px;animation:breathe 14s ease-in-out infinite}
.c1{animation:drift 120s linear infinite}
.c2{animation:drift 170s linear infinite;animation-delay:-60s}
.c3{animation:drift 210s linear infinite;animation-delay:-140s}
.tw{animation:twinkle 9s ease-in-out infinite}
.tw2{animation:twinkle 13s ease-in-out infinite;animation-delay:-5s}
@keyframes breathe{0%,100%{transform:scale(1);opacity:.35}50%{transform:scale(1.12);opacity:.55}}
@keyframes drift{from{transform:translateX(-500px)}to{transform:translateX(2100px)}}
@keyframes twinkle{0%,100%{opacity:.25}50%{opacity:.75}}
</style>
<defs>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
<stop offset="0" class="s0"/><stop offset=".45" class="s1"/><stop offset=".8" class="s2"/><stop offset="1" class="s3"/>
</linearGradient>
<radialGradient id="glow"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
</defs>
<rect width="1600" height="1000" fill="url(#sky)"/>
<!-- stars -->
<g>
<circle class="star tw" cx="120" cy="90" r="2"/><circle class="star tw2" cx="300" cy="160" r="1.5"/>
<circle class="star tw" cx="520" cy="60" r="1.8"/><circle class="star tw2" cx="760" cy="130" r="1.4"/>
<circle class="star tw" cx="980" cy="70" r="2"/><circle class="star tw2" cx="60" cy="260" r="1.4"/>
<circle class="star tw2" cx="1120" cy="40" r="1.6"/><circle class="star tw" cx="420" cy="240" r="1.2"/>
</g>
<!-- sun -->
<circle class="halo" cx="1380" cy="190" r="190"/>
<circle class="sun" cx="1380" cy="190" r="92"/>
<circle cx="1380" cy="190" r="92" fill="url(#glow)" opacity=".35"/>
<!-- clouds -->
<g class="cloud c1"><ellipse cx="0" cy="140" rx="160" ry="22"/><ellipse cx="60" cy="125" rx="90" ry="20"/></g>
<g class="cloud c2"><ellipse cx="0" cy="300" rx="220" ry="18"/><ellipse cx="-70" cy="288" rx="110" ry="16"/></g>
<g class="cloud c3"><ellipse cx="0" cy="210" rx="130" ry="14"/></g>
<!-- hills -->
<path class="hill1" d="M0 900 C300 820 520 860 800 880 C1080 900 1300 820 1600 850 L1600 1000 L0 1000 Z"/>
<path class="hill2" d="M0 950 C260 910 600 940 900 930 C1200 920 1400 950 1600 930 L1600 1000 L0 1000 Z"/>
</svg>`
