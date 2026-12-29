'use strict';
// All personal fields remain local; this static website never calls fetch or external APIs.
(function(){
 const $=(id)=>document.getElementById(id);
 const STAGES=['定位','简历','渠道','面试','Offer','入职'];
 const STATUS=['已投递','已回复','已约面','面试中','Offer','已结束'];
 const K='how-to-get-offer.v1';
 const defaultData=()=>({version:1,done:[],jobs:[]});
 let originalRecovery=null,readFailed=false;
 function safeLoad(){
   try{
     const raw=localStorage.getItem(K);
     if(raw===null)return defaultData();
     try{const clean=validate(JSON.parse(raw));if(clean)return clean;}catch{}
     originalRecovery=raw;return defaultData();
   }catch{readFailed=true;return defaultData();}
 }
 function validate(v){if(!v||v.version!==1||!Array.isArray(v.done)||!Array.isArray(v.jobs)||v.jobs.length>5000||v.done.length>1000)return null;
  if(!v.done.every(x=>typeof x==='string'&&/^[A-Z0-9-]{1,14}$/.test(x)))return null;
  if(!v.jobs.every(x=>x&&typeof x.id==='string'&&x.id.length>0&&x.id.length<=90&&typeof x.company==='string'&&x.company.length<=80&&typeof x.role==='string'&&x.role.length<=80&&STATUS.includes(x.status)&&typeof x.date==='string'&&x.date.length<=30))return null;
  if(new Set(v.jobs.map(j=>j.id)).size!==v.jobs.length)return null;
  return {version:1,done:[...new Set(v.done.filter(id=>TASKS.some(t=>t.id===id)))],jobs:v.jobs.map(j=>({id:j.id.slice(0,90),company:j.company,role:j.role,status:j.status,date:j.date,maxRank:Number.isInteger(j.maxRank)&&j.maxRank>=0&&j.maxRank<=4?j.maxRank:(j.status==='已结束'?0:STATUS.indexOf(j.status))}))};}
 let store=safeLoad();
 let canSave=!readFailed&&originalRecovery===null;
 const openedTasks=new Set();
 function storageFeedback(){
   const recovering=originalRecovery!==null;
   $('storageWarning').classList.toggle('hidden',canSave&&!recovering);
   $('storageMessage').textContent=recovering?'旧记录格式异常，原始数据仍在本机，当前编辑不会覆盖它。请先下载原始记录；确认替换后才会写入当前内容。':(readFailed?'未能读取本机记录。当前编辑仅为草稿，不会覆盖旧记录，也不会自动保存。请先导出草稿；重新打开前请确认本机存储可用。':'当前浏览器无法读取或保存本机数据。请导出进度 JSON 手动备份。');
   $('recoveryActions').classList.toggle('hidden',!recovering);
 }
 function save(replaceRecovery=false){
   if((readFailed||originalRecovery!==null)&&!replaceRecovery){canSave=false;storageFeedback();return false;}
   try{localStorage.setItem(K,JSON.stringify(store));originalRecovery=null;readFailed=false;canSave=true;storageFeedback();return true;}
   catch{canSave=false;storageFeedback();return false;}
 }
 function el(tag,cls,txt){const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n;}
 function updateProgress(){const count=store.done.length;const pct=Math.round(count/TASKS.length*100);$('progressNum').textContent=count+' / '+TASKS.length;$('progressPct').textContent=pct+'%';$('progressFill').style.transform='scaleX('+pct/100+')';$('progressMeter').setAttribute('aria-valuenow',String(pct));const cells=document.querySelectorAll('.stage-count');
   STAGES.forEach((stage,i)=>{
     const items=TASKS.filter(t=>t.stage===stage);
     cells[i].textContent=items.filter(t=>store.done.includes(t.id)).length+' / '+items.length;
   });
 }
 function visibleTasks(){const q=$('taskSearch').value.trim().toLowerCase();const s=$('stageFilter').value;const pending=$('pendingOnly').checked;
  return TASKS.filter(t=>(s==='全部'||t.stage===s)&&(!pending||!store.done.includes(t.id))&&(!q||[t.title,t.do,t.done,t.stuck,t.stage,t.id,...[t.title,t.do,t.done,t.stuck].map(s=>window.guideTerm?.(s)||'')].join(' ').toLowerCase().includes(q)));}
 function renderTasks(){const matches=visibleTasks();$('taskCount').textContent=`显示 ${matches.length} 项 · 总计 ${TASKS.length} 项`;$('taskEmpty').classList.toggle('hidden',matches.length!==0);
 const box=$('taskList');for(const article of box.querySelectorAll('.task[data-task-id]')){if(article.querySelector('details').open)openedTasks.add(article.dataset.taskId);else openedTasks.delete(article.dataset.taskId);}box.replaceChildren();matches.forEach(task=>{const done=store.done.includes(task.id);const art=el('article','task'+(done?' is-done':''));art.dataset.taskId=task.id;const line=el('div','task-line');const input=el('input');input.type='checkbox';input.checked=done;input.id='check-'+task.id;input.setAttribute('aria-label','完成'+task.title);input.addEventListener('change',()=>{store.done=input.checked?[...new Set([...store.done,task.id])]:store.done.filter(i=>i!==task.id);save();updateProgress();if($('pendingOnly').checked&&input.checked){renderTasks();($('taskList').querySelector('input[type=checkbox]')||$('pendingOnly')).focus({preventScroll:true});}else art.classList.toggle('is-done',input.checked);});const block=el('div');block.style.flex='1';block.append(el('span','task-id',task.id+' · '+task.stage));const label=el('label','',task.title);label.htmlFor=input.id;block.append(label);line.append(input,block);const details=el('details');details.open=openedTasks.has(task.id);const sum=el('summary','', '查看步骤 / 完成标准 / 卡住怎么办');details.append(sum);[['执行','do'],['完成凭证','done'],['受阻处理','stuck']].forEach(([title,k])=>{const p=el('p');p.append(el('strong','',title+'：'),document.createTextNode(task[k]));details.append(p);});art.append(line,details);box.append(art);});}
 function renderJobs(){
 const box=$('jobRows');box.replaceChildren();for(const j of store.jobs){const tr=el('tr');tr.append(el('td','',j.company),el('td','',j.role));
 const statusCell=el('td'),sel=el('select');sel.setAttribute('aria-label','更新 '+j.company+' 的状态');sel.style.maxWidth='125px';STATUS.forEach(st=>{const op=el('option','',st);op.value=st;op.selected=(st===j.status);sel.append(op);});
 sel.addEventListener('change',()=>{j.status=sel.value;if(j.status!=='已结束')j.maxRank=Math.max(j.maxRank,STATUS.indexOf(j.status));save();updateFunnel();});statusCell.append(sel);tr.append(statusCell);
 tr.append(el('td','',j.date));const d=el('td');const btn=el('button','rm','删除');btn.type='button';btn.setAttribute('aria-label','删除记录 '+j.company+' '+j.role);btn.addEventListener('click',()=>{if(confirm((document.documentElement.lang==='en'?"Remove this job from the tracker?":'删除这条岗位记录？'))){store.jobs=store.jobs.filter(x=>x.id!==j.id);save();renderJobs();}});d.append(btn);tr.append(d);box.append(tr);}
 if(!store.jobs.length){const tr=el('tr');const td=el('td','','尚未添加岗位。上方录入一条即可开始。');td.colSpan=5;tr.append(td);box.append(tr);}
 updateFunnel();}
 function updateFunnel(){
 const n=store.jobs.length,active=store.jobs.filter(x=>x.status!=='已结束').length;
 const reached=(i)=>store.jobs.filter(x=>x.maxRank>=i).length;
 $('jobsAll').textContent=n;$('jobsActive').textContent=active;$('jobsInterview').textContent=reached(2);$('jobsOffer').textContent=reached(4);
 const b=$('funnelBars');b.replaceChildren();[['已投递',n],['曾收到有效回复',reached(1)],['曾约面',reached(2)],['曾实际面试',reached(3)],['曾到Offer阶段',reached(4)]].forEach(([title,count])=>{const item=el('div','bar-item'),head=el('div','bar-head');head.append(el('span','',title),el('b','',`${count} / ${n||0}`));const bg=el('div','bar-bg'),fg=el('div','bar-fg');fg.style.width=(n?Math.round(count/n*100):0)+'%';bg.append(fg);item.append(head,bg);b.append(item);});}
 $('taskSearch').addEventListener('input',renderTasks);
 $('stageFilter').addEventListener('change',renderTasks);
 $('pendingOnly').addEventListener('change',renderTasks);
 $('resetTaskFilters').addEventListener('click',()=>{$('taskSearch').value='';$('stageFilter').value='全部';$('pendingOnly').checked=false;renderTasks();$('taskSearch').focus();});
 const jobFields=[$('jobCompany'),$('jobRole')];
 const missing=el=>!el.value.trim();
 const formHint=el=>{
   const hint=document.createElement('span');
   hint.className='entry-hint';
   hint.id=el.id+'-hint';
   hint.setAttribute('role','alert');
   const company=el===$('jobCompany');
   hint.dataset.zh=company?'请填写公司名称或代号。':'请填写岗位名称。';
   hint.dataset.en=company?'Enter a company name or alias.':'Enter a job title.';
   hint.hidden=true;
   el.closest('label').append(hint);
   const show=()=>{
     hint.textContent=document.documentElement.lang==='en'?hint.dataset.en:hint.dataset.zh;
     hint.hidden=false;
     el.setAttribute('aria-invalid','true');
     el.setAttribute('aria-describedby',hint.id);
   };
   el.addEventListener('input',()=>{
     if(!missing(el)){
       hint.hidden=true;
       el.removeAttribute('aria-invalid');
       el.removeAttribute('aria-describedby');
     }
   });
   el.addEventListener('invalid',show);
   return show;
 };
 const showJobError=jobFields.map(formHint);
 $('jobForm').addEventListener('submit',(e)=>{e.preventDefault();const company=$('jobCompany').value.trim(),role=$('jobRole').value.trim();if(!company||!role){
   jobFields.forEach((el,i)=>{if(missing(el))showJobError[i]();});
   jobFields.find(missing).focus();
   return;
 }if(store.jobs.length>=5000){alert((document.documentElement.lang==='en'?"5,000 records reached. Export a backup before removing old records.":'最多保存5000条，请导出备份后删除旧数据。'));return;}const job={id:String(Date.now())+'-'+Math.random().toString(36).slice(2,9),company:company.slice(0,80),role:role.slice(0,80),status:$('jobStatus').value,date:new Date().toLocaleDateString('zh-CN'),maxRank:$('jobStatus').value==='已结束'?0:STATUS.indexOf($('jobStatus').value)};store.jobs.unshift(job);save();renderJobs();$('jobForm').reset();$('jobCompany').focus({preventScroll:true});});
 function download(name,mime,body){const a=document.createElement('a');const url=URL.createObjectURL(new Blob([body],{type:mime}));a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);}
 $('taskTxtExport').addEventListener('click',()=>{const visible=visibleTasks();const lines=['社招拿 Offer · 当前任务清单','作者：AI酋长Andy / 星觉科技','微信：AIPMAndy','个人官网：https://metaver.vip/','公司官网：https://www.a6no1.cn/','说明：仅导出当前筛选的公开任务内容，不包含个人岗位记录或薪酬输入。',`当前筛选共 ${visible.length} 项`,''];visible.forEach(t=>{lines.push(`[${store.done.includes(t.id)?'已完成':'未完成'}] ${t.id} · ${t.stage} · ${t.title}`,'执行：'+t.do,'凭证：'+t.done,'受阻：'+t.stuck,'');});download('offer-current-tasks.txt','text/plain;charset=utf-8','\ufeff'+lines.join('\r\n'));});
 $('downloadRecovery').addEventListener('click',()=>{if(originalRecovery!==null)download('offer-original-recovery.json','application/json;charset=utf-8',originalRecovery);});
 $('replaceRecovery').addEventListener('click',()=>{if(originalRecovery!==null&&confirm((document.documentElement.lang==='en'?"Replace unreadable records with the current page? Download the original records first.":'这将用当前页面内容替换旧的异常记录。请先下载原始记录。确认替换？')))save(true);});
 for(const id of ['backup','storageDraftBackup']) $(id).addEventListener('click',()=>download('offer-guide-backup.json','application/json;charset=utf-8',JSON.stringify({...store,exportedAt:new Date().toISOString()},null,2)));
 $('restore').addEventListener('change',async(e)=>{const file=e.target.files?.[0];if(!file)return;if(file.size>2000000){alert((document.documentElement.lang==='en'?"This file exceeds the 2 MB import limit.":'文件超过2MB，不予导入。'));e.target.value='';return;}try{const d=validate(JSON.parse(await file.text()));if(!d)throw Error('格式不正确');if(confirm((document.documentElement.lang==='en'?"Importing will replace your current tasks and job records. Continue?":'导入将覆盖当前任务与岗位记录，确认继续？'))){store=d;const persisted=save(true);updateProgress();renderTasks();renderJobs();alert(persisted?(document.documentElement.lang==='en'?"Imported and saved.":'已导入到当前浏览器。'):(document.documentElement.lang==='en'?"Imported, but not saved. Export a backup before leaving.":'已导入当前页面，但未保存成功，请备份。'));}}catch(err){alert(document.documentElement.lang==='en'?'Import failed. Choose a valid JSON backup from this guide.':'无法导入：'+err.message);}e.target.value='';});
 function csvEsc(s){let x=String(s??'');if(/^[\s]*[=+@\-]/.test(x))x="'"+x;return '"'+x.replace(/"/g,'""')+'"';}
 $('csvExport').addEventListener('click',()=>{const rows=[['公司','岗位','当前状态','曾达到最高阶段','录入日期'],...store.jobs.map(j=>[j.company,j.role,j.status,STATUS[j.maxRank]||'已投递',j.date])];download('job-pipeline.csv','text/csv;charset=utf-8','\ufeff'+rows.map(r=>r.map(csvEsc).join(',')).join('\r\n'));});
 $('clearTasks').addEventListener('click',()=>{if(confirm((document.documentElement.lang==='en'?"Clear all task checkmarks? Job records will be kept.":'确认清空全部任务勾选？岗位记录不会删除。'))){store.done=[];save();renderTasks();updateProgress();}});
 // A blank or invalid field is unknown, not zero. An ended application does not imply an Offer.
 const salaryIds=['aBase','aMonths','aStipend','aTarget','aCost','bBase','bMonths','bStipend','bTarget','bCost'];
 const values=()=>salaryIds.map(id=>$(id).value);
 let demoMode=false,salaryUndo=null;
 function amount(id,months=false,optional=false){
   const input=$(id),raw=input.value.trim();
   if(optional&&!raw&&!input.validity.badInput){input.removeAttribute('aria-invalid');return null;}
   const syntax=months?/^\d+(?:\.5|\.0)?$/:/^\d+(?:\.\d{1,2})?$/;
   const n=Number(raw);
   const ok=!!raw&&syntax.test(raw)&&Number.isFinite(n)&&(months?n>0&&n<=36:n>=0&&n<=1000000000)&&!input.validity.badInput;
   if(raw||input.validity.badInput)input.setAttribute('aria-invalid',String(!ok));else input.removeAttribute('aria-invalid');
   return ok?n:NaN;
 }
 function money(n){return n.toLocaleString('zh-CN',{maximumFractionDigits:2})+' 元';}
 function salary(){
   const any=salaryIds.some(id=>$(id).value.trim()||$(id).validity.badInput);
   $('salaryDemo').disabled=any;$('salaryClear').disabled=!any;
   $('salaryUndo').classList.toggle('hidden',salaryUndo===null);
   $('salaryMode').textContent=demoMode?'当前来自虚构教学示例（含可能修改的示例值）。清空后再录入真实数据。':'真实录入：未知留空，确认没有费用或补贴才填 0。目标奖金可不填。';
   const data=['a','b'].map(x=>{
     const base=amount(x+'Base'),months=amount(x+'Months',true),stipend=amount(x+'Stipend'),target=amount(x+'Target',false,true),cost=amount(x+'Cost');
     const valid=[base,months,stipend,cost].every(Number.isFinite)&&(target===null||Number.isFinite(target));
     return valid?{fixed:base*months+stipend,net:base*months+stipend-cost,variable:target}:null;
   });
   const d=$('salaryResults');d.replaceChildren();
   data.forEach((x,i)=>{
     const row=el('div','salary-row'),left=el('div');
     left.append(el('b','',i?'Offer B':'Offer A'));
     if(!x){left.append(el('div','fine','等待完整有效的确认金额。月数 0.5–36，按半月录入；金额最多两位小数。'));row.append(left,el('div','val','—'));}
     else{left.append(el('div','fine','年度固定现金 '+money(x.fixed)+' − 额外年成本；目标奖金 '+(x.variable===null?'未填写':money(x.variable))+'（不计入确定收入）'));row.append(left,el('div','val',money(x.net)));}
     d.append(row);
   });
   if(data.every(Boolean)){const diff=data[1].net-data[0].net;d.append(el('p','fine','B − A 的年度固定现金差：'+(diff>0?'+':'')+money(diff)+'。税前粗算，未计算个税、社保及其他利益。'));}
   else d.append(el('p','fine','两份 Offer 均填完整后，才显示年度固定现金差。'));
 }
 salaryIds.forEach(id=>$(id).addEventListener('input',()=>{salaryUndo=null;salary();}));
 $('salaryDemo').addEventListener('click',()=>{if(salaryIds.some(id=>$(id).value.trim()||$(id).validity.badInput))return;const sample=['20000','12','0','0','0','22000','13','0','10000','12000'];salaryIds.forEach((id,i)=>$(id).value=sample[i]);demoMode=true;salaryUndo=null;salary();});
 $('salaryClear').addEventListener('click',()=>{if(!confirm((document.documentElement.lang==='en'?"Clear pay inputs? You can undo this immediately.":'清空当前薪酬输入？可立即撤销。')))return;salaryUndo={values:values(),demoMode};salaryIds.forEach(id=>$(id).value='');demoMode=false;salary();$('salaryUndo').focus({preventScroll:true});});
 $('salaryUndo').addEventListener('click',()=>{if(!salaryUndo)return;salaryIds.forEach((id,i)=>$(id).value=salaryUndo.values[i]);demoMode=salaryUndo.demoMode;salaryUndo=null;salary();$('salaryClear').focus({preventScroll:true});});
 // Explicit opt-in copy: no collection, transmission, or analytics.
 updateProgress();renderTasks();renderJobs();salary();storageFeedback();
})();


/* Navigation, local language preference and public links. Personal inputs never enter a link. */
(() => {
  const init = () => {
    const by = id => document.getElementById(id);
    const all = sel => Array.from(document.querySelectorAll(sel));
    const root = document.documentElement;
    const prefs = 'freekit.career.language';
    const params = new URLSearchParams(location.search);
    let preferred = params.get('lang');
    if (!['en','zh','zh-CN'].includes(preferred)) {
      try { preferred = localStorage.getItem(prefs); } catch {}
    }
    let english = preferred === 'en' || (!preferred && !/^zh/i.test(navigator.language || 'zh'));
    const t = (zh,en) => english ? en : zh;
    const locale = by('locale');
    const canonical = document.querySelector('link[rel="canonical"]').href;
    const title = document.title;
    const summary = document.querySelector('meta[name=description]');
    const abstract = summary.content;
    const menu = by('quick-menu'), toggle = by('show-menu');
    const close = () => { toggle.setAttribute('aria-expanded','false'); menu.hidden=true; };
    toggle.onclick = () => {
      if (!menu.hidden) return close();
      menu.hidden=false;
      toggle.setAttribute('aria-expanded','true');
    };
    document.addEventListener('click', e => { if (!toggle.contains(e.target)) close(); });
    document.addEventListener('keydown', e => {
      if (e.key==='Escape' && !menu.hidden) { close(); toggle.focus(); }
    });
    by('mast').addEventListener('focusout', e => { if (!by('mast').contains(e.relatedTarget)) close(); });
    const back = by('return-link');
    const setBack = () => { back.hidden = scrollY < window.innerHeight; };
    setBack();
    addEventListener('scroll', setBack, {passive:true});
    const handle=by('copyWechat'), copyLabel=handle.querySelector('[data-en]');
    const notice=by('copied');
    let timer;
    function clearCopyFeedback(){
      clearTimeout(timer);
      if(copyLabel.hasAttribute('data-zh')) copyLabel.textContent=t(copyLabel.dataset.zh,copyLabel.dataset.en);
      notice.textContent='';
    }
    const copy = async (value, message, button) => {
      if(button.hasAttribute('aria-busy')) return;
      clearCopyFeedback();
      button.setAttribute('aria-busy','true');
      const waiting=setTimeout(()=>{ notice.textContent=t('正在复制…','Copying…'); },200);
      try {
        await navigator.clipboard.writeText(value);
        notice.textContent=message();
        if(button===handle) copyLabel.textContent=t('已复制 AIPMAndy','Copied AIPMAndy');
      } catch {
        notice.textContent='';
        if(button===handle) copyLabel.textContent=t('手动复制 AIPMAndy','Select AIPMAndy');
        by('manual-text').value=value;
        by('manual').showModal();
        by('manual-text').focus();
        by('manual-text').select();
      } finally {
        clearTimeout(waiting);
        button.removeAttribute('aria-busy');
        clearTimeout(timer);
        timer=setTimeout(clearCopyFeedback,2600);
      }
    };
    by('manual-close').onclick = () => by('manual').close();
    handle.onclick=()=>copy('AIPMAndy',()=>t('已复制微信号 AIPMAndy','Copied WeChat ID AIPMAndy'),handle);
    const choices = all('#lead [data-choice]');
    const pick = params.get('topic');
    let active = choices.findIndex(b=>b.dataset.choice===pick);
    if (active<0) active=Math.max(0,choices.findIndex(b=>b.getAttribute('aria-pressed')==='true'));
    by('public-link').onclick = () => {
      const url = new URL(canonical);
      if (choices.length) url.searchParams.set('topic',choices[active].dataset.choice);
      url.searchParams.set('lang',t('zh','en'));
      copy(url.href, ()=>t('已复制公开链接，不含个人记录','Public link copied. Your records stay private.'),by('public-link'));
    };
    let refreshPractice;
    // Drafts are never persisted. Only the public exercise and language may enter a link.
    function mountPractice(config) {
      const box=by('practice-note'), fields=[by('note-left'),by('note-right')];
      const labels=fields.map(el=>by(el.id+'-label'));
      const drafts=new Map(), question=by('note-question'), when=by('note-window');
      const money=[];
      const topic=()=>choices.length?choices[active].dataset.choice:Object.keys(config.cases)[0];
      const referred=params.get('from')==='exercise';
      const invalidTopic=pick!==null && !choices.some(item=>item.dataset.choice===pick);
      let current='',ready=false,numberError=null;

      const result=by('note-preview'), feedback=by('practice-feedback'), response=by('note-response');
      const output=(a,b)=>{
        const text=(z,e)=>t(z,e).replace(/\{([ab])\}/g,(_,key)=>key==='a'?a:b);
        if(config.mode==='search'){
          if(current==='resume')return text('{a}，带来的变化是{b}。','{a}. The result was {b}.');
          if(current==='channels')return text('你好，我想申请{a}。我做过{b}。你看这样的经历匹配吗？方便的话，想请你帮忙推荐。','Hi, I’m applying for {a}. My relevant experience includes {b}. Would you be comfortable referring me if you think it’s a fit?');
          if(current==='offer')return text('谢谢邀请。我的理解是{a}。在回复之前，能否请你书面确认{b}？','Thank you for the offer. My understanding is {a}. Before I respond, could you confirm {b} in writing?');
        }
        return labels[0].textContent+'\n'+a+'\n\n'+labels[1].textContent+'\n'+b;
      };
      function draw(){
        const values=fields.map((el,j)=>el.value.trim()||'〔'+labels[j].textContent+'〕');
        result.textContent=output(...values);
        result.lang=root.lang;
        ready=!numberError&&fields.every(el=>el.value.trim());
        by('note-state').textContent=ready?t('已填好','Ready'):t('预览','Preview');

      }
      function sync(){
        const next=topic(), recipe=config.cases[next];
        if(current!==next){
          if(current)drafts.set(current,fields.map(el=>el.value));
          current=next;
          fields.forEach((el,j)=>{el.value=drafts.get(next)?.[j]||'';el.removeAttribute('aria-invalid');});
        }
        by('practice-label').textContent=t(config.mode==='compare'?'整理'+recipe[0][0]:'写一份'+recipe[0][0],recipe[0][1]+' · Draft your own');
        by('practice-hint').textContent=t(...config.purpose);
        by('note-title').textContent=t(...recipe[0]);
        labels.forEach((el,j)=>el.textContent=t(...recipe[j+1]));
        by('note-consult-title').textContent=t('需要反馈？了解','Explore ')+t(...config.service[0]);
        by('note-scope').textContent=t(...config.service[1]);
        feedback.textContent=response.textContent='';
        if(referred){
          const welcome=by('practice-arrival');
          welcome.hidden=false;
          welcome.textContent=invalidTopic?t('原主题已变更，已打开默认练习。可在上方重新选择。','That topic has changed. This is the default exercise. You can choose another one above.'):t('你收到的是空白练习。填入自己的内容，即可复制或下载。','You’ve opened a blank exercise. Add your own details to copy or save a draft.');
        }
        draw();
      }

      const service=by('note-service');
      service.href='https://metaver.vip/services#'+config.target;


      fields.concat(money).forEach(el=>el.addEventListener('input',()=>{
        if(fields.includes(el)&&el.value.trim())el.removeAttribute('aria-invalid');
        feedback.textContent='';
        draw();
      }));
      function validate(){
        draw();
        fields.forEach(el=>el.setAttribute('aria-invalid',String(!el.value.trim())));
        const missing=fields.find(el=>!el.value.trim());
        if(!ready){
          feedback.textContent=numberError?result.textContent:t('请补齐两项内容后再带走成稿。','Fill in both fields before copying or saving.');
          (numberError||missing).focus();
        }
        return ready;
      }
      async function take(id,value,message,action,area=feedback){
        const button=by(id);
        if(button.hasAttribute('aria-busy'))return;
        area.textContent=t('正在复制…','Copying…');
        await copy(value,()=>message,button);
        if(by('manual').open){
          area.textContent=t('自动复制未获允许，请在弹窗中手动复制。','Clipboard unavailable. Select and copy the text manually.');
        }else{
          area.textContent=message;
        }
      }
      by('note-copy').onclick=()=>{if(validate())take('note-copy',result.textContent,t('成稿已复制，可粘贴后再编辑。','Draft copied. You can edit it after pasting.'),'draft_copied');};
      by('note-save').onclick=()=>{
        if(!validate())return;
        try{
          const a=document.createElement('a');
          a.href=URL.createObjectURL(new Blob([result.textContent+'\n'],{type:'text/plain;charset=utf-8'}));
          a.download=config.site+'-'+current+'.txt';
          document.body.append(a);a.click();a.remove();
          setTimeout(()=>URL.revokeObjectURL(a.href),30000);
          feedback.textContent=t('已请求下载。若未保存，请复制成稿。','Download requested. You can copy the draft if it doesn’t save.');

        }catch{feedback.textContent=t('此处无法下载，请复制成稿。','Download unavailable. Copy the draft instead.');}
      };
      by('note-share').onclick=()=>{
        const url=new URL(canonical);
        if(choices.length)url.searchParams.set('topic',current);
        url.searchParams.set('lang',t('zh','en'));
        url.searchParams.set('from','exercise');url.hash='practice-note';
        take('note-share',url.href,t('已复制空白练习链接，不含填写内容。','Blank exercise link copied. Your entries stay private.'),'blank_link_copied');
      };

      by('note-id').onclick=()=>take('note-id','AIPMAndy',t('已复制微信号 AIPMAndy。','Copied WeChat ID AIPMAndy.'),'wechat_copied',response);
      [question,when].forEach(el=>el.addEventListener('input',()=>{el.removeAttribute('aria-invalid');response.textContent='';}));
      by('note-pitch').onclick=()=>{
        const empty=[question,when].find(el=>!el.value.trim());
        if(empty){
          response.textContent=empty===question?t('请写下想请教的具体问题。','Please add your question.'):t('请选择期望时间。','Choose a timeframe.');
          empty.setAttribute('aria-invalid','true');empty.focus();return;
        }
        const pitch=t('Andy 你好，我想了解','Hi Andy, I’m interested in ')+t(...config.service[0])+t('。','. ')+
          '\n'+question.value.trim()+'\n'+t('期望时间为','Preferred timing is ')+when.selectedOptions[0].textContent+
          '\n'+t('请介绍服务方式、费用和可约时间。','Could you share the format, fee and availability?');
        take('note-pitch',pitch,t('已复制，尚未发送。可自行粘贴到微信。','Copied, not sent. Paste into WeChat if you wish.'),'inquiry_copied',response);
      };
      if(location.hash==='#practice-note')box.open=true;
      return sync;
    }

    function choose(n) {
      active=(n + choices.length) % choices.length;
      choices.forEach((b,i) => b.setAttribute('aria-pressed', String(i===active)));
      all('#lead [data-panel]').forEach((p,i) => {p.hidden=i!==active;});
      update();
      refreshPractice?.();
    }
    choices.forEach((b,i) => b.addEventListener('click', () => choose(i)));
    const change = node => node.dispatchEvent(new Event('change',{bubbles:true}));
    const resetSearch = node => { node.value=''; node.dispatchEvent(new Event('input',{bubbles:true})); };

    function update(){}
    by('focus-tasks').onclick=()=>{
      by('taskSearch').value='';
      by('pendingOnly').checked=false;
      by('stageFilter').selectedIndex=active+1;
      change(by('stageFilter'));
    };


    // Localize the original tools while preserving form values, native listeners and saved data.
    const strings = {
    "仅做简单的年度税前固定现金比较。输入未确认的「13薪/14薪」会抬高计算结果；请先核实支付条件。未计算税、社保公积金、签字费条款、期权价值、各项风险与成长空间。": "Compare guaranteed gross annual cash only. Confirm any extra months of pay first. This estimate excludes taxes, benefits, signing conditions, options and career prospects.",
    "3分钟分流": "Three-minute check",
    "先找卡点": "Find the bottleneck",
    "30天执行表": "30-day plan",
    "逐日交付物": "Daily deliverables",
    "JD匹配矩阵": "Job requirements",
    "筛选目标岗位": "Compare roles",
    "真实项目素材库": "Project evidence",
    "改简历的根": "Build your résumé",
    "求职简历骨架": "Résumé outline",
    "定制PDF": "Customise your PDF",
    "HR/内推私信": "Contact a recruiter",
    "减少无效打扰": "Write a focused message",
    "完整面试复盘": "Interview review",
    "找到真缺口": "Find skill gaps",
    "谈薪完整对话": "Pay negotiation",
    "有依据地报价": "Back up your request",
    "Offer 核查": "Offer review",
    "别漏关键条款": "Check key terms",
    "AI 提示词库": "AI prompts",
    "安全使用AI": "Use AI carefully",
    "特殊处境求职": "Job changes",
    "空窗/转行/35+": "Time off, switching fields and 35+",
    "防招聘骗局": "Recruitment scams",
    "招转培/付费内推": "Paid referrals and training",
    "20份JD实操": "Review 20 listings",
    "逐条匹配真实岗位": "Compare real openings",
    "简历改写工作坊": "Résumé workshop",
    "前后对照": "Before and after",
    "投递内推作战表": "Applications and referrals",
    "包含时间线": "Build a timeline",
    "面试40问": "40 interview questions",
    "附追问方式": "Practise follow-ups",
    "多Offer决策": "Compare offers",
    "含辞职顺序": "Plan your transition",
    "六大岗位打法": "Six role guides",
    "产品/技术/运营等": "Product, tech and operations",
    "模拟候选人完整旅程": "Example job search",
    "30天教学示例": "A 30-day walkthrough",
    "招聘经理视角": "The hiring manager’s view",
    "反向审核自己": "Review your application",
    "模拟面试实战": "Mock interview",
    "90秒介绍": "90-second introduction",
    "背调竞业SOP": "Checks and restrictions",
    "个人信息保护": "Protect your information",
    "零回复排查": "No replies",
    "避免盲目海投": "Review your approach",
    "Offer撤回止损": "Withdrawn offer",
    "合同与保留证据": "Contracts and records",
    "总监负责人路线": "Director roles",
    "管理决策卡": "Management decisions",
    "35+/转行/空窗": "35+, time off or switching fields",
    "特殊情况": "Special situations",
    "市场薪资调查": "Pay research",
    "真实薪资区间": "Check real ranges",
    "面试评分卡": "Interview scorecard",
    "五维评审": "Five criteria",
    "候选人一页纸": "Candidate profile",
    "求职第一步": "A one-page overview",
    "企业尽职调查": "Employer research",
    "12项风险核验": "12 risk checks",
    "投递漏斗诊断": "Application funnel",
    "排查卡点": "Locate bottlenecks",
    "AI 求职指南": "AI for job search",
    "核实生成内容": "Verify AI output",
    "面试复盘卡": "Interview review card",
    "逐题记录": "Review each question",
    "谈薪对话卡": "Pay discussion cards",
    "按场景练习": "Rehearse each scenario",
    "B 端产品经理跳槽": "B2B product role change",
    "虚构教学案例 A": "Fictional example A",
    "转向 AI 产品运营": "Moving into AI operations",
    "虚构教学案例 B": "Fictional example B",
    "竞聘技术负责人": "Technical lead interview",
    "虚构教学案例 C": "Fictional example C",
    "了解咨询服务 ↗": "Explore coaching ↗",
    "星觉科技官网 ↗": "Company site ↗",
    "当前阶段": "Stage",
      "录入日期": "Date added",
      "旧记录格式异常，原始数据仍在本机，当前编辑不会覆盖它。请先下载原始记录；确认替换后才会写入当前内容。": "We could not read your earlier records. They remain on this device. Download a copy before confirming any replacement.",
      "等待完整有效的确认金额。月数 0.5–36，按半月录入；金额最多两位小数。": "Enter confirmed amounts with at most two decimal places. Use 0.5–36 months in half-month steps.",
      "未填写": "Not entered",
    "全部": "All",
    "全部章节": "All chapters",
    "复制微信号": "Copy WeChat ID",
    "微信": "WeChat",
    "微信 AIPMAndy": "WeChat AIPMAndy",
    "微信 AIPMAndy · 复制": "WeChat AIPMAndy · Copy",
    "个人官网": "Personal site",
    "公司官网": "Company site",
    "星觉科技官网": "Company site",
    "个人网站": "Personal site",
    "作者官网": "About Andy",
    "个人网站 ↗": "Personal site ↗",
    "GitHub 项目 ↗": "GitHub ↗",
    "咨询与陪跑 ↗": "Coaching ↗",
    "AI酋长Andy": "Andy",
    "导出进度": "Export",
    "导入进度": "Import",
    "打印": "Print",
    "完成凭证": "Evidence",
    "完成凭证：": "Evidence · ",
    "具体怎么做": "Action",
    "卡住怎么办": "If you get stuck",
    "受阻怎么办": "If you get stuck",
    "阅读本章完整攻略 ↗": "Read this chapter in Chinese ↗",
    "搜索任务": "Search tasks",
    "搜索任务、行动或困难": "Search tasks",
    "筛选章节": "Filter by chapter",
    "章节筛选": "Filter by chapter",
    "行动卡": "Task cards",
    "辅助决策工具": "Decision tools",
    "没有符合条件的任务，换个关键词试试。": "No matching tasks. Try another keyword.",
    "重置筛选": "Clear filters",
    "电影": "Films",
    "书籍": "Books",
    "电视剧": "Series",
    "纪录片": "Documentaries",
    "关闭详情": "Close details",
    "♡ 加入收藏": "♡ Save",
    "♥ 已收藏": "♥ Saved",
    "♥ 取消收藏": "♥ Unsave",
    "○ 标记已完成": "○ Mark done",
    "✓ 取消完成": "✓ Undo",
    "✓ 已完成": "✓ Done",
    "全部作品": "All titles",
    "联系 Andy": "Contact Andy",
    "完整攻略": "Full guide",
    "打开模板 ↗": "Open template ↗",
    "入门": "Beginner",
    "进阶": "Intermediate",
    "挑战": "Advanced",
    "管理": "Management",
    "面试": "Interviews",
    "跳槽": "Switch jobs",
    "谈薪": "Negotiation",
    "晋升": "Promotion",
    "保证发薪月数": "Guaranteed pay periods",
    "复制话术": "Copy script",
    "关闭": "Close",
    "深色模式": "Dark mode",
    "浅色模式": "Light mode",
    "最后整理：2026-10-12。薪酬和职位的法律、商业与个案限制须自行核对。": "Updated 12 October 2026. Check the terms and rules for your own situation.",
    "知道自己应该卖什么": "Choose a service",
    "知道第一单怎么成交": "Win a first order",
    "知道什么时候该停下来": "Know when to pause",
    "明确卖什么": "Define your service",
    "准备成交材料": "Prepare your pitch",
    "接触真实客户": "Speak to potential clients",
    "报价、交付或复盘": "Quote, deliver or review",
    "每天具体做什么": "Daily steps",
    "已经有技能，但不知道怎样卖到海外": "Have a skill you want to offer overseas?",
    "个人网站与微信": "Website and WeChat",
    "当前条件下没有任务，可重置筛选查看全部任务。": "No matches. Clear filters to see all tasks.",
    "下载原始异常记录": "Download original records",
    "确认替换旧记录": "Confirm replacement",
    "手动标记岗位当前阶段，系统保存你曾达到的最高阶段，粗略展示各环节推进情况。": "Update each application by hand. The tracker remembers the furthest stage you reached.",
    "以你手动标记的「曾到达最高阶段」统计；它假定流程逐级推进，跳步会高估中间阶段，不能算真实转化率。": "Counts assume you went through each earlier stage. Skipping steps can overstate intermediate totals.",
    "第1周期初可动用现金（元）": "Cash at the start of week 1 (CNY)",
    "导出我填的13周CSV ↓": "Export my 13 weeks (CSV) ↓",
    "📅 13周真实现金流表": "13-week cash flow",
    "成果证据台账": "Evidence log",
    "升职加薪一页纸": "One-page promotion case",
    "面试案例卡": "Interview story cards",
    "Offer 对比决策表": "Offer comparison",
    "轻量开始": "A quick start",
    "长期积累": "Long-term practice",
    "微信 AIPMAndy ↗": "WeChat AIPMAndy ↗",
    "20条岗位定价表": "Compare 20 roles",
    "STAR成果故事": "STAR examples",
    "晋升沟通话术": "Promotion script",
    "谈薪话术": "Salary script",
    "Offer核对清单": "Offer checklist",
    "5行结果周报": "Five-line weekly update",
    "盘点硬约束": "List your constraints",
    "写一页职业资产表": "Summarise your skills on one page",
    "拆三个职业方向": "Explore three career paths",
    "读20份真实JD": "Read 20 live job posts",
    "画岗位匹配矩阵": "Map your fit",
    "写目标职级对照": "Compare job levels",
    "列40家目标公司": "List 40 employers",
    "形成求职定位句": "Write your positioning statement",
    "做风险与现金流判断": "Review risk and cash flow",
    "找3位同行做市场校准": "Consult three peers",
    "建立事实素材库": "Collect evidence",
    "只保留和JD相关内容": "Keep relevant work only",
    "写简历第一屏": "Write your résumé opening",
    "把职责句改成结果句": "Rewrite duties as results",
    "检查数字口径": "Verify every metric",
    "做机器与人都能读的PDF": "Export a readable PDF",
    "做一分钟自我介绍": "Prepare a one-minute introduction",
    "完成一次模拟筛简历": "Run a mock screening",
    "备好作品/项目材料": "Gather work samples",
    "校对并锁定版本": "Proofread your final version",
    "建立求职漏斗表": "Set up application tracking",
    "验证岗位真实性": "Verify the opening",
    "组合四类渠道": "Combine four channels",
    "写80字私信": "Write a short message",
    "发起5次合理转介绍请求": "Make five personal referral requests",
    "7天内投递12个高匹配岗位": "Apply to 12 suitable roles this week",
    "主动跟进有礼貌": "Follow up politely",
    "记录拒绝原因": "Log rejection reasons",
    "计算漏斗转化": "Measure pipeline conversion",
    "每周做一次渠道取舍": "Review channel quality",
    "画企业与岗位业务图": "Map the business and role",
    "准备5个项目故事": "Prepare five project stories",
    "项目追问至第三层": "Practise three follow-ups",
    "准备反对意见": "Anticipate objections",
    "练习业务问题拆解": "Break down a business problem",
    "准备8个反问": "Prepare eight questions",
    "模拟完整面试两次": "Try two mock interviews",
    "每轮面试即刻复盘": "Review each round",
    "准备管理岗额外证据": "Add management evidence",
    "保持边界与真实": "Respect boundaries",
    "确认书面意向": "Confirm intent in writing",
    "区分固定与浮动收入": "Separate fixed and variable pay",
    "比较到手与总成本": "Compare net income and costs",
    "准备有证据的谈薪": "Prepare negotiation evidence",
    "核实试用期与合同": "Review the contract and probation",
    "明确竞业与背调边界": "Clarify screening and noncompete terms",
    "查公司经营与争议": "Check company history",
    "完成Offer决策矩阵": "Compare offers",
    "谈好离职与到岗时间": "Agree on exit and start dates",
    "保留关键沟通材料": "Keep key messages",
    "按清单交接原工作": "Hand over current work",
    "核实合同与主体": "Confirm the contracting entity",
    "确认首日准备事项": "Prepare for day one",
    "写30天业务学习地图": "Plan your first month",
    "与上级确认90天成果": "Agree on 90-day outcomes",
    "做好第一周复盘": "Review your first week",
    "核验招聘主体真实性": "Verify the recruiter",
    "识别硬性资格门槛": "Check required qualifications",
    "做岗位可迁移能力图": "Map transferable skills",
    "核验可到岗时间": "Confirm your availability",
    "写候选人一页纸": "Draft a one-page profile",
    "为招聘减少无效机会": "Screen out poor fits",
    "确定求职风险预算": "Budget for job-search risks",
    "建立双路线周复盘": "Compare two paths weekly",
    "核对任职时间线": "Check employment dates",
    "写清每项成果的证据边界": "Document what you can prove",
    "完成简历改写对照": "Compare résumé versions",
    "准备公开作品集": "Prepare a public portfolio",
    "做20秒盲测": "Run a 20-second readability test",
    "跨行业简历校准": "Adapt to a new industry",
    "完成PDF机器与手机可读性检查": "Test the PDF on mobile",
    "简历的AI事实校对": "Check AI edits against facts",
    "形成来源优先级表": "Prioritise sources",
    "核查内推是否为合法推荐": "Verify referral terms",
    "设置投递事件日期": "Record application dates",
    "剔除重复申请记录": "Remove duplicate entries",
    "完成一次礼貌跟进": "Follow up once",
    "在社交平台安全展示职业作品": "Share work samples safely",
    "每周做渠道质量复盘": "Review sourcing quality",
    "处理招聘软件与钓鱼风险": "Check for phishing",
    "备好最相关的10道题": "Prepare ten likely questions",
    "做STAR-L五张故事卡": "Write five STAR-L cards",
    "模拟五连追问": "Practise five follow-ups",
    "训练90秒自我介绍": "Give a 90-second introduction",
    "演练反问问题": "Rehearse your questions",
    "对困难问题作诚实回答": "Answer hard questions honestly",
    "面试前技术与隐私检查": "Check equipment and privacy",
    "面试后15分钟复盘": "Spend 15 minutes reviewing",
    "确认书面Offer的条件": "Check written offer conditions",
    "列16项签约核验清单": "Review 16 signing questions",
    "核验13薪与绩效规则": "Check bonus and extra salary rules",
    "计算迁移增量成本": "Estimate relocation costs",
    "审查现职竞业与服务期": "Review existing obligations",
    "核验背调隐私范围": "Check screening privacy",
    "比较至少两种方案的边界": "Compare at least two options",
    "拟定谈薪与回应期限": "Set response deadlines",
    "核验合同试用期边界": "Check probation terms",
    "确认社保公积金与档案办理": "Confirm benefits paperwork",
    "准备入职首月目标对齐": "Agree on first-month goals",
    "设置入职材料最小化原则": "Minimise personal paperwork",
    "拿 Offer 的六个环节": "Six stages of a job search",
    "从最早的卡点开始，不必机械读完整本书。": "Go straight to the stage where you need help.",
    "定位": "Target roles",
    "知道该投什么岗位，避免无差别求职": "Identify roles that fit your experience.",
    "阅读完整步骤 ↗": "Full guide in Chinese ↗",
    "简历": "Résumé",
    "用真实的项目和成果证明岗位匹配": "Show relevant projects and outcomes.",
    "渠道": "Sourcing",
    "找到有效岗位，建立投递与内推系统": "Track openings, applications and referrals.",
    "经得起事实、决策和复盘的深挖": "Prepare to explain your decisions and results.",
    "拆开收入结构，核验条件、合理谈薪": "Check written terms and negotiate pay.",
    "入职": "Onboarding",
    "合法交接，并把前90天目标对齐": "Plan the handover and your first 90 days.",
    "每一项，都有完成凭证": "Your checklist",
    "勾选保存在你当前浏览器。下方可以导出备份；换设备不会自动同步。": "Checks are saved in this browser. Export a backup to move your progress to another device.",
    "仅看未完成": "Incomplete only",
    "查看步骤 / 完成标准 / 卡住怎么办": "Steps and evidence",
    "执行：": "Action · ",
    "卡住时：": "If stuck",
    "下载当前任务 TXT ↓": "Download tasks (TXT) ↓",
    "导出全部进度 JSON ↓": "Export progress (JSON) ↓",
    "导出当前草稿 JSON ↓": "Export current draft (JSON) ↓",
    "未能读取本机记录。当前编辑仅为草稿，不会覆盖旧记录，也不会自动保存。请先导出草稿；重新打开前请确认本机存储可用。": "Local records could not be read. Edits are drafts only: they will not overwrite existing records or be saved automatically. Export the draft before reopening; make sure local storage is available.",
    "导入进度 JSON ↑": "Import progress (JSON) ↑",
    "清空勾选": "Clear checks",
    "求职漏斗：别再靠猜": "Application tracker",
    "录入目标岗位": "Add an opening",
    "公司/代号": "Company or alias",
    "例：A公司": "Company A",
    "例：AI产品经理": "Product manager",
    "岗位": "Role",
    "当前最高阶段": "Current stage",
    "已投递": "Applied",
    "已回复": "Replied",
    "已约面": "Scheduled",
    "面试中": "Interviewing",
    "已结束": "Closed",
    "新增岗位记录 +": "Add job +",
    "现在的机会分布": "Application stages",
    "累计录入": "Total",
    "进行中": "Active",
    "推定曾约面": "Scheduled*",
    "标记到Offer阶段": "Offers",
    "曾收到有效回复": "Replies",
    "曾约面": "Scheduled",
    "曾实际面试": "Interviewed",
    "曾到Offer阶段": "Offer stage",
    "机会清单": "Your jobs",
    "导出 CSV": "Export CSV",
    "删除": "Delete",
    "尚未添加岗位。上方录入一条即可开始。": "Add a job above to start tracking.",
    "公司": "Company",
    "日期": "Date",
    "操作": "Actions",
    "状态": "Status",
    "比较 Offer，先看确定性现金": "Compare guaranteed pay",
    "填入教学示例": "Use example",
    "清空真实录入": "Clear entries",
    "撤销清空": "Undo",
    "税前固定月薪": "Gross monthly pay",
    "确定发薪月数": "Guaranteed pay periods",
    "固定年度补贴": "Annual allowance",
    "目标奖金（浮动）": "Target bonus (variable)",
    "相较当前生活的新增年度成本": "Additional annual costs",
    "填确定金额，单位全部为人民币元。": "Use confirmed amounts in CNY.",
    "两份 Offer 均填完整后，才显示年度固定现金差。": "Complete both offers to see the difference.",
    "把月薪、固定发薪月数、固定补贴和额外年成本拆开；目标奖金单独显示。": "Compare base pay, allowances and costs separately from target bonuses.",
    "真实录入：未知留空，确认没有费用或补贴才填 0。目标奖金可不填。": "Leave unknown amounts blank. Only enter zero for confirmed amounts. Target bonus is optional.",
    "当前来自虚构教学示例（含可能修改的示例值）。清空后再录入真实数据。": "Fictional example. Clear it before entering your own numbers.",
    "待确认": "Unconfirmed",
    "搜索任务 / 面试 / 简历 / 谈薪…": "Search tasks or topics…",
    "按阶段筛选": "Filter by stage",
    "模板和深度 SOP": "Templates and playbooks",
    "从简历到谈薪，提供可以复制的文档。所有指南都有独立离线 HTML 阅读页，点击即可阅读。": "Open any of these Chinese guides offline.",
    "需要人帮你审一次简历或模拟面试？": "Want feedback on a résumé or interview?",
    "仅存本机。尽量使用公司简称或代号，不填个人隐私。": "Use aliases and avoid entering private information. Records stay on this device.",
    "写下可接受城市/通勤、最低税前月薪、到岗时间、行业禁区，每项给出明确数字或范围。": "Set limits on city, commute, gross monthly pay, start date and industries.",
    "形成一张不可妥协条件表。": "A list of non-negotiables.",
    "不知道薪资底线：先按家庭必要支出与储蓄目标倒推，并与同城岗位报价比对。": "Work backwards from essential costs and compare local roles.",
    "列最近5年做过的3个重要项目：目标、自己的角色、结果、证据及能复用的能力。": "List three important projects from the past five years with your actions and results.",
    "至少3条完整项目记录。": "Three complete project records.",
    "结果不能量化：改用前后流程、交付时间、范围或用户反馈，标清证据边界。": "Describe what changed in the process if numbers are unavailable.",
    "列当前岗位延续、相邻岗位迁移、跨行业转型各一种，每种写能力重叠与缺口。": "Explore your current field, a nearby role and a career change.",
    "3条路线各有可投岗位名称。": "A job title for each path.",
    "跨行差距太大：先选相邻行业/相邻职能验证。": "Try an adjacent field first.",
    "在招聘平台收集最近岗位要求，去重后标出出现频率较高的5个能力词。": "Read twenty recent job descriptions from hiring platforms.",
    "保留20个JD链接、公司和日期。": "Twenty links, company names and dates.",
    "JD太虚：优先有明确职责、业务线、地点和用人要求的岗位。": "Prefer roles with clear responsibilities.",
    "对20个JD评估硬门槛、经验、成果、技能、意愿，逐条列证据，不能只打主观分。": "Compare the requirements in those twenty listings with your experience.",
    "每个岗位有匹配/缺口/证据字段。": "Fit, gaps and evidence for each role.",
    "匹配多数偏低：收缩到1到2类职位，而不是继续海投。": "Focus on one or two areas if the fit is weak.",
    "对比普通执行、独立负责、团队负责人对交付范围的差别，用JD原文校准。": "Compare individual delivery, independent ownership and leading a team.",
    "一句话定义希望承担的责任边界。": "One sentence on your preferred scope.",
    "职级名称差异大：以职责和汇报对象判断，不迷信title。": "Compare responsibility and outcomes across different titles.",
    "按高优先15家、中优先15家、探索10家分组，记录产品、融资/经营、岗位和联系渠道。": "Group 40 employers into 15 priorities, 15 alternatives and ten to watch.",
    "40家公司清单，至少15家有具体岗位。": "A company list with at least 15 concrete leads.",
    "市场容量小：扩大相邻行业或城市，不为凑数收集虚假机会。": "Expand to nearby fields if the market is small.",
    "用「X年领域经验+最强成果+目标职能+能解决的问题」写60字自我介绍。": "Combine years in your field, strongest result and target role in a short pitch.",
    "60字版本和20秒口头版。": "A short written pitch and a 20-second spoken version.",
    "写成空泛自夸：删掉能力形容词，换成可验证成果。": "Replace generic praise with specific results.",
    "在职求职考虑保密、竞业和离职期；待业求职核对生活缓冲，选择合理强度。": "Check confidentiality, restrictions, notice, available time and cash.",
    "个人风险清单和求职时间预算。": "A risk list and time budget.",
    "现金流紧张：先扩大符合底线的相邻岗位，注意不要低估生活开支。": "Broaden the search within your minimum requirements.",
    "请对方评价目标职级/薪酬、硬缺口和现实机会，不求付费内推。": "Ask three peers about your target level, pay expectations and gaps.",
    "有3条带日期的有效反馈。": "Three dated notes.",
    "找不到人：先去职业社群做简洁的信息访谈，尊重对方时间。": "Start with a relevant professional group.",
    "把项目背景、任务、个人动作、结果、量化依据分字段写清，并标明可公开内容。": "Record the context, task, your actions and result for key projects.",
    "至少5条经过自己核实的素材。": "Five verified examples.",
    "涉及商业机密：模糊敏感客户与绝对指标，保留可信的相对变化。": "Remove identifiable client or employer information.",
    "每投一个目标方向，按岗位要求排序项目，不同方向用不同版本。": "Choose the most relevant experience for each type of vacancy.",
    "为主要2类岗位形成2份简历。": "Two tailored résumés.",
    "经历太杂：每个项目只写与目标职责有关的贡献。": "Leave out details that do not support the role.",
    "顶端用目标岗位、关键经验、3条强证据，不贴与求职无关的隐私信息。": "Lead with your target, key experience and three strong results.",
    "阅读前10秒能看懂定位。": "A reader can place you in ten seconds.",
    "不知先写什么：把20份JD中高频的能力和本人证据对齐。": "Review recurring requirements across the twenty listings.",
    "每段采用「问题→动作→结果→证据」并明确自己负责的部分。": "Describe the problem, your action and a result you can explain.",
    "至少5条可追问的结果句。": "Five statements you can defend.",
    "无数据：使用可核验的里程碑、效率、质量或交付范围，禁止编数。": "Use verified milestones where numbers are unavailable.",
    "对增长率、节省工时、营收、DAU等逐个记录时间、分母、归因边界。": "Check the source and calculation behind every growth, time or revenue claim.",
    "每个重要数字都有解释。": "A clear basis for each important figure.",
    "无法说明来源：删除数字或改成准确的定性陈述。": "Remove or qualify figures you cannot verify.",
    "简历用清晰文字层、常见标题、合理留白，并测试复制文字和手机打开。": "Use selectable text, standard headings and a simple layout.",
    "PDF文字可复制且大小适中。": "A reasonably sized PDF with copyable text.",
    "排版乱：使用单栏结构并少用表格/图片，不保证所有ATS一致。": "Switch to one column and reduce decoration.",
    "只讲当前定位、两项强成果、为什么匹配该岗位；录音复听。": "Explain your focus, two results and why this position fits.",
    "45到75秒真实流畅版本。": "A natural introduction lasting 45–75 seconds.",
    "超时：删掉不影响岗位匹配的经历。": "Cut background that does not support your application.",
    "找同行按真实JD做30秒筛选，只问哪里不匹配、哪里不可信。": "Ask a peer to screen your résumé against a real opening in 30 seconds.",
    "收集3条可操作修改意见。": "Three actionable changes.",
    "别人只夸：追问“如果你是面试官为何不会约我”。": "Ask what would make them hesitate to interview you.",
    "为产品/运营/设计/技术选择1~2份脱敏成果，准备只读链接或PDF。": "Prepare a role-specific example that you may share.",
    "至少1份可打开的脱敏证明。": "One accessible, anonymised work sample.",
    "资料归公司所有：用重新绘制的匿名结构/公开项目，不私自带走代码数据。": "Re-create your method using fictional data if the originals belong to an employer.",
    "用文件名「岗位-姓名-日期」管理PDF，检查联系方式、经历时间与错别字。": "Name the file by role, name and date. Compare it with the source.",
    "提交文件与简历原稿一致。": "A final file matching the approved text.",
    "多版本混乱：设唯一主库和每次提交记录。": "Keep a single master and a version log.",
    "用公司、岗位、来源、JD链接、投递日期、联系人、当前状态、下一步日期8列。": "Track company, role, source, link, status and next step.",
    "第一天能看到所有机会。": "All opportunities in one view.",
    "表太复杂：先用本项目CSV，只录8列。": "Start with the included CSV.",
    "访问企业官网或官方招聘页比对岗位，留心长期重复挂出的招聘广告。": "Compare a listing against the employer’s official careers page.",
    "每份重点JD有来源与发布日期。": "A source and posting date for each priority role.",
    "官网没有：向HR核实是否真招、归属业务线和流程，不直接判断为骗局。": "Ask the recruiter to confirm the opening.",
    "同时试招聘平台、公司官网、熟人转介绍、专业社群；统一回填来源。": "Try job platforms, employer sites, referrals and professional communities.",
    "至少3类渠道已产生有效岗位。": "Relevant openings from at least three channels.",
    "某平台无反馈：先检查岗位匹配和简历，不靠刷量。": "Check fit before changing platforms.",
    "提及对方公司/岗位、本人可验证的相关经验、希望交流的具体问题。": "Draft a short note referring to the role, verifiable experience and a specific ask.",
    "形成可微调且不群发骚扰的私信。": "A message you can personalise.",
    "没人回复：删掉长履历，降低请求成本。": "Shorten the background and make it easy to respond.",
    "找有真实关系的朋友/同事，让对方自行决定是否推荐，不购买付费内推。": "Ask five genuine contacts for relevant introductions.",
    "5次个性化联系已记录。": "Five personalised contacts logged.",
    "不认识内部人：公开渠道投递并参加专业活动。": "Use public application channels when you lack an introduction.",
    "先对每个岗位校对简历，再申请；数量是练习基线，不保证效果。": "Within a week, check the résumé for each of twelve strong matches before applying.",
    "每条申请均有日期和版本。": "Application date and résumé version for each.",
    "目标岗位少：减少数量，坚守质量与真实性。": "Reduce volume if there are few suitable roles.",
    "若平台允许，投递后5~7个工作日简短询问是否需要补充材料，不连续催促。": "Where allowed, follow up politely after five to seven business days.",
    "留下跟进记录。": "A dated follow-up.",
    "无回应：标记待定，继续推进新岗位。": "Leave it pending and move on if there is no reply.",
    "把明确反馈分类：硬性条件、业务经验、表达、薪资、招聘取消等。": "Classify explicit rejection feedback by requirements, fit and evidence.",
    "至少归因5条，未知则记未知。": "Five reasons recorded, including unknowns.",
    "HR未回复：不要臆测年龄/学历歧视等原因，保留未知。": "Avoid guessing why someone stayed silent.",
    "分别计算简历回复率、约面率、面试推进率、Offer率；分母口径保持一致。": "Calculate reply, interview and offer rates separately.",
    "周复盘能看出堵点；小样本不夸大。": "A weekly view of the bottleneck.",
    "样本少于10：优先读具体反馈，不做统计结论。": "Read individual cases if you have fewer than ten examples.",
    "比较各来源的高质量岗位和真实面试数，减少低质量来源投入。": "Compare quality openings and actual responses by source.",
    "下一周增加与减少各一项动作。": "One activity to increase and one to reduce.",
    "所有渠道均为0：先回到定位和简历诊断。": "Revisit targeting if every source is quiet.",
    "找公开业务信息，确认产品/客户/营收逻辑，记录事实与假设。": "Identify the product, customers, revenue and problems from public information.",
    "一页公司业务图，有来源。": "A one-page company map with sources.",
    "资料很少：把不清楚的问题带进面试问。": "Turn missing information into interview questions.",
    "每个用情境、目标、行动、结果、复盘，并特别标注自己做了什么。": "Describe the situation, goal, your action, result and lesson for five projects.",
    "5个不同能力维度的故事。": "Five stories showing different skills.",
    "只有团队成果：诚实说明个人职责，避免冒领团队成绩。": "Name your part honestly in team achievements.",
    "对每个成果追问“为什么这样做、替代方案、如何判断有效”。": "Ask why you chose an approach, what else you considered and how you measured it.",
    "每个故事可回答至少3个深挖问题。": "Three follow-up answers for each story.",
    "答不出：补证据或删夸大的说法。": "Find evidence or remove the overclaim.",
    "列每份JD最可能被质疑的3处：经历不足、转行、管理跨度等，准备诚实答法。": "Identify three likely objections for each target description.",
    "至少9个高风险问答。": "Nine difficult questions with answers.",
    "缺经验：给出学习证据和可迁移成果，不冒充做过。": "Use evidence of learning or transferable work where experience is limited.",
    "先确认目标和约束，再列关键变量、优先级、验证方法与风险。": "Clarify the goal and constraints. List factors, alternatives and a way to test them.",
    "有一份可复述的结构化答案。": "A structured answer you can repeat.",
    "题目未知：明确自己的假设，不假装有数据。": "State assumptions when information is missing.",
    "从团队目标、岗位期望、决策机制、成功标准、资源约束、培养机制选择。": "Prepare eight questions about team goals, expectations and decisions.",
    "每轮至少2个非公开资料可查的问题。": "At least two thoughtful questions for each round.",
    "时间不足：优先问入职后90天的成功标准。": "Prioritise expectations for the first 90 days.",
    "做30到45分钟一问一答，录音前取得对方同意，标出冗长和无证据处。": "Rehearse two full interviews of 30–45 minutes. Ask permission before recording.",
    "两份可执行的复盘。": "Two reviews with specific improvements.",
    "没人陪练：手机计时自问自答，避免录入隐私到AI。": "Time a solo question-and-answer session.",
    "在当天记录岗位、问题、自己的回答、追问、下次怎么改。": "Log the role, questions, answers and missing evidence on the same day.",
    "10分钟复盘卡。": "A ten-minute review.",
    "忘了细节：先记3个最难追问和真实失误。": "Begin with the three hardest follow-ups.",
    "如果投负责人：补资源分配、带团队、跨部门取舍、失败决策与复盘证据。": "Collect evidence of resource decisions, coaching and responsibility for results.",
    "至少2个真实影响范围较大的案例。": "Two examples with substantial scope.",
    "尚未带人：如实突出项目领导力，不虚构管理经验。": "Explain project leadership honestly if you have no direct reports.",
    "拒绝泄露前雇主机密、后台客户数据；技术测试遵守授权范围。": "Check that stories and samples protect customer and employer information.",
    "讲述和作品无敏感信息。": "Examples free of confidential data.",
    "面试官要求泄密：说明合规边界并改讲脱敏方法。": "Explain the boundary and offer a sanitised example.",
    "要求HR通过可核实的官方渠道确认岗位、主体、薪资与后续流程。": "Ask HR for terms through a verifiable official channel.",
    "拿到邮件/系统记录，而非仅口头承诺。": "An email or system record.",
    "HR只口头说：礼貌追问关键条款的书面确认。": "Ask for written details after a verbal discussion.",
    "分列月基本工资、固定补贴、绩效奖金、年终奖、期权及兑现条件。": "Separate base salary, fixed allowances, performance pay and other components.",
    "可核实的总包结构表。": "A verifiable breakdown of the package.",
    "金额模糊：标未知，不把“预计年终”算成保底。": "Mark unclear amounts as unknown.",
    "核算社保公积金基数与比例、税前/税后、搬迁通勤与额外支出。": "Check contribution bases, deductions and living costs on a consistent basis.",
    "两份机会使用相同口径对比。": "Two offers compared on the same terms.",
    "个税测算复杂：用官方渠道或专业人员核算，工具仅做结构化比较。": "Use official information to check complex deductions.",
    "以岗位价值、市场同岗样本、现有确定性收入为基础提出区间。": "Support your request with the role’s value, comparable positions and evidence.",
    "形成目标价、可接受价、退出线。": "A target, acceptable figure and walk-away point.",
    "缺市场样本：先收集公开JD和真实沟通报价，谨慎报数。": "Collect public listings if comparisons are scarce.",
    "确认合同期限、试用期、试用期工资、工作地点、汇报关系和岗位归属。": "Confirm contract length, probation, pay and review criteria.",
    "关键口径写进合同或可保存的官方书面材料。": "Key terms in a contract or official written record.",
    "条款有异议：请HR解释或咨询专业人士，不带争议先签。": "Ask HR or a professional about disputed wording.",
    "查自己现有合同中的保密/竞业，询问背调时间、范围、信息授权方式。": "Review existing confidentiality and employment restrictions and the proposed background check.",
    "记录需确认的竞业与背调事项。": "A list of points to verify.",
    "条款复杂：找合法合规的专业咨询，避免提供未经允许的个人信息。": "Seek qualified advice on complex terms.",
    "核对公司工商主体、公开信用信息、口碑的多来源证据，区分事实和传闻。": "Check the registered employer, public records and reported disputes.",
    "至少2个独立来源和疑问清单。": "Two independent sources and open questions.",
    "信息有冲突：向HR核对主体名称和业务状态。": "Ask HR to clarify conflicting records.",
    "分别评价现金流、成长、团队、风险、稳定性、生活成本，写理由。": "Rate cash, growth, team, responsibilities and risk separately.",
    "保留一页可比较决策表。": "A one-page comparison.",
    "分数无法决断：写下最不能接受的3项风险。": "Identify your biggest deal-breaker if scores tie.",
    "在现岗位按合同与法律要求办理交接；与新公司协调可行入职日。": "Agree on a handover and realistic start date that respect your existing obligations.",
    "到岗日期书面确认、交接清单。": "Written start date and handover checklist.",
    "新公司催马上离职：不要仅凭口头意向贸然辞职。": "Resolve the actual notice requirements before agreeing to an immediate start.",
    "保存Offer、合同拟定条款、合法取得的沟通记录，不公开个人敏感信息。": "Organise the offer, draft terms and important messages.",
    "个人安全存档且可检索。": "A secure, searchable private archive.",
    "渠道分散：集中到加密或受控的个人文件夹。": "Bring scattered records together in protected storage.",
    "按公司制度移交项目、权限、资产和待办，不拷贝客户资料与源代码。": "Transfer projects, access and equipment through the employer’s process.",
    "得到交接确认或可追溯记录。": "Acknowledgement or a dated handover record.",
    "主管迟迟不确认：用书面邮件列交接范围并请求确认。": "Request written confirmation if your manager is unavailable.",
    "核对签约主体、岗位、地点、薪酬、期限、试用期等与此前沟通是否一致。": "Compare the signing entity, role, workplace and pay with the offer.",
    "关键不一致处得到解释或修订。": "Clarification or correction of material differences.",
    "条款突变：在签前沟通，必要时寻求法律意见。": "Discuss unexpected terms before signing.",
    "问清报到地址、时间、材料、联系人、设备和账号开通流程。": "Confirm the location, time, required documents and contact for day one.",
    "首日无关键阻塞项。": "No unresolved first-day essentials.",
    "要求不必要敏感材料：询问用途、必要性和安全渠道。": "Ask why any extra sensitive material is needed.",
    "记录团队目标、交付节奏、客户、关键系统与不可触碰风险。": "Map team goals, delivery rhythms, customers and people to meet.",
    "自己的业务学习文档。": "A business learning plan.",
    "资料缺失：在直属上级处按优先级询问。": "Ask your manager which information to prioritise.",
    "对齐前三个月交付优先级、评估标准、汇报节奏，书面记录。": "Agree on priorities and evaluation criteria for the first three months.",
    "3项可验证的成果定义。": "Three measurable outcomes.",
    "目标抽象：追问交付物、完成日期和验收人。": "Ask for deliverables, deadlines and acceptance criteria.",
    "记录实际职责与招聘说明差异、可解决障碍、下一步沟通。": "Compare your first week with the advertised role. Record questions and adjustments.",
    "一份不涉及公司机密的周复盘。": "A review without confidential details.",
    "发现重大不一致：保存合理证据，先正式沟通。": "Keep appropriate records of material differences and seek clarification.",
    "从一个实际开放岗位进入企业官网和国家企业信用信息公示系统，记下公司完整名称、合同主体待确认项和招聘编号。": "Trace a live opening to the employer’s official hiring page.",
    "岗位表中有正式来源链接、主体名称、核验日期。": "An official source, employer and role in the tracker.",
    "官网没有或渠道说法矛盾：标记待核实，不上传身份证或付款。": "Resolve conflicting channel information before sharing details.",
    "对目标JD逐条标注学历、资质、技能、在岗时间等是硬性资格还是偏好；不会的明确标记缺口。": "Mark mandatory qualifications and credentials in each target description.",
    "至少5份JD标出不能用简历措辞弥补的门槛。": "At least five listings with hard requirements identified.",
    "不明白要求：找招聘方澄清，不自行假设具备资格。": "Ask the hiring team about ambiguous wording.",
    "对两条职业路径画出原有能力、新需求和共同能力，找最近一段经历做迁移证据。": "Compare existing and transferable skills for two career paths.",
    "每个方向至少有2项真实迁移能力和1项具体缺口。": "Two genuine transferable skills for each path.",
    "迁移断层明显：先找相邻职责或短期验证项目。": "Test a closer role if the gap is wide.",
    "核查现劳动合同和交接现实，写下最早与最晚可到岗日期及障碍。": "Review notice and handover needs before promising a date.",
    "一份真实的到岗日期区间和影响因素。": "A realistic start window and dependencies.",
    "不确定通知期或竞业：先看合同，必要时咨询专业人士。": "Check your agreement if restrictions are unclear.",
    "填写模板中的岗位、城市、工作模式、薪资底线、最强3条能力证据和当前瓶颈。": "Complete the candidate profile with role, location and experience.",
    "完成 templates/candidate-one-pager.md 的个人副本。": "A completed candidate brief.",
    "信息不全先标未知，不向公共渠道公开敏感信息。": "Mark unknowns and keep personal details private.",
    "对当前清单剔除过期、重复、违法收费、城市不符及核心门槛不满足的岗位。": "Identify expired, duplicate and unsuitable vacancies.",
    "岗位表明确删除/暂停/继续三个状态及原因。": "Separate roles to close, hold or pursue.",
    "岗位供给很少：调整搜索边界并记录代价，不能硬凑数量。": "Adjust search criteria if supply is low.",
    "列当前就业状态、每周可用时间、现金缓冲、可承受面试与搬迁成本。": "Review current work, weekly availability and cash constraints.",
    "有精力/现金约束的真实行动计划。": "A plan you can sustain.",
    "现金紧张：减少高成本试错，先兼顾稳定收入安排。": "Reduce expensive experiments when funds are tight.",
    "主目标A、备选B各选3条公开有效JD，本周做一次匹配复盘后决定是否加大投入。": "Compare three public openings for your main path and three for your backup.",
    "可解释保留A/B或放弃其中一路的证据。": "A reason to keep or drop each path.",
    "样本过少：下一周优先采样，不宣称方向已经验证成功。": "Gather more examples before drawing conclusions.",
    "逐一核对入职离职月、职位名称、实际签约主体和经历是否与可合法提供的资料一致。": "Check start and end months, job titles and responsibilities.",
    "时间线无明显冲突，未确认处标为待核验。": "A consistent timeline with uncertainty marked.",
    "不记得精确日期：合法查询本人资料，不猜测也不篡改。": "Consult records you are entitled to access.",
    "为3个最亮眼的项目补充结果时间窗、基线、数据定义、团队与个人贡献。": "For three strong projects, record timing, calculation and what you owned.",
    "每个数字都能回答“怎么算出来的”和“你具体做了什么”。": "An explanation for each figure.",
    "无法核实数字：删除或改成准确的定性成果。": "Omit numbers that cannot be checked.",
    "挑3句空泛陈述，按照问题—行动—产出—边界重写，并保存改写前后。": "Rewrite three vague claims around problems, actions and outcomes.",
    "形成3组改写对照和证据说明。": "Three before-and-after examples with evidence.",
    "写成套话：用 guides/08-resume-workshop.md 检查事实账本。": "Use a concrete project to replace stock phrases.",
    "选一个可公开项目，写清问题、约束、方案、取舍、结果和失败；删除全部商业秘密。": "Show the problem, method and contribution for one shareable project.",
    "有一份无需泄露雇主机密即可公开的样例说明。": "A portfolio sample cleared for public use.",
    "无法公开任何项目：用自行制作的合成样例并标明模拟。": "Make your own demonstration if none can be shared.",
    "找一位信任的同行，只展示简历前半页20秒，请TA复述目标岗位和两条证据。": "Show the first screen to a trusted peer for 20 seconds.",
    "记录TA复述内容并至少修正一处误读。": "Record their summary and make one improvement.",
    "没人可帮忙：遮住简历后自问目标与证据是否第一眼清晰。": "Hide the résumé and test your own recall.",
    "若转行，在简历第一屏显式对应目标岗位的迁移技能，不隐去原行业和真实日期。": "Map past evidence to the new industry at the top of your résumé.",
    "转行版中有两条能解释为什么能胜任的具体经历。": "Two reasons your experience transfers.",
    "没有匹配项目：先完成公开验证作品，不编造在职经历。": "Build a public demonstration to fill a gap.",
    "将投递版导出PDF，电脑和手机各打开一次检查字体、行距、链接、日期、页数。": "Open the final PDF on desktop and mobile. Check selection and readability.",
    "两端没有截断乱码，可直接投递。": "Both versions display all text correctly.",
    "显示异常：改用常用字体和纯净排版，避免复杂分栏。": "Use common fonts and a simpler structure.",
    "用AI逐条对照脱敏原始事实，仅输出可能夸大、时间矛盾和未证实的断言；人工确认。": "Compare anonymised source facts with AI-assisted edits line by line.",
    "保留人工核实表，未证实条目不出现在最终简历。": "A human-verified checklist with unsupported claims removed.",
    "涉及客户/源码/内部数据：不送入第三方模型，先离线脱敏。": "Keep internal data, client information and code private.",
    "为目标行业收集企业官网、公共平台、商业招聘平台各2条可正常访问的入口。": "Gather employer sites, public recruitment sources and commercial platforms.",
    "有三类来源与核验日期，且岗位能够找到编号或JD。": "Three source types and verification dates.",
    "平台访问失败：记录限制，不伪称已确认岗位开放。": "Record access limits and use an alternative source.",
    "向一个真实认识的人问清是否能走公司正规流程，不付费、不要求跳过审查。": "Ask a real contact about the employer’s referral process.",
    "沟通记录包含岗位编号、材料发送授权和对方可拒绝。": "Role number and a record of where materials go.",
    "被索取内推费或要求“保Offer”：停止，参考人社部风险提示。": "Decline paid referrals or guaranteed offers.",
    "记录每个机会的申请、首次有效回复、约面、实际面试、最终状态日期。": "Record the application, first reply and interview dates for each opportunity.",
    "至少5条岗位留有日期和状态的记录。": "Dates and status for at least five roles.",
    "旧记录缺日期：填未知，不能假造事件日期计算漏斗。": "Mark missing dates as unknown.",
    "同一主体、岗位编号、招聘渠道的重复投递合并并保留渠道差异。": "Match employer, vacancy number and channel to identify duplicates.",
    "统计时每个真实岗位只算一个唯一机会。": "One record per actual role.",
    "同名不同团队：用编号和城市判断，不能简单按职位名删除。": "Use team, location and reference number to distinguish similar titles.",
    "对一个超过3–5工作日未回复且有合理联系渠道的岗位，发送一次简短补充确认。": "Where welcome, follow up once after three to five business days.",
    "在表内记跟进日期和是否得到新的有效信息。": "Follow-up date and any new information.",
    "被明确拒绝或对方未提供联系渠道：不再催促。": "Respect rejections and contact restrictions.",
    "发布公开/自制的作品，不披露前公司机密，链接到求职平台个人资料可选。": "Share original or permitted examples and protect confidential information.",
    "有一条清楚说明个人贡献与局限的作品页面。": "One example explaining your contribution and limits.",
    "不确定版权或保密：不公开，改为合成案例。": "Keep material private if rights or confidentiality are unclear.",
    "按官网、公共招聘、商业平台、转介绍分别记录真实岗位数量与有效沟通。": "Compare employer sites, public sources, platforms and referrals each week.",
    "找到下周主要渠道和一项要停止的低效活动。": "A priority channel and one activity to stop.",
    "样本少：只报告计数，不比较“渠道录用率更高”。": "Use counts for small samples.",
    "核查陌生面试链接、客户端、收款请求的发起方，拒绝远控、贷款和陌生安装包。": "Check unfamiliar interview links, apps and requests for payment.",
    "在求职安全表中写好三条自己的停止条件。": "Three personal rules for safer applications.",
    "遇到可疑链接：从官方域名重新进入招聘渠道确认。": "Return to the employer’s official site to verify a contact.",
    "从 guides/10-interview-answer-bank.md 挑10题，根据实际JD写1–2分钟真实要点。": "Pick ten relevant interview questions and connect them to real examples.",
    "10题有自己的事件和答案，至少有3个可被验证的细节。": "Ten answers in your own words.",
    "不知道怎么答：先补经历素材库，别抄话术。": "Gather experience notes before drafting.",
    "分别准备成果、失败、冲突、取舍、压力五个真实项目故事。": "Prepare stories about results, failure, conflict, trade-offs and learning.",
    "五张卡各有场景、职责、动作、结果、反思。": "Five cards with context, responsibility, action, result and lesson.",
    "材料不足：同一真实项目可以从不同决策角度分析，不编造故事。": "Use different truthful angles on the same project.",
    "请同事或AI针对一个项目连续追问个人贡献、指标、因果、替代方案和失败。": "Ask a peer or an AI tool to probe one project five times.",
    "保存自己答不出的至少两处细节及下次补证行动。": "Two details you could not explain.",
    "AI追问可能不懂业务：结合JD人工修正。": "Check generic questions against the actual business context.",
    "录音90秒，用岗位定位—真实证据—应聘动机结构表达。": "Record 90 seconds on your target, relevant work and motivation.",
    "录音中能在前30秒说清目标与最强证据。": "A clear target and result in the first 30 seconds.",
    "超时：删除不相关背景，不把所有人生履历讲完。": "Cut unrelated background.",
    "准备前90天交付、团队权限、决策流程、考核资源、风险五个反问。": "Rehearse questions about the first 90 days, authority and team needs.",
    "至少3题与目标JD直接有关，不涉及未公开信息。": "Three questions tied to the role.",
    "面试官时间不足：优先问前90天成功定义。": "Ask about early deliverables first.",
    "对空窗、频繁跳槽、管理跨度或技能缺口准备符合事实的简短解释。": "Prepare truthful answers about gaps, frequent moves or team size.",
    "至少3道敏感问题没有时间矛盾和虚构信息。": "Three answers consistent with your timeline.",
    "不知道具体法律边界：只回答与岗位直接相关部分，必要时另询专业人士。": "Stay within relevant facts and seek advice if necessary.",
    "确认面试地址、视频工具、面试官身份并验证设备，避免下载未知远控安装包。": "Confirm the venue, call tool, meeting link and interviewer.",
    "有真实日历提醒、合规会议链接、设备备用预案。": "A calendar entry and verified meeting details.",
    "招聘方渠道异常：通过企业官方入口复核，不发敏感文件。": "Confirm unusual arrangements through the employer.",
    "记录题目、真实作答、自己推断、尚未知道的反馈，评分后只挑两项改进。": "Within 15 minutes, separate the questions, your answers and your interpretation.",
    "一份模板化复盘，明确区分事实/猜测/未知。": "A review separating facts from guesses.",
    "没有真实反馈：标为未知，不臆测失败原因。": "Leave unknown feedback blank or marked unknown.",
    "核对邮件发送人、签约主体、岗位、工作地点、薪酬、附加条件、截止日。": "Check the sender, employing entity, role, pay and outstanding conditions.",
    "所有关键项目有书面来源，未确认处单列。": "A written source for each confirmed term.",
    "只有口头通过：不把它当最终录用，更不贸然辞职。": "Treat a verbal approval as provisional.",
    "根据 guides/11-offer-decision-lab.md 的16项逐个标记已确认、待确认和风险。": "Use the offer guide to check all sixteen signing items.",
    "可复查的书面核验结果，特别是合同主体/背调/入职时间。": "A written review of the key terms.",
    "对方不愿提供核心条款：暂停不可逆动作并谨慎评估。": "Pause the decision if core terms are unavailable.",
    "问清额外月数是否无条件固定、奖金考核、入离职是否折算、付款周期。": "Ask whether extra pay periods are guaranteed and how performance pay works.",
    "分离已确认固定现金和不确定浮动收入。": "Confirmed fixed amounts separated from variable pay.",
    "对方只口头说“通常有”：将其留在不确定栏。": "Treat verbal expectations as uncertain.",
    "把新公司通勤、房租、异地搬迁与现职比较，全部换算成年度数据。": "Estimate changes to commuting, housing and relocation costs.",
    "能说出两个Offer在确定现金减增量成本后的差额。": "The cash difference after additional costs.",
    "没有准确数据：列估计区间，不精确到个位数。": "Use a range for missing figures.",
    "找出现劳动合同和保密竞业/服务期协议，记录限制范围、补偿、时间与履行状态。": "Review service commitments, confidentiality and post-employment restrictions.",
    "形成待核实清单并知道需要咨询哪位专业人员。": "Questions and the right professional to ask.",
    "存在争议：先咨询专业人士，不给新雇主透露前雇主机密。": "Get advice on disputed obligations.",
    "确认背调机构、目的、现雇主联系人限制、授权及错误更正渠道。": "Confirm the background check provider, purpose, scope and contact with your employer.",
    "书面可解释的信息处理和联络范围。": "The agreed data and contact scope in writing.",
    "要求提供无关敏感资料或内部源码：停止提交并请求合理替代。": "Question requests for unrelated or internal information.",
    "若只有一个Offer，也拿“留在现职或继续求职”作备选；比较确定现金、职责、风险与家庭影响。": "Compare the offer to another option, including staying where you are.",
    "一页可审阅的优势、劣势与未知项表。": "One page of advantages, trade-offs and unknowns.",
    "无法量化非现金因素：用证据与偏好排序，不随意赋精确金额。": "Use concrete examples to compare non-cash factors.",
    "写目标固定现金、合理依据、个人底线、可接受替代项，向招聘方请求书面确认。": "Draft a reasoned fixed-pay request and agree on response dates.",
    "形成一轮礼貌谈薪话术和双方约定的下一步日期。": "A polite script and a deadline.",
    "企业预算不变：理性接受/拒绝，禁止伪造竞争Offer。": "Review your options if the budget is fixed.",
    "按合同期限核对《劳动合同法》第19条相关试用期规则、试用期工资和工作地点。": "Compare probation wording and contract duration with current official rules.",
    "有合同条款与法定规则对照清单。": "A checklist of terms to verify.",
    "出现冲突：保存记录并咨询当地人社或法律服务。": "Keep a record and seek professional advice about conflicts.",
    "向新单位询问缴纳主体、时间、参保地及本人需要提供的材料。": "Ask who handles contributions and records, when and through which channel.",
    "有官方或单位的明确办理步骤，不假设各地一致。": "Clear steps from the employer or relevant authority.",
    "属地规则不清楚：拨打12333或使用当地人社平台核实。": "Confirm local rules with the responsible agency.",
    "与直属上级确认第1、4、12周预期交付物和评价标准。": "Agree on deliverables for weeks one, four and twelve with your manager.",
    "一份有负责人确认的30/60/90天计划草案。": "A confirmed 30-, 60- and 90-day plan.",
    "职责模糊：先问关键问题和优先级，不擅自承诺业绩。": "Ask about the most important problem and success criteria.",
    "只通过官方HR核验渠道提交确有必要的本人资料，保存授权与上传记录。": "Submit only required onboarding documents through a verified HR channel.",
    "有提交材料清单和接收方来源记录。": "A list of materials and verified recipients.",
    "收到第三方收款或未知上传链接：暂停并向官方HR再次核实。": "Pause and verify unexpected payment or upload requests.",
    "受阻处理：": "If stuck · ",
    "当前浏览器无法读取或保存本机数据。请导出进度 JSON 手动备份。": "Storage is unavailable. Export a JSON backup to keep your progress.",
    "新增后可直接在表格里调整状态。「已结束」保留此前到达的最高阶段；直接新增已结束的记录不推定曾获 Offer。请及时记录实际进度。": "Update the stage in the table. Closing a record keeps its previous best stage. Jobs added as closed are not counted as offers.",
    "每条记录独立保存在当前浏览器。CSV 导出会对电子表格公式前缀做安全转义；不要上传含隐私的备份到公开仓库。": "Records stay in this browser. CSV exports escape formula prefixes. Keep your backups private.",
    "微信 AIPMAndy（备注「社招 Offer」）· 免费教材无需留资。需要岗位定位、简历证据或模拟面试，可进一步沟通。": "The guide is free to use without registration. For help with targeting, résumé evidence or interviews, contact AIPMAndy on WeChat."
};
    const original = new WeakMap();
    function lookup(s) {
      if (Object.prototype.hasOwnProperty.call(strings,s)) return strings[s];

      return s
        .replace(/^年度固定现金 (.*?) − 额外年成本；目标奖金 (.*?)（不计入确定收入）$/,(_,pay,target)=>'Fixed pay '+pay+' less annual costs. Variable bonus '+(target==='未填写'?'unknown':target)+' excluded.')
        .replace(/^B − A 的年度固定现金差：(.*?)。税前粗算，未计算个税、社保及其他利益。$/, 'B − A · annual difference before tax $1. Excludes social insurance and other benefits.')
        .replace(/([\d,.]) 元/g,'$1 CNY')
        .replace(/^更新 (.+) 的状态$/, 'Update the stage for $1')
        .replace(/^删除记录 (.+)$/, 'Delete record for $1')
        .replace(/^(\d+ \/ \d+) 个结果$/, '$1 results')
        .replace(/^证据累计 (\d+) \/ 24；当前证据最少：(.+)。这是自评.*$/,(_,score,names)=>score+' / 24 points. Practise '+names.split('、').map(n=>strings[n]).join(' and ')+'. This is a self-assessment, not a promotion prediction.')
        .replace(/^持续年度保底税前现金：(.+)\n首年如签字费符合兑现条件：(.+)\n另有非保证浮动奖金预估：(.+)（不计入保底）$/,'Guaranteed annual gross pay $1\nFirst year with eligible signing bonus $2\nAdditional variable bonus $3')
        .replace(/^显示 (\d+) 项 · 总计 (\d+) 项$/, 'Showing $1 of $2 tasks')
        .replace(/^已完成 (\d+) \/ (\d+) 项$/, '$1 of $2 done')
        .replace(/^当前显示\s*(\d+) 项$/, '$1 shown')
        .replace(/^(\d+)项$/, '$1 tasks')
        .replace(/^第(\d+)周$/, 'Week $1')
        .replace(/^(\d+(?:\.\d+)?)个月$/, '$1 months')
        .replace(/^约 ([\d,]+) 元$/, 'About ¥$1')
        .replace(/^(\d+ \/ \d+) 天$/, '$1 days')
        .replace(/^(\d+) 薪$/, '$1 months')
        .replace(/^找到 (\d+) \/ (\d+) 部 \/ 本作品$/, '$1 of $2 titles')
        .replace(/^第(\d+)章 · (.*?) · (\d+\/\d+)$/,(_,n,x,f)=>n+' · '+(strings[x]||x)+' · '+f)
        .replace(/^S(\d+-\d+) · (定位|简历|渠道|面试|入职)$/,(_,id,x)=>'S'+id+' · '+strings[x])
        .replace(/^(?:完成：?|标记完成：?)(.*)$/, (z,k)=>strings[k]?'Mark complete — '+strings[k]:z)
        .replace(/(◈ |▥ |▤ |◎ |↗ )?(电影|电视剧|纪录片|书籍|系统思维|决策判断|情绪与自洽|职业与商业|沟通与关系|执行与成长|职业定位|向上管理|价值表达|影响力与协作|带队与晋升|边界与谈判)(?= · |$| \/ )/g, (z,icon,k)=>(icon||'')+(strings[k]||k));
    }
    window.guideTerm = s => english ? lookup(s) : s;
    function translateNode(node){
      const parent=node.parentElement;
      if(!parent || parent.closest('script,style,textarea,svg,#lead,#mast,#support,#practice-note,#manual,.notice-pop,[data-en],[contenteditable]')) return;
      if(parent.closest('#jobRows td') && !parent.matches('option,button') && !parent.hasAttribute('colspan')) return;
      if(original.has(node)){
        const [zh,en]=original.get(node);
        if(node.data===en || node.data===zh){
          const next=t(zh,en);
          if(next!==node.data)node.data=next;
          return;
        }
        original.delete(node);
      }
      if(!english || !/[\u4e00-\u9fff]/.test(node.data))return;
      const source=node.data, s=source.trim();
      const translation=lookup(s);
      if(s===translation) return;
      if(parent.tagName==='OPTION' && !parent.hasAttribute('value'))parent.value=parent.value;
      const en=source.replace(s,()=>translation);
      original.set(node,[source,en]);
      node.data=en;
    }

    // A separate tab keeps the current exercise and scroll position while reading Chinese material.
    const sourceLinks = new WeakMap();
    function setReadingLink(a) {
      if (!sourceLinks.has(a)) {
        const ref = a.getAttribute('href') || '';
        if (!/^(?!https?:|\/|#)[^?#]+\.(?:html|md|pdf)(?:#.*)?$/i.test(ref)) return;
        sourceLinks.set(a, ['href','target','rel','title'].map(name=>[name,a.getAttribute(name)]));
      }
      const saved=sourceLinks.get(a);
      if (!english) {
        for(const [name,value] of saved) {
          if (value===null) a.removeAttribute(name); else a.setAttribute(name,value);
        }
        return;
      }
      a.target='_blank';
      a.relList.add('noopener');
      a.title='Original in Chinese · Close the new tab to return';
    }
    function localizeReader(scope){
      if(scope.nodeType===1) {
        if(scope.matches('a[href]')) setReadingLink(scope);
        scope.querySelectorAll('a[href]').forEach(setReadingLink);
      }
      if(scope.nodeType===3) return translateNode(scope);
      if(scope.nodeType!==1 || scope.matches('script,style,textarea,svg,#lead,#mast,#support,#practice-note,#manual,[data-en]'))return;
      const nodes=document.createTreeWalker(scope,NodeFilter.SHOW_TEXT);
      while(nodes.nextNode())translateNode(nodes.currentNode);
      for (const el of [scope,...scope.querySelectorAll('[placeholder],[aria-label]')]) {
        if (el.closest('#lead,#mast,#support,#practice-note,#manual,[data-label-en]'))continue;
        for(const attr of ['placeholder','aria-label']) {
          if (!el.hasAttribute(attr)) continue;
          const key='data-original-'+attr;
          const value=el.getAttribute(key)||el.getAttribute(attr);
          const en=lookup(value);
          if(value!==en){
            el.setAttribute(key,value);
            el.setAttribute(attr,t(value,en));
          }
        }
      }
    }
    new MutationObserver(records=>{
      if(!english)return;
      for(const record of records){
        if(record.type==='characterData')translateNode(record.target);
        else record.addedNodes.forEach(localizeReader);
      }
    }).observe(document.body,{childList:true,subtree:true,characterData:true});


    function applyLanguage() {
      clearCopyFeedback();
      root.lang=t('zh-CN','en');
      document.title=t(title,"Job search and offer tracker · Andy");
      summary.content=t(abstract,"Choose a job search stage, track applications, compare pay and keep your progress offline with a 100-task workbook.");
      locale.textContent=t('EN','中文');
      locale.lang=t('en','zh-CN');
      locale.setAttribute('aria-label',t('EN · Switch to English','中文 · 切换为中文'));
      all('[data-en]').forEach(el => {
        if (!el.hasAttribute('data-zh')) el.dataset.zh=el.textContent;
        el.textContent=t(el.dataset.zh,el.dataset.en);
      });
      all('[data-label-en]').forEach(el => {
        if (!el.dataset.labelZh) el.dataset.labelZh=el.getAttribute('aria-label');
        el.setAttribute('aria-label',t(el.dataset.labelZh,el.dataset.labelEn));
      });
      by('en-hint').hidden=!english;
      if (choices.length) choose(active);
      else { update(); refreshPractice(); }
      by('en-hint').textContent="Chinese originals open in a new tab. Close that tab to return to this exercise.";
      localizeReader(document.body);
    }
    locale.onclick = () => {
      english=!english;
      try { localStorage.setItem(prefs,t('zh','en')); } catch {}
      if (params.has('lang')) {
        const here=new URL(location.href);
        here.searchParams.delete('lang');
        try { history.replaceState(null,'',here); } catch {}
      }
      applyLanguage();
    };
    refreshPractice=mountPractice({
      "cases": {
        "target": [
          [
            "岗位筛选标准",
            "Role shortlist"
          ],
          [
            "目标岗位",
            "Target role"
          ],
          [
            "必须满足的一条条件",
            "One requirement"
          ]
        ],
        "resume": [
          [
            "项目经历",
            "Résumé bullet"
          ],
          [
            "我采取的行动",
            "Action I took"
          ],
          [
            "带来什么变化，如何核实",
            "Result and evidence"
          ]
        ],
        "channels": [
          [
            "内推请求",
            "Referral request"
          ],
          [
            "想投的具体职位",
            "Open position"
          ],
          [
            "匹配它的经历",
            "Relevant experience"
          ]
        ],
        "interview": [
          [
            "面试回答",
            "Interview answer"
          ],
          [
            "遇到的问题与行动",
            "Challenge and action"
          ],
          [
            "结果与复盘",
            "Outcome and reflection"
          ]
        ],
        "offer": [
          [
            "录用条件确认函",
            "Offer clarification"
          ],
          [
            "已确认的条件",
            "Confirmed terms"
          ],
          [
            "希望对方书面确认什么",
            "What to confirm in writing"
          ]
        ],
        "start": [
          [
            "入职沟通提纲",
            "Onboarding agenda"
          ],
          [
            "第一阶段交付",
            "First deliverable"
          ],
          [
            "与主管确认的标准",
            "Success criteria to confirm"
          ]
        ]
      },
      "site": "how-to-get-offer",
      "purpose": [
        "把经历改成能直接使用的文字",
        "Turn an experience into a draft"
      ],
      "service": [
        [
          "求职陪跑",
          "Job search coaching"
        ],
        [
          "需要他人反馈？可了解如何梳理目标岗位、项目经历和面试表达。",
          "Get feedback on role fit, project evidence and interview answers."
        ]
      ],
      "target": "career",
      "mode": "search"
    });
    applyLanguage();
  };
  if (document.readyState==='loading') document.addEventListener('DOMContentLoaded',init,{once:true});
  else init();
})();
