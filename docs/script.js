'use strict';

const $ = id => document.getElementById(id);
const num = n => n.toLocaleString('en-US');
const sign = (n, k = 2) => (n < 0 ? '−' : n > 0 ? '+' : '') + Math.abs(n).toFixed(k);
const btn = (cls, atts) => {
  const el = document.createElement('button');
  el.type = 'button';
  el.className = cls;
  Object.entries(atts || {}).forEach(([k, v]) => el.setAttribute(k, v));
  return el;
};
const make = (cls, t) => {
  const el = document.createElement('span');
  el.className = cls;
  el.textContent = t;
  return el;
};

// Sample: inclusion stages from the NHANES analysis.
const steps = [
  ['All participants', 9254, 'Everyone in the 2017–2018 NHANES demographics file.'],
  ['Fasting sample', 2711, 'Retained people with measured fasting glucose.'],
  ['Adults 18+', 2387, 'Retained participants aged 18 years or older.'],
  ['Pregnancy filter', 2361, 'Excluded records coded as pregnant or with indeterminate pregnancy status. Missing status was retained.'],
  ['No known diabetes', 1936, 'Excluded anyone with a recorded diabetes diagnosis, insulin use, or diabetes pills.'],
  ['Complete cases', 1681, 'These adults had a recorded value for fasting glucose and each candidate predictor.']
];
function sample(i) {
  const [label, n, desc] = steps[i];
  $('sel-step').textContent = label + ' · participants retained';
  $('sel-n').textContent = num(n);
  $('sel-explain').textContent = desc;
  $('sel-delta').textContent = i ? num(steps[i - 1][1] - n) + ' fewer than in the preceding step.' : 'Starting point for the sample filters.';
  Array.from($('steps').children).forEach((b, j) => b.setAttribute('aria-pressed', i === j));
}
steps.forEach(([label, n], i) => {
  const b = btn('step', {
    'aria-pressed': 'false'
  });
  b.append(make('num', String(i + 1)), make('', label), make('n', num(n)));
  b.onclick = () => sample(i);
  $('steps').append(b);
});
sample(5);

// Associations: estimates for the two regression models.
// Displayed coefficients and standard errors are transcribed from the full models.
// name, plot unit, comparison in words, OLS estimate, OLS SE, survey estimate
const terms = [
  ['Age', '10 years', 'participants 10 years older', .0203768, .0022277, .0208469],
  ['BMI', '5 kg/m²', 'participants with a BMI 5 kg/m² higher', .0181060, .0024407, .0183646],
  ['Sex', 'Female vs. male', 'female compared with male participants', -.0281071, .0070450, -.0297430],
  ['HDL', '10 mg/dL', 'participants with HDL 10 mg/dL higher', -.0080373, .0025400, -.0096135],
  ['Triglycerides', 'Per doubling', 'participants with twice the triglyceride level', .0120628, .0047054, .0038045],
  ['Systolic BP', '10 mmHg', 'participants with systolic blood pressure 10 mmHg higher', -.0005116, .0019120, .0003815],
  ['LDL', '10 mg/dL', 'participants with LDL 10 mg/dL higher', .0008078, .0009388, .0003181],
  ['Activity: some', 'vs. meets guideline', 'some activity compared with meeting the activity guideline', .0015345, .0100914, -.0109037],
  ['Activity: inactive', 'vs. meets guideline', 'inactivity compared with meeting the activity guideline', .0064443, .0081370, .0085379],
  ['Alcohol: within limits', 'vs. none in past year', 'the within-limits category compared with no drinking in the past year', .0106599, .0080747, .0115839],
  ['Alcohol: above limits', 'vs. none in past year', 'the above-limits category compared with no drinking in the past year', .0141997, .0084437, .0122502],
  ['Smoking: former', 'vs. never', 'former compared with never smokers', -.0075963, .0081975, -.0024281],
  ['Smoking: current', 'vs. never', 'current compared with never smokers', -.0161012, .0086632, -.0031647]
];
const pct = b => 100 * Math.expm1(b),
  pos = x => 100 * (x + 8) / 16;
const critical = 1.961388; // two-sided 95% t critical value, 1667 residual degrees of freedom
const surveySE = {
  'Age': 0.0022279,
  'BMI': 0.0025269,
  'Sex': 0.0072245,
  'HDL': 0.0027104,
  'Triglycerides': 0.0051680,
  'Systolic BP': 0.0023212,
  'LDL': 0.0009414,
  'Activity: some': 0.0096226,
  'Activity: inactive': 0.0092963,
  'Alcohol: within limits': 0.0113895,
  'Alcohol: above limits': 0.0119580,
  'Smoking: former': 0.0086306,
  'Smoking: current': 0.0073949
};

function getCI(term, method) {
  const isSurvey = method === 'survey';
  const beta = isSurvey ? term[5] : term[3];
  const se = isSurvey ? surveySE[term[0]] : term[4];
  const tCritical = isSurvey ? 4.30265273 : critical;
  const margin = tCritical * se;

  return [pct(beta - margin), pct(beta + margin)];
}
let fit = 'ols',
  picked = 0,
  allTerms = false;
function selectedTerm(i) {
  picked = i;
  const t = terms[i],
    v = pct(t[fit === 'ols' ? 3 : 5]);
  $('factor').textContent = t[0];
  $('effect').textContent = sign(v) + '%';
  $('interpret').textContent = 'Adjusted geometric mean fasting glucose was ' + Math.abs(v).toFixed(2) + '% ' + (v < 0 ? 'lower' : 'higher') + ' for ' + t[2] + ', holding the other predictors constant.';
  const [lower, upper] = getCI(t, fit);
  $('interval').textContent = '95% confidence interval: ' + sign(lower) + '% to ' + sign(upper) + '%.';
  Array.from($('coefs').children).forEach((b, j) => b.setAttribute('aria-pressed', j === i));
}
function coefPlot() {
  const rows = $('coefs');
  rows.replaceChildren();
  terms.slice(0, allTerms ? terms.length : 5).forEach((t, i) => {
    const v = pct(t[fit === 'ols' ? 3 : 5]),
      b = btn('coefrow', {
        'aria-pressed': 'false'
      }),
      lbl = make('', ''),
      strong = document.createElement('strong');
    strong.textContent = t[0];
    lbl.append(strong, make('unit', t[1]));
    const rail = make('rail', '');
    rail.setAttribute('aria-hidden', 'true');
    
    const [lower, upper] = getCI(t, fit);
    const lo = pos(lower);
    const hi = pos(upper);

    const ci = make('interval', '');
    ci.style.left = lo + '%';
    ci.style.width = (hi - lo) + '%';
    rail.append(ci);
    
    const dot = make('point', '');
    dot.style.left = pos(v) + '%';
    rail.append(dot);
    b.append(lbl, rail, make('value', sign(v) + '%'));
    b.onclick = () => selectedTerm(i);
    rows.append(b);
  });
  $('plot-info').textContent = 'Dots: adjusted estimates. Lines: 95% confidence intervals. Zero means no difference.';
  $('more-terms').textContent = allTerms ? 'Show five featured contrasts' : 'Show all 13 contrasts';
  $('more-terms').setAttribute('aria-expanded', allTerms);
  selectedTerm(!allTerms && picked > 4 ? 0 : picked);
}
$('methods').querySelectorAll('button').forEach(b => b.onclick = () => {
  fit = b.dataset.fit;
  $('methods').querySelectorAll('button').forEach(k => k.setAttribute('aria-pressed', k === b));
  coefPlot();
});
$('more-terms').onclick = () => {
  allTerms = !allTerms;
  coefPlot();
};
coefPlot();

// Prediction: performance on the test set.
// label, n, observed mean, predicted mean, test RMSE, signed bias (predicted minus observed)
const groups = [
  ['<100', 138, 93.754, 101.575, 10.399, 7.821],
  ['100 to <126', 183, 108.235, 106.016, 7.649, -2.219],
  ['≥126', 17, 153.706, 109.501, 61.848, -44.205]
];
const nTest = groups.reduce((a, g) => a + g[1], 0),
  overallMean = k => groups.reduce((a, g) => a + g[1] * g[k], 0) / nTest;
const testAll = ['All ranges', nTest, overallMean(2), overallMean(3), 16.3774, -.2313],
  meanPos = x => (x - 90) * 100 / 70;
function range(i) {
  const g = i === -1 ? testAll : groups[i];
  Array.from($('ranges').children).forEach((b, k) => b.setAttribute('aria-pressed', k === i + 1));
  Array.from($('meanrows').children).forEach((b, k) => b.setAttribute('aria-pressed', k === i));
  $('g-eyebrow').textContent = (i === -1 ? 'All ranges' : g[0] + ' mg/dL') + ' · n = ' + g[1];
  $('g-bias').textContent = sign(g[5], 1);
  $('g-desc').textContent = 'mg/dL mean error. On average the model predicted ' + (g[5] < 0 ? 'below' : 'above') + ' the observed value.';
  $('g-obs').textContent = g[2].toFixed(1) + ' mg/dL';
  $('g-pred').textContent = g[3].toFixed(1) + ' mg/dL';
  $('g-rmse').textContent = g[4].toFixed(1) + ' mg/dL';
  $('g-note').textContent = i === 2 ? 'Only 17 test participants were in this range. This describes this sample; the size of the error is uncertain.' : i === -1 ? 'Overprediction and underprediction can cancel. Select a measured range to see what the overall average hides.' : 'This range is defined by observed glucose. The difference summarizes this group in this test set.';
}
['All ranges', ...groups.map(g => g[0] + ' mg/dL')].forEach((s, k) => {
  const b = btn('pill', {
    'aria-pressed': 'false'
  });
  b.textContent = s;
  b.onclick = () => range(k - 1);
  $('ranges').append(b);
});
groups.forEach((g, i) => {
  const b = btn('grow', {
      'aria-pressed': 'false',
      'aria-label': g[0] + ' mg/dL: observed ' + g[2].toFixed(1) + ', predicted ' + g[3].toFixed(1) + ', ' + g[1] + ' participants'
    }),
    lbl = make('', ''),
    s = document.createElement('strong');
  s.textContent = g[0] + ' mg/dL';
  lbl.append(s, make('unit', 'n = ' + g[1]));
  const rail = make('means', '');
  rail.setAttribute('aria-hidden', 'true');
  const a = meanPos(g[2]),
    z = meanPos(g[3]),
    line = make('connector', ''),
    ob = make('obs', ''),
    pr = make('pred', '');
  line.style.left = Math.min(a, z) + '%';
  line.style.width = Math.abs(a - z) + '%';
  ob.style.left = a + '%';
  pr.style.left = z + '%';
  rail.append(line, ob, pr);
  b.append(lbl, rail);
  b.onclick = () => range(i);
  $('meanrows').append(b);
});
range(2);

// Columns: model name, mean CV RMSE, test RMSE and test MAE.
const scores = [
  ['Parsimonious', 17.3341, 16.3774, 8.8918],
  ['Nonlinear', 17.4432, 16.3811, 8.7806],
  ['Reduced', 17.3736, 16.3821, 8.8978],
  ['Full', 17.4098, 16.4610, 8.9191],
  ['Demographics', 17.8576, 16.9406, 9.0265],
  ['Mean-only baseline', 18.2788, 17.6405, 9.8426]
];
scores.forEach(row => {
  const tr = document.createElement('tr');
  row.forEach((v, i) => {
    const c = document.createElement(i ? 'td' : 'th');
    if (!i) c.scope = 'row';
    c.textContent = i ? v.toFixed(2) : v;
    tr.append(c);
  });
  $('model-data').append(tr);
});

// Navigation between the three sections.
const routes = ['sample', 'associations', 'prediction'];
function navigate(moveFocus) {
  const key = location.hash.slice(1);
  if (key === 'content') return;
  const k = routes.includes(key) ? key : 'sample';
  routes.forEach(id => $(id).hidden = id !== k);
  document.querySelectorAll('nav a').forEach(a => {
    if (a.hash === '#' + k) a.setAttribute('aria-current', 'page');else a.removeAttribute('aria-current');
  });
  if (moveFocus) {
    $(k).querySelector('h1').focus({
      preventScroll: true
    });
    window.scrollTo(0, 0);
  }
}
window.addEventListener('hashchange', () => navigate(true));
navigate(false);
