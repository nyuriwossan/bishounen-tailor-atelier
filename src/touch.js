// Ordinary choices, accessory categories and memo controls activate on a single, stationary touch release. Native click
// remains the path for keyboard, mouse and assistive technology. Do not trap scroll.
export function installChoiceTouch(app,activate) {
 let pending=null,recent=null;
 const button=e=>e.target?.closest?.('[data-action="choose"],[data-action="acc-picker"],[data-action="acc-category"],[data-action="board-remove"],[data-action="board-lock"],[data-action="board-reroll"],[data-action="board-undo"],[data-action="reroll-category"],[data-action="board-exclude"],[data-action="dictionary-toggle"],[data-action="gacha-base"],.gacha-dock button[data-action="reroll-all"],.gacha-dock button[data-action="undo"]');
 const clear=()=>{pending=null;};
 app.addEventListener('pointerdown',e=>{
  if(e.pointerType!=='touch'){clear();recent=null;return;}
  recent=null;
  if(e.isPrimary===false){clear();return;}
  const b=button(e);
  pending=b&&!b.disabled?{b,pointerId:e.pointerId,x:e.clientX,y:e.clientY}:null;
 },{passive:true});
 app.addEventListener('pointermove',e=>{
  if(pending?.pointerId===e.pointerId&&Math.hypot(e.clientX-pending.x,e.clientY-pending.y)>12)clear();
 },{passive:true});
 app.addEventListener('pointercancel',clear,{passive:true});
 app.addEventListener('pointerup',e=>{
  const p=pending;clear();
  if(!p||p.pointerId!==e.pointerId||e.pointerType!=='touch'||e.isPrimary===false||Math.hypot(e.clientX-p.x,e.clientY-p.y)>12||p.b.disabled)return;
  const r=p.b.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)return;
  if(e.cancelable)e.preventDefault();
  activate(p.b,true);
  recent={x:e.clientX,y:e.clientY,time:Date.now()};
 },{passive:false});
 // A compatibility click may arrive after the selected cards have been rerendered.
 // Suppress that click only, not a second deliberately tapped choice or a keyboard click.
 return e=>{
  if(recent&&Date.now()-recent.time<700&&e.detail>0&&Math.hypot(e.clientX-recent.x,e.clientY-recent.y)<25){
   recent=null;e.preventDefault?.();return true;
  }
  return false;
 };
}
