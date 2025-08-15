
// Utilities
const fmtINR = (n) => {
  if (isNaN(n)) return '—';
  const neg = n < 0 ? '-' : '';
  n = Math.abs(Math.round(n));
  // Indian numbering format
  const s = n.toString();
  const last3 = s.slice(-3);
  const other = s.slice(0, -3);
  const withCommas = other.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + (other ? ',' : '') + last3;
  return '₹' + neg + withCommas;
};

// Tabs
document.querySelectorAll('.tab').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(b=>b.classList.remove('active'));
    document.querySelectorAll('.calc-panel').forEach(p=>p.classList.remove('active'));
    btn.classList.add('active');
    document.querySelector('#panel-' + btn.dataset.tab).classList.add('active');
  });
});

// Offerings 'Read more'
document.querySelectorAll('.ghost').forEach(btn => {
  btn.addEventListener('click', () => {
    btn.classList.toggle('active');
    document.getElementById('more-' + btn.dataset.more).style.display =
      btn.classList.contains('active') ? 'block' : 'none';
  });
});

// ----- Goal -> SIP -----
const goalTarget = document.getElementById('goalTarget');
const goalTargetInput = document.getElementById('goalTargetInput');
const goalYears = document.getElementById('goalYears');
const goalYearsVal = document.getElementById('goalYearsVal');
const goalRate = document.getElementById('goalRate');
const goalRateVal = document.getElementById('goalRateVal');
const goalSIPVal = document.getElementById('goalSIPVal');
const goalLumpVal = document.getElementById('goalLumpVal');
const goalChart = document.getElementById('goalChart');

const syncGoalTarget = (v) => {
  goalTarget.value = v;
  goalTargetInput.value = v;
};

[goalTarget, goalTargetInput].forEach(el => {
  el.addEventListener('input', () => syncGoalTarget(el.value));
  el.addEventListener('change', () => computeGoal());
});
[goalYears, goalRate].forEach(el => {
  el.addEventListener('input', () => {
    if (el === goalYears) goalYearsVal.textContent = el.value;
    if (el === goalRate) goalRateVal.textContent = el.value;
    computeGoal();
  });
});

function computeGoal(){
  const FV = +goalTarget.value;
  const years = +goalYears.value;
  const R = +goalRate.value / 100;

  // Monthly SIP needed (FV of annuity due)
  const i = R / 12;
  const n = years * 12;
  const factor = ((Math.pow(1+i, n) - 1) * (1+i)) / i;
  const sip = FV / factor;

  // Lumpsum needed now (annual compounding)
  const PV = FV / Math.pow(1+R, years);

  goalSIPVal.textContent = fmtINR(sip) + ' per month';
  goalLumpVal.textContent = fmtINR(PV);

  drawSmoothProjection(goalChart, years, PV, R, true);
}

function drawSmoothProjection(svg, years, pv, R, showDots=false){
  const w = 680, h = 300, padL=48, padR=18, padT=18, padB=30;
  svg.innerHTML = '';

  // Build values annually
  const xs = [], ys = [];
  let max = 0;
  for (let t=0; t<=years; t++){
    const val = pv * Math.pow(1+R, t);
    xs.push(t);
    ys.push(val);
    if (val > max) max = val;
  }
  max = max * 1.05;

  // scales
  const x = (t)=> padL + (t/years) * (w - padL - padR);
  const y = (v)=> padT + (1 - (v/max)) * (h - padT - padB);

  // grid
  const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  g.setAttribute('stroke', '#e7eef7');
  g.setAttribute('stroke-width', '1');
  for (let k=1;k<=4;k++){
    const yy = padT + k*(h-padT-padB)/5*1.2; // just even grid
  }
  svg.appendChild(g);

  // axis ticks labels
  const axis = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  axis.setAttribute('stroke', '#d9e2f2');
  axis.setAttribute('fill', '#8aa0bd');
  axis.setAttribute('font-size', '11');
  axis.setAttribute('font-weight', '600');

  // y ticks (5)
  for (let k=0;k<=5;k++){
    const v = max * k/5;
    const yy = y(v);
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    line.setAttribute('x1', padL); line.setAttribute('y1', yy);
    line.setAttribute('x2', w-padR); line.setAttribute('y2', yy);
    line.setAttribute('stroke', '#eef3fb');
    svg.appendChild(line);

    const lbl = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    lbl.setAttribute('x', 6);
    lbl.setAttribute('y', yy+4);
    lbl.textContent = fmtINR(v);
    lbl.setAttribute('fill', '#7c8faa');
    lbl.setAttribute('font-size', '10');
    svg.appendChild(lbl);
  }

  // x ticks yearly
  for (let t=0; t<=years; t+= Math.max(1, Math.floor(years/6)) ){
    const xx = x(t);
    const lbl = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    lbl.setAttribute('x', xx);
    lbl.setAttribute('y', h-6);
    lbl.setAttribute('text-anchor', 'middle');
    lbl.textContent = t + 'Y';
    lbl.setAttribute('fill', '#7c8faa');
    lbl.setAttribute('font-size', '10');
    svg.appendChild(lbl);
  }

  // path
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  let d = `M ${x(xs[0])} ${y(ys[0])}`;
  for (let i=1;i<xs.length;i++){
    const cx = x(xs[i-1]) + (x(xs[i]) - x(xs[i-1]))/2;
    d += ` Q ${cx} ${y(ys[i-1])}, ${x(xs[i])} ${y(ys[i])}`;
  }
  path.setAttribute('d', d);
  path.setAttribute('fill', 'none');
  path.setAttribute('stroke', '#3867fa');
  path.setAttribute('stroke-width', '3');
  svg.appendChild(path);

  if (showDots){
    const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    dot.setAttribute('cx', x(xs[years])); dot.setAttribute('cy', y(ys[years]));
    dot.setAttribute('r', 3.5); dot.setAttribute('fill', '#3867fa');
    svg.appendChild(dot);
  }
}

syncGoalTarget(goalTarget.value);
computeGoal();

// ----- SIP future value -----
const sipAmt = document.getElementById('sipAmt');
const sipAmtRange = document.getElementById('sipAmtRange');
const sipYears = document.getElementById('sipYears');
const sipYearsVal = document.getElementById('sipYearsVal');
const sipRate = document.getElementById('sipRate');
const sipRateVal = document.getElementById('sipRateVal');
const sipFuture = document.getElementById('sipFuture');
const sipChart = document.getElementById('sipChart');

function syncSip(v){sipAmt.value=v;sipAmtRange.value=v; computeSIP();}
[sipAmt, sipAmtRange].forEach(el => el.addEventListener('input', ()=>syncSip(el.value)));
[sipYears, sipRate].forEach(el => el.addEventListener('input', ()=>{
  if (el===sipYears) sipYearsVal.textContent = el.value;
  if (el===sipRate) sipRateVal.textContent = el.value;
  computeSIP();
}));
function computeSIP(){
  const A = +sipAmt.value;
  const years = +sipYears.value;
  const R = +sipRate.value / 100;

  const i = R/12, n=years*12;
  const FV = A * (((Math.pow(1+i, n) - 1) * (1+i))/i);

  sipFuture.textContent = fmtINR(FV);
  drawSmoothProjection(sipChart, years, A * ((1+i)/i), R, false); // approximate line
}
syncSip(sipAmt.value);

// ----- Lumpsum future value -----
const lumpAmt = document.getElementById('lumpAmt');
const lumpAmtRange = document.getElementById('lumpAmtRange');
const lumpYears = document.getElementById('lumpYears');
const lumpYearsVal = document.getElementById('lumpYearsVal');
const lumpRate = document.getElementById('lumpRate');
const lumpRateVal = document.getElementById('lumpRateVal');
const lumpFuture = document.getElementById('lumpFuture');
const lumpChart = document.getElementById('lumpChart');

function syncLump(v){lumpAmt.value=v;lumpAmtRange.value=v; computeLump();}
[lumpAmt, lumpAmtRange].forEach(el=>el.addEventListener('input', ()=>syncLump(el.value)));
[lumpYears, lumpRate].forEach(el=>el.addEventListener('input', ()=>{
  if (el===lumpYears) lumpYearsVal.textContent = el.value;
  if (el===lumpRate) lumpRateVal.textContent = el.value;
  computeLump();
}));

function computeLump(){
  const P = +lumpAmt.value;
  const years = +lumpYears.value;
  const R = +lumpRate.value / 100;
  const FV = P * Math.pow(1+R, years);
  lumpFuture.textContent = fmtINR(FV);
  drawSmoothProjection(lumpChart, years, P, R, false);
}
syncLump(lumpAmt.value);
