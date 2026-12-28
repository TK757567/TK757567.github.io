// Positions of the Moon and bright planets, after Paul Schlyter's low-precision method (good to a few arcminutes).
const Astro = (() => {
  const R = Math.PI / 180, sin = d => Math.sin(d * R), cos = d => Math.cos(d * R);
  const atan2 = (y, x) => Math.atan2(y, x) / R, asin = v => Math.asin(v) / R, norm = d => ((d % 360) + 360) % 360;

  // Orbital elements: N, i, w, a, e, M, each as [value, change per day]
  const ORBITS = {
    Venus: [[76.6799, 2.4659e-5], [3.3946, 2.75e-8], [54.891, 1.38374e-5], [0.72333, 0], [0.006773, -1.302e-9], [48.0052, 1.6021302244]],
    Mars: [[49.5574, 2.11081e-5], [1.8497, -1.78e-8], [286.5016, 2.92961e-5], [1.523688, 0], [0.093405, 2.516e-9], [18.6021, 0.5240207766]],
    Jupiter: [[100.4542, 2.76854e-5], [1.303, -1.557e-7], [273.8777, 1.64505e-5], [5.20256, 0], [0.048498, 4.469e-9], [19.895, 0.0830853001]],
    Saturn: [[113.6634, 2.3898e-5], [2.4886, -1.081e-7], [339.3939, 2.97661e-5], [9.55475, 0], [0.055546, -9.499e-9], [316.967, 0.0334442282]],
    Moon: [[125.1228, -0.0529538083], [5.1454, 0], [318.0634, 0.1643573223], [60.2666, 0], [0.0549, 0], [115.3654, 13.0649929509]],
  };
  const days = date => date / 864e5 + 2440587.5 - 2451543.5;

  const orbit = (e, M) => {
    let E = M + e / R * sin(M) * (1 + e * cos(M));
    for (let k = 0; k < 5; k++) E -= (E - e / R * sin(E) - M) / (1 - e * cos(E));
    const x = cos(E) - e, y = Math.sqrt(1 - e * e) * sin(E);
    return [Math.hypot(x, y), atan2(y, x)];
  };
  const sun = d => {
    const w = 282.9404 + 4.70935e-5 * d, M = norm(356.047 + 0.9856002585 * d);
    const [r, v] = orbit(0.016709 - 1.151e-9 * d, M);
    return { r, lon: norm(v + w), M, L: norm(M + w) };
  };
  const equatorial = (x, y, z, d) => {
    const o = 23.4393 - 3.563e-7 * d, y2 = y * cos(o) - z * sin(o), z2 = y * sin(o) + z * cos(o);
    return { ra: norm(atan2(y2, x)), dec: atan2(z2, Math.hypot(x, y2)) };
  };

  const body = (name, date) => {
    const d = days(date), s = sun(d), sx = s.r * cos(s.lon), sy = s.r * sin(s.lon);
    if (name === 'Sun') return equatorial(sx, sy, 0, d);
    const [N, i, w, a, e, M0] = ORBITS[name].map(([v, c]) => v + c * d), M = norm(M0);
    let [r, v] = orbit(e, M);
    r *= a;
    const u = v + w;
    let lon = atan2(sin(N) * cos(u) + cos(N) * sin(u) * cos(i), cos(N) * cos(u) - sin(N) * sin(u) * cos(i));
    let lat = asin(sin(u) * sin(i));
    if (name === 'Moon') {
      const D = norm(N + w + M) - s.L, F = w + M, Ms = s.M;
      lon += -1.274 * sin(M - 2 * D) + 0.658 * sin(2 * D) - 0.186 * sin(Ms) - 0.059 * sin(2 * M - 2 * D) - 0.057 * sin(M - 2 * D + Ms)
        + 0.053 * sin(M + 2 * D) + 0.046 * sin(2 * D - Ms) + 0.041 * sin(M - Ms) - 0.035 * sin(D) - 0.031 * sin(M + Ms)
        - 0.015 * sin(2 * F - 2 * D) + 0.011 * sin(M - 4 * D);
      lat += -0.173 * sin(F - 2 * D) - 0.055 * sin(M - F - 2 * D) - 0.046 * sin(M + F - 2 * D) + 0.033 * sin(F + 2 * D) + 0.017 * sin(2 * M + F);
      r += -0.58 * cos(M - 2 * D) - 0.46 * cos(2 * D);
      const elong = Math.acos(cos(lon - s.lon) * cos(lat)) / R;
      return { ...equatorial(cos(lon) * cos(lat), sin(lon) * cos(lat), sin(lat), d), r, lit: (1 - cos(elong)) / 2 };
    }
    return equatorial(r * cos(lon) * cos(lat) + sx, r * sin(lon) * cos(lat) + sy, r * sin(lat), d);
  };

  // Local sidereal time in degrees, then horizon coordinates (azimuth from north through east)
  const sidereal = (date, east) => norm(280.46061837 + 360.98564736629 * (date / 864e5 + 2440587.5 - 2451545) + east);
  const horizon = ({ ra, dec, r }, lst, lat) => {
    const h = lst - ra;
    let alt = asin(sin(dec) * sin(lat) + cos(dec) * cos(lat) * cos(h));
    const az = norm(atan2(-cos(dec) * sin(h), sin(dec) * cos(lat) - cos(dec) * sin(lat) * cos(h)));
    if (r) alt -= asin(1 / r) * cos(alt); // the Moon is close enough for parallax to show
    return { alt, az };
  };
  return { body, sidereal, horizon };
})();
