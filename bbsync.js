/* Orbit: Blackboard sync. Loaded by the "Sync to Orbit" bookmark on ccsu.blackboard.com.
   Reads your own classes, grades and submissions with your Blackboard session and hands them to your Orbit tab.
   Nothing is sent anywhere else. */
(async function(){
var H='ccsu.blackboard.com',S=(document.currentScript&&document.currentScript.src)||'',BASE=S.replace(/bbsync\.js.*$/,'')||'https://jakesperry12-lang.github.io/orbit/',O=new URL(BASE).origin,U=BASE+'?bbimport=1';
if(location.hostname!==H){alert('Open CCSU Blackboard (ccsu.blackboard.com) and sign in, then click this bookmark again.');return;}
var w=window.__orbitWin&&!window.__orbitWin.closed?window.__orbitWin:window.open(U,'orbit-bb');
var b=document.getElementById('orbit-bb-box')||document.createElement('div');b.id='orbit-bb-box';
b.setAttribute('style','position:fixed;z-index:2147483647;right:18px;bottom:18px;max-width:340px;padding:14px 16px;border-radius:14px;background:#0f1730;color:#fff;font:600 14px/1.4 -apple-system,system-ui,sans-serif;box-shadow:0 18px 50px rgba(0,0,0,.4)');
b.textContent='Orbit: reading your classes and grades…';document.body.appendChild(b);
function say(t,ms){b.textContent='Orbit: '+t;if(ms)setTimeout(function(){b.remove();},ms);}
async function get(p){var r=await fetch('https://'+H+p,{headers:{Accept:'application/json'},credentials:'include'});var ty=r.headers.get('content-type')||'';if(r.status===401||r.status===403||ty.indexOf('json')<0)throw new Error('login');if(!r.ok)throw new Error('Blackboard returned '+r.status);return r.json();}
try{
var me=await get('/learn/api/v1/users/me');
var mem=await get('/learn/api/v1/users/'+me.id+'/memberships?expand=course.effectiveAvailability&includeCount=true&limit=1000');
var now=Date.now(),day=864e5;
var courses=(mem.results||[]).filter(function(m){return m.course&&!m.course.isOrganization&&m.course.term&&m.course.term.startDate&&m.course.term.endDate&&new Date(m.course.term.endDate).getTime()>now-21*day&&new Date(m.course.term.startDate).getTime()<now+45*day;}).map(function(m){return{bbId:m.course.id,displayName:m.course.displayName||m.course.name||'',url:m.course.externalAccessUrl||('https://'+H+'/ultra/courses/'+m.course.id+'/outline'),term:m.course.term.name,termStart:m.course.term.startDate,termEnd:m.course.term.endDate};});
var columns=[];
for(var i=0;i<courses.length;i++){var c=courses[i];say('reading '+(c.displayName||'a class')+'…');try{var off=0;for(var pg=0;pg<10;pg++){var g=await get('/learn/api/v1/courses/'+c.bbId+'/gradebook/grades?userId='+me.id+'&limit=100&offset='+off+'&expand=column&includeNoGradeItems=true&skipExternalGrade=true&skipKnowledgeCheck=true');var rs=g.results||[];for(var j=0;j<rs.length;j++){var r=rs[j],col=r.column;if(!col||col.deleted||col.visible===false||col.calculationType!=='NON_CALCULATED')continue;var st=r.submissionStatus&&r.submissionStatus.status;columns.push({courseBbId:c.bbId,title:col.columnName||col.effectiveColumnName||'',due:col.dueDate||null,possible:col.possible!=null?col.possible:(r.pointsPossible!=null?r.pointsPossible:null),score:r.status==='GRADED'&&r.displayGrade&&r.displayGrade.score!=null?Number(r.displayGrade.score):null,exempt:!!r.isExempt,submitted:!!(r.lastAttemptId||r.lastAttempt)||st==='GRADED'||st==='NEEDS_GRADING'||r.status==='GRADED'||r.status==='NEEDS_GRADING'});}if(!g.paging||!g.paging.nextPage||!rs.length)break;off+=rs.length;}}catch(e){if(e.message==='login')throw e;}}
var ids={};courses.forEach(function(c){ids[c.bbId]=1;});var cal=[];
if(courses.length){var since=Math.min.apply(null,courses.map(function(c){return new Date(c.termStart).getTime();})),until=Math.max.apply(null,courses.map(function(c){return new Date(c.termEnd).getTime();}));while(since<until){var end=Math.min(since+40*day,until);var it=await get('/learn/api/v1/calendars/calendarItems?since='+new Date(since).toISOString()+'&until='+new Date(end).toISOString());(it.results||[]).forEach(function(x){if(ids[x.calendarId]&&x.dynamicCalendarItemProps)cal.push({courseBbId:x.calendarId,title:x.title,due:x.endDate});});since=end;}}
var msg={type:'orbit-bb-sync',v:1,result:{ok:true,courses:courses,columns:columns,calendar:cal}};
var acked=false,n=0;
window.addEventListener('message',function(e){if(e.origin===O&&e.data&&e.data.type==='orbit-bb-ack'){acked=true;say(e.data.text||'synced ✓',6000);}});
say('sending '+courses.length+' classes to Orbit… (sign in there if it asks)');
var t=setInterval(function(){if(acked||n++>180){clearInterval(t);if(!acked)say('Orbit didn’t answer. Open Orbit, sign in, then click the bookmark again.',9000);return;}if(!w||w.closed){w=null;}if(w)w.postMessage(msg,O);},1000);
}catch(e){say(e.message==='login'?'sign in to Blackboard first, then click the bookmark again.':e.message,9000);}
})();
