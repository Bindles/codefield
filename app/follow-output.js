export function followOutput(container,controls,{follow=true}={}){
  let following=follow,automatic=false;
  const button=document.createElement('button');button.type='button';button.className='output-latest';button.textContent='↓ Latest';button.hidden=true;controls.append(button);
  function move(){automatic=true;container.scrollTop=container.scrollHeight;requestAnimationFrame(()=>{automatic=false;});}
  container.addEventListener('scroll',()=>{if(automatic)return;following=container.scrollHeight-container.clientHeight-container.scrollTop<24;button.hidden=following;},{passive:true});
  button.onclick=()=>{following=true;button.hidden=true;move();};
  let frame=0;
  const schedule=()=>{
    if(frame)return;
    frame=requestAnimationFrame(()=>{frame=0;if(following)move();else button.hidden=false;});
  };
  const observer=new MutationObserver(schedule);
  observer.observe(container,{childList:true,subtree:true,characterData:true});
  return ()=>{observer.disconnect();if(frame)cancelAnimationFrame(frame);button.remove();};
}
