/* Pairing engine for Tennis Mixer and Padel Mixer. Tennis rules come from "Prompt for Order of Play":
   no repeat partners, no repeat opponents, balanced team levels, men's / mixed doubles,
   one women's doubles round when there are more than 4 women, varied courts.
   Padel ("Padel Mixer Prompt For Order of Play") uses opt.womensRound=false and opt.levelMix=true:
   women's, men's and mixed doubles are all fine, and each player gets partners of different levels.
   Resting turns are shared so nobody rests twice before everyone has rested once. */
(function(root){
const PART=1000,OPP=150,BOTH=25,WD=500,EXTRAWD=15,REST=3000,MIX=6;
const genderCost=(a,b,c,d)=>{const x=a+b,y=c+d; // number of women in each team
  if(x===y)return 0; return Math.abs(x-y)===2?400:60};
const balCost=d=>d<.01?0:d<=.5?2:d<=1?20:d<=1.5?80:200;
function build(players,courts,rounds,opt){
  opt=opt||{};const rnd=opt.random||Math.random,N=players.length,C=Math.min(courts,Math.floor(N/4));
  if(C<1)throw new Error("At least 4 players are needed.");
  const W=players.map(p=>p.gender==="F"?1:0),L=players.map(p=>+p.level),women=W.reduce((a,b)=>a+b,0);
  const S=4*C,restN=N-S,wdRule=opt.womensRound!==false,needWD=wdRule&&women>4,totalRest=restN*rounds,lo=Math.floor(totalRest/N);
  const pt=new Int16Array(N*N),op=new Int16Array(N*N),rest=new Int16Array(N);
  // how often each player has had a partner of each level
  const mix=!!opt.levelMix,LV=[...new Set(L)],K=LV.length,LI=L.map(x=>LV.indexOf(x)),pl=new Int16Array(N*K);
  function cost(g){
    if(mix)pl.fill(0);
    pt.fill(0);op.fill(0);rest.fill(0);let c=0,wdRounds=0,wdCourts=0,best=0;
    for(let r=0;r<rounds;r++){const q=g[r];let wd=0,wIn=0;
      for(let k=0;k<S;k+=4){const a=q[k],b=q[k+1],x=q[k+2],y=q[k+3];
        const w=W[a]+W[b]+W[x]+W[y];wIn+=w;if(w===4)wd++;
        c+=genderCost(W[a],W[b],W[x],W[y])+balCost(Math.abs(L[a]+L[b]-L[x]-L[y]));
        const P=(i,j)=>{const z=i<j?i*N+j:j*N+i;if(pt[z]++)c+=PART;if(op[z])c+=BOTH;if(mix){c+=MIX*(pl[i*K+LI[j]]++ +pl[j*K+LI[i]]++)}};
        const O=(i,j)=>{const z=i<j?i*N+j:j*N+i;if(op[z]++)c+=OPP;if(pt[z])c+=BOTH};
        P(a,b);P(x,y);O(a,x);O(a,y);O(b,x);O(b,y)}
      for(let k=S;k<N;k++)rest[q[k]]++;
      if(wd){wdCourts+=wd;if(wd>=Math.floor(wIn/4))wdRounds++;best=Math.max(best,wd)}}
    if(needWD){if(!wdRounds)c+=WD;c+=EXTRAWD*(wdCourts-best)}
    else if(wdRule)c+=EXTRAWD*wdCourts;
    for(let i=0;i<N;i++){const e=rest[i]-lo;if(e<0)c+=REST*-e;else if(e>1)c+=REST*(e-1)}
    return c}
  // vary the courts: reorder matches inside each round (does not change who plays whom)
  const seen=G=>{const m=new Int16Array(N*C);let c=0;G.forEach(q=>{for(let k=0;k<S;k++){const z=q[k]*C+(k>>2);c+=m[z];m[z]++}});return c};
  function spread(G){let cg=G,cc=seen(G);if(C<2)return[cg,cc];
    for(let run=0;run<6;run++){const g=G.map(x=>x.slice());let c=seen(g);
      for(let s=0;s<700;s++){const q=g[Math.floor(rnd()*rounds)],a=Math.floor(rnd()*C),b=Math.floor(rnd()*C);if(a===b)continue;
        const sw=()=>{for(let k=0;k<4;k++){const t=q[4*a+k];q[4*a+k]=q[4*b+k];q[4*b+k]=t}};sw();const n=seen(g);
        if(n<=c||rnd()<Math.exp((c-n)/(1.6-s/500)))c=n;else sw();
        if(c<cc){cc=c;cg=g.map(x=>x.slice())}}}
    return[cg,cc]}
  let cg=null,top=Infinity;const t0=Date.now(),budget=opt.ms||3000;
  for(let run=0;run<(opt.runs||60);run++){
    const order=[...Array(N).keys()];for(let i=N-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[order[i],order[j]]=[order[j],order[i]]}
    // start with a fair resting rota
    const g=[];for(let r=0;r<rounds;r++){const out=[];for(let i=0;i<restN;i++)out.push(order[(r*restN+i)%N]);
      const inn=order.filter(x=>!out.includes(x));for(let i=inn.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[inn[i],inn[j]]=[inn[j],inn[i]]}
      g.push(inn.concat(out))}
    let c=cost(g),T=120,bC=c,bG=g.map(x=>x.slice());const steps=45000,cool=Math.pow(.4/T,1/steps);
    for(let s=0;s<steps;s++){T*=cool;const q=g[Math.floor(rnd()*rounds)],i=Math.floor(rnd()*S),j=Math.floor(rnd()*N);if(j===i)continue;
      const u=q[i];q[i]=q[j];q[j]=u;const n=cost(g);
      if(n<=c||rnd()<Math.exp((c-n)/T)){c=n;if(c<bC){bC=c;bG=g.map(x=>x.slice())}}else{q[j]=q[i];q[i]=u}}
    const[v,vc]=spread(bG),t=bC+2*vc;if(t<top){top=t;cg=v}
    if(Date.now()-t0>budget)break}
  const nm=i=>players[i].name;
  return{rounds:cg.map(q=>{const ct=[];for(let k=0;k<S;k+=4)ct.push([[nm(q[k]),nm(q[k+1])],[nm(q[k+2]),nm(q[k+3])]]);return{rest:q.slice(S).map(nm),courts:ct}})}}
function check(plan,players){
  const P={};players.forEach(p=>P[p.name]=p);const pt={},op={},ct={},rs={};let maxDiff=0,uneven=0,wd=[];
  const key=(a,b)=>[a,b].sort().join(" & ");
  plan.rounds.forEach((r,ri)=>{r.rest.forEach(n=>rs[n]=(rs[n]||0)+1);
    r.courts.forEach((m,c)=>{const[A,B]=m;[A,B].forEach(t=>{const k=key(...t);pt[k]=(pt[k]||0)+1});
      A.forEach(a=>B.forEach(b=>{const k=key(a,b);op[k]=(op[k]||0)+1}));
      m.flat().forEach(n=>{ct[n]=ct[n]||{};ct[n][c]=(ct[n][c]||0)+1});
      if(m.flat().every(n=>P[n])){const s=t=>t.reduce((x,n)=>x+ +P[n].level,0),w=t=>t.filter(n=>P[n].gender==="F").length;
        maxDiff=Math.max(maxDiff,Math.abs(s(A)-s(B)));if(w(A)!==w(B))uneven++;if(w(A)+w(B)===4)wd.push(ri+1)}})});
  const lv={};plan.rounds.forEach(r=>r.courts.forEach(m=>m.forEach(([a,b])=>{if(P[a]&&P[b]){(lv[a]=lv[a]||new Set()).add(+P[b].level);(lv[b]=lv[b]||new Set()).add(+P[a].level)}})));
  const rep=o=>Object.keys(o).filter(k=>o[k]>1);
  const restCounts=players.map(p=>rs[p.name]||0);
  return{mixedPartners:Object.values(lv).filter(x=>x.size>1).length,partners:rep(pt),opponents:rep(op),maxDiff,uneven,womens:[...new Set(wd)],women:players.filter(p=>p.gender==="F").length,
    courtRepeats:Object.values(ct).reduce((x,o)=>x+Object.values(o).reduce((y,v)=>y+v-1,0),0),allDiffCourts:Object.values(ct).filter(o=>Object.values(o).every(v=>v===1)).length,total:players.length,
    restMin:Math.min(...restCounts),restMax:Math.max(...restCounts)}}
root.TennisPairing={build,check};
if(typeof module!=="undefined")module.exports=root.TennisPairing;
})(typeof window!=="undefined"?window:globalThis);
