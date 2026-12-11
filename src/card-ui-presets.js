// Local presentation only: no state, protocol, art or global theme changes.
export function attachCardUiPreset(root,gameId,{defaultPreset=2,onChange=()=>{},css=''}={}){
 const doc=root.ownerDocument,key='ba-card-ui-preset:'+gameId;
 const read=()=>{try{const v=doc.defaultView.localStorage.getItem(key);return v==='1'||v==='2'?Number(v):defaultPreset;}catch{return defaultPreset;}};
 let current=read(),disposed=false;
 root.dataset.cardUiPreset=String(current);
 const style=css?doc.createElement('style'):null;if(style){style.textContent=css;root.append(style);}
 const menu=doc.querySelector('.archive-play-menu .gp'),group=doc.createElement('div');
 group.className='ba-card-ui-preset-controls';group.setAttribute('role','group');group.setAttribute('aria-label','카드 UI 프리셋');
 Object.assign(group.style,{display:'grid',gridTemplateColumns:'repeat(2,minmax(0,1fr))',gap:'4px'});
 const label=doc.createElement('small');label.textContent='카드 UI';label.style.gridColumn='1/-1';group.append(label);
 const buttons=[1,2].map(n=>{const b=doc.createElement('button');b.type='button';b.textContent='UI '+n;b.title=n===1?'우노형':'파티게임형';b.addEventListener('click',()=>choose(n));group.append(b);return b;});
 function reflect(){buttons.forEach((b,i)=>{b.setAttribute('aria-pressed',String(current===i+1));b.style.outline=current===i+1?'2px solid currentColor':'';b.style.fontWeight=current===i+1?'900':'';});}
 function choose(n){if(disposed||current===n)return;current=n;root.dataset.cardUiPreset=String(n);try{doc.defaultView.localStorage.setItem(key,String(n));}catch{}reflect();onChange(n);}
 if(menu)menu.append(group);else{group.style.position='absolute';group.style.top='2px';group.style.right='2px';group.style.zIndex='9';root.append(group);}
 reflect();
 return {get current(){return current},dispose(){disposed=true;group.remove();style?.remove();}};
}

// The portrait is a decorative background on an existing public player panel.
// No additional DOM child, hidden hand access, or change to card reconciliation.
export function paintCardUiPortrait(panel,avatar){
 if(!panel||!avatar?.style)return;
 const image=avatar.style.backgroundImage||'none';
 panel.style.setProperty('--ba-card-ui-portrait',image);
 panel.style.setProperty('--ba-card-ui-portrait-size',avatar.matches?.('.ba-profile-standing,[data-ba-standing]')?'auto 145%':'auto 95%');
}
