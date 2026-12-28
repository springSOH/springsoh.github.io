import {normalizeCatalog,catalogPayload,decodeDocument,validArtwork,MAX_COVER_LENGTH} from './music-catalog-model.mjs?v=2';
let session=null;
window.addEventListener('beforeunload',e=>{if(session?.dirty){e.preventDefault();e.returnValue=''}});
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};
const append=(parent,...children)=>{parent.append(...children);return parent};
const btn=(label,fn,cls='secondary')=>{const b=el('button',label,cls);b.type='button';b.onclick=fn;return b};
const a=(label,href)=>{const n=el('a',label,'admin-link');n.href=href;return n};
const card=(title)=>append(el('section',undefined,'card'),el('h2',title));
const clone=c=>JSON.parse(JSON.stringify(c));
const cacheKey='soh-published-music-catalog-v1';
function artwork(value,alt=''){const img=el('img');img.src=validArtwork(value)?value:'assets/logo.webp';img.alt=alt;img.loading='lazy';img.addEventListener('error',()=>{if(!img.dataset.fallback){img.dataset.fallback='1';img.src='assets/logo.webp'}},{once:false});return img}
function today(){const p=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Kampala',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());const v=Object.fromEntries(p.map(x=>[x.type,x.value]));return v.year+'-'+v.month+'-'+v.day}
function replaceSelection(arr,title,on){const rest=arr.filter(t=>t!==title);return on?[title,...rest]:rest}
async function resizeArtwork(file){
 if(!file||!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error('Choose a JPG, PNG or WebP image.');
 if(file.size>8*1024*1024)throw Error('Choose an image under 8 MB.');
 const objectUrl=URL.createObjectURL(file);
 try{
  const image=new Image();image.src=objectUrl;await image.decode();
  if(!image.width||!image.height)throw Error('The image could not be opened.');
  const max=420,scale=Math.min(1,max/Math.max(image.width,image.height)),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(image.width*scale));canvas.height=Math.max(1,Math.round(image.height*scale));
  const context=canvas.getContext('2d');context.fillStyle='#f6f6f4';context.fillRect(0,0,canvas.width,canvas.height);context.drawImage(image,0,0,canvas.width,canvas.height);
  for(const quality of [.82,.68,.52,.4]){const value=canvas.toDataURL('image/jpeg',quality);if(value.length<=MAX_COVER_LENGTH&&validArtwork(value))return value}
  throw Error('The image is too large after compression. Use a smaller image or an HTTPS image link.');
 }finally{URL.revokeObjectURL(objectUrl)}
}
function setStateDirty(s){s.dirty=catalogPayload(s.draft)!==catalogPayload(s.base)}
function newSession(user,baseline){const c=normalizeCatalog(baseline);return {uid:user.uid,base:c,draft:clone(c),revision:0,dirty:false,connection:'checking',message:'Checking the shared catalogue…'}}
function writeCache(payload,revision){try{localStorage.setItem(cacheKey,JSON.stringify({schema:1,revision,payload}))}catch{}}
function metric(label,count,note){return append(el('div',undefined,'metric'),el('span',label),el('strong',String(count)),el('small',note,'kpi-note'))}
function field(grid,label,key,value,type='text',config={}){
 const group=el('div',undefined,'music-edit-field'+(config.full?' full':'')),lab=el('label',label),input=el(type==='textarea'?'textarea':type==='select'?'select':'input');input.id='music-edit-'+key;lab.htmlFor=input.id;input.name=key;
 if(type==='select'){for(const option of config.options||[]){const o=el('option',typeof option==='string'?option:option.label);o.value=typeof option==='string'?option:option.value;input.append(o)}}else if(type!=='textarea')input.type=type;
 if(type==='checkbox')input.checked=!!value;else input.value=value??'';
 input.required=!!config.required;input.readOnly=!!config.readonly;if(config.max)input.maxLength=config.max;if(config.placeholder)input.placeholder=config.placeholder;if(type==='textarea')input.rows=config.rows||4;
 group.append(lab,input);if(config.hint)group.append(el('small',config.hint,'music-field-hint'));grid.append(group);return input
}
function artworkField(grid,value){
 const group=el('div',undefined,'music-art-field full'),preview=artwork(value,'Artwork preview'),right=el('div'),textGroup=el('div'),url=field(textGroup,'Artwork URL or existing asset path','cover',value.startsWith('data:')?'':value,'text',{max:2048,placeholder:'https://… or assets/…'});
 let imageValue=value;
 const upload=el('input');upload.type='file';upload.accept='image/jpeg,image/png,image/webp';upload.id='music-art-upload';const upLabel=el('label','Upload artwork');upLabel.htmlFor=upload.id;
 const note=el('small',value.startsWith('data:')?'Uploaded image retained.':'Choose an image or enter an image link.','music-field-hint');
 url.oninput=()=>{imageValue=url.value.trim()||'assets/logo.webp';preview.src=validArtwork(imageValue)?imageValue:'assets/logo.webp'};
 upload.onchange=async()=>{if(!upload.files?.[0])return;upload.disabled=true;try{imageValue=await resizeArtwork(upload.files[0]);preview.src=imageValue;url.value='';note.textContent='Artwork ready. It will be included when you publish.'}catch(e){note.textContent=e.message}finally{upload.disabled=false;upload.value=''}};
 right.append(textGroup,upLabel,upload,note);group.append(preview,right);grid.append(group);return {get value(){return imageValue}}
}
function dialog(host,title){
 const d=el('dialog',undefined,'music-edit-dialog'),h=el('h2',title);h.id='music-dialog-title';d.setAttribute('aria-labelledby',h.id);const close=btn('×',()=>d.close(),'music-modal-close');close.setAttribute('aria-label','Close editor');d.append(append(el('header',undefined,'music-modal-head'),h,close));d.addEventListener('close',()=>d.remove(),{once:true});d.addEventListener('click',e=>{if(e.target===d)d.close()});host.append(d);return d
}
function energy(s){return s.connection==='ready'||s.connection==='empty'}
export async function mountMusicEditor(container,opts){
 const {user,db,auth,getDocFromServer,doc,runTransaction,serverTimestamp,permitted,lock,lyricsOnly=false}=opts;
 const ref=doc(db,'publicMusicCatalog','current');
 const baseline=window.SOH_CATALOG_BASELINE||window.SOH_CATALOG;
 if(!baseline){container.append(el('p','The original catalogue could not be loaded. Reload this page.'));return}
 try{if(!session||session.uid!==user.uid)session=newSession(user,baseline)}catch(e){container.append(el('p','The catalogue format could not be loaded. '+e.message));return}
 const s=session;
 const wrapper=el('div',undefined,'music-editor'),statusBar=el('section',undefined,'music-publish-bar'),statusCopy=el('div'),statusTitle=el('strong'),statusText=el('p'),publishButton=btn('Publish changes',publish,'music-publish-button'),retry=btn('Retry connection',load),discard=btn('Discard draft',()=>{if(!s.dirty||confirm('Discard all unpublished catalogue edits?')){s.draft=clone(s.base);s.dirty=false;render();load()}});
 statusCopy.append(statusTitle,statusText);statusBar.append(statusCopy,append(el('div',undefined,'music-publish-actions'),retry,discard,publishButton));wrapper.append(statusBar);
 const content=el('div');wrapper.append(content);container.append(wrapper);
 let filter='',albumFilter='',shown='songs';
 function updateStatus(){
  const labels={checking:'Connecting to catalogue',ready:'Connected · public catalogue',empty:'Connected · ready for first publication',blocked:'Publishing not connected',error:'Catalogue unavailable',conflict:'Publication conflict',publishing:'Publishing changes…'};
  statusTitle.textContent=labels[s.connection]||'Catalogue editor';statusBar.dataset.state=s.connection;statusText.textContent=s.message+(s.dirty?' · Unpublished changes in this tab.':'');
  publishButton.textContent=s.connection==='empty'?'Publish catalogue':'Publish changes';publishButton.disabled=!energy(s)||(!s.dirty&&s.connection!=='empty');retry.hidden=energy(s)||s.connection==='checking'||s.connection==='publishing';discard.disabled=!s.dirty||s.connection==='publishing';
 }
 function render(){
  updateStatus();
  const c=s.draft,rows=c.songs,grid=el('div',undefined,'grid music-editor-metrics');
  grid.append(metric('Songs',rows.length,'Catalogue records'),metric('Albums',new Set([...c.albums.map(x=>x.name),...rows.map(x=>x.album)]).size,'Including singles'),metric('Songs with lyrics',rows.filter(r=>r.lyrics?.trim()).length,'Lyrics supplied'),metric('New releases',c.newReleases.length,'Selected tracks'));
  content.replaceChildren(grid);
  if(!lyricsOnly){
   const albums=card('Albums'),albumHead=append(el('div',undefined,'music-section-tools'),btn('+ Add Album',()=>editAlbum(null),'music-add-button'),a('View public music page','music.html'));
   albums.append(albumHead);const gallery=el('div',undefined,'music-admin-album-grid');
   for(const entry of c.albums){
    const count=rows.filter(x=>x.album===entry.name).length;
    const tile=el('article',undefined,'music-admin-album'),info=append(el('div'),el('h3',entry.name),el('p',count+' '+(count===1?'song':'songs'))),tools=append(el('div',undefined,'music-album-actions'),btn('Edit',()=>editAlbum(entry.name)),btn('Remove',()=>removeAlbum(entry.name),'music-remove-button'));
    tile.append(artwork(entry.cover,entry.name+' cover'),info,tools);gallery.append(tile)
   }
   const singles=rows.filter(x=>x.album==='Single').length;if(singles&&!c.albums.some(x=>x.name==='Single')){const tile=el('article',undefined,'music-admin-album');tile.append(artwork('assets/logo.webp'),append(el('div'),el('h3','Singles'),el('p',singles+' '+(singles===1?'song':'songs'))),btn('View songs',()=>{albumFilter='Single';render();content.querySelector('.music-song-register')?.scrollIntoView({block:'start',behavior:'smooth'})}));gallery.append(tile)}
   if(!gallery.children.length)gallery.append(el('p','No albums yet. Add the first album.'));albums.append(gallery);content.append(albums);
  }
  const songsCard=card(lyricsOnly?'Song Lyrics':'Songs');songsCard.classList.add('music-song-register');const toolbar=el('div',undefined,'music-section-tools');
  if(!lyricsOnly)toolbar.append(btn('+ Add Song',()=>editSong(null),'music-add-button'));toolbar.append(a('Music Support Inquiries','song-reports-admin.html'));songsCard.append(toolbar);
  const filters=el('div',undefined,'filters'),search=el('input'),select=el('select'),count=el('span',undefined,'filter-count'),host=el('div',undefined,'data-table-wrap');search.type='search';search.placeholder='Search song titles or albums…';search.setAttribute('aria-label','Search songs');search.value=filter;select.setAttribute('aria-label','Filter by album');
  const any=el('option','All albums');any.value='';select.append(any);for(const name of new Set([...c.albums.map(x=>x.name),...rows.map(x=>x.album)])){const o=el('option',name);o.value=name;select.append(o)}
  select.value=albumFilter;filters.append(search,select,count);songsCard.append(filters,host);
  function draw(){filter=search.value;albumFilter=select.value;const result=rows.filter(x=>(!albumFilter||x.album===albumFilter)&&String(x.title+' '+x.album).toLowerCase().includes(filter.trim().toLowerCase()));count.textContent=result.length+' of '+rows.length+' songs';
   const table=el('table',undefined,'data-table music-admin-table'),thead=el('thead'),headers=lyricsOnly?['Artwork','Song','Album','Lyrics','Actions']:['Artwork','Song','Album','Media','Release','Actions'],tr=el('tr');for(const h of headers){const th=el('th',h);th.scope='col';tr.append(th)}thead.append(tr);const tbody=el('tbody');
   for(const song of result){
    const row=el('tr'),title=append(el('div'),el('strong',song.title),song.description&&!lyricsOnly?el('small',song.description.slice(0,80)+(song.description.length>80?'…':''),'music-song-description'):el('small',song.lyrics?.trim()?'Lyrics available':'No lyrics','music-song-description'));
    const actions=append(el('div',undefined,'music-row-actions'),btn(lyricsOnly?'Edit lyrics':'Edit song',()=>editSong(song.title)),a('Open song','soh-web-song.html?song='+encodeURIComponent(song.title)+'&report=2'));
    if(!lyricsOnly)actions.append(btn('Remove',()=>removeSong(song.title),'music-remove-button'));
    const values=lyricsOnly?[artwork(song.cover),title,song.album,song.lyrics?.trim()?'Available':'Not supplied',actions]:[artwork(song.cover),title,song.album,[song.youtube?'Video':'',song.audio?'Audio':'',song.listen?'Streaming':''].filter(Boolean).join(' · ')||'No links',song.date|| (song.release?'New release':'—'),actions];
    for(const v of values){const td=el('td');if(v instanceof Node)td.append(v);else td.textContent=v;row.append(td)}tbody.append(row)
   }
   if(!result.length){const td=el('td','No matching songs.','empty');td.colSpan=headers.length;tbody.append(append(el('tr'),td))}
   table.append(thead,tbody);host.replaceChildren(table)
  }
  search.oninput=draw;select.onchange=draw;draw();content.append(songsCard);
  content.append(append(el('section',undefined,'card music-publish-note'),el('h2','Publishing'),el('p','Save edits into the draft, then use Publish changes to update the website and app together. Existing song titles and album names are locked to protect their public links and engagement history. New titles can be edited before first publication. Choose a released song to feature on the app homepage. If none is selected, the latest dated release is used automatically. The app may also include dated releases and popular songs in its automatic lists.'),el('p','Audio and video are linked to your existing authorized hosting platforms; this editor uploads artwork only.')));
 }
 async function load(){
  if(s.connection==='publishing')return;
  s.connection='checking';s.message='Checking the shared catalogue…';updateStatus();
  try{
   const snap=await getDocFromServer(ref);
   if(!snap.exists()){
    if(s.revision>0){s.connection='conflict';s.message='The published catalogue was removed. Discard your draft and reload before publishing.'}
    else{s.connection='empty';s.message='Original catalogue loaded. The first publication will create the shared catalogue.'}
   }else{
    const remote=decodeDocument(snap.data());
    if(s.dirty&&remote.revision!==s.revision){s.connection='conflict';s.message='The live catalogue changed since your draft was created. Discard the draft to load the latest version.'}
    else{
     s.base=remote.catalog;s.revision=remote.revision;if(!s.dirty)s.draft=clone(remote.catalog);s.connection='ready';s.message='Published version '+s.revision+'.';window.SOH_CATALOG=clone(remote.catalog)
    }
   }
  }catch(e){
   s.connection=e?.code==='permission-denied'?'blocked':'error';
   s.message=e?.code==='permission-denied'?'Enable the publicMusicCatalog/current rule in the choir Firebase project to publish. You can still prepare edits in this tab.':'Could not verify the shared catalogue. Your original music remains available; publishing is paused.'
  }
  render()
 }
 function commitDraft(next,dialog,feedback){
  if(s.connection==='publishing'){feedback.textContent='Wait until publishing finishes.';return}
  try{const candidate=normalizeCatalog(next);catalogPayload(candidate);s.draft=candidate;setStateDirty(s);dialog?.close();render()}catch(e){feedback.textContent=e.message}
 }
 function editSong(oldTitle){
  if(s.connection==='publishing'||s.connection==='checking')return;
  const prior=s.draft.songs.find(x=>x.title===oldTitle)||{title:'',album:albumFilter||s.draft.albums[0]?.name||'Single',cover:'assets/logo.webp',lyrics:'',description:'',release:false,youtube:'',audio:'',howwe:'',listen:''},exists=!!oldTitle,published=s.base.songs.some(x=>x.title===oldTitle);
  const d=dialog(wrapper,lyricsOnly?'Edit lyrics':exists?'Edit song':'Add song'),form=el('form',undefined,'music-edit-form'),grid=el('div',undefined,'music-edit-grid'),feedback=el('p','','music-edit-feedback');feedback.setAttribute('role','status');
  const title=field(grid,'Song title','title',prior.title,'text',{required:true,max:150,readonly:published||lyricsOnly,full:lyricsOnly,hint:published?'Published title is the permanent song link and activity key.':undefined});
  let album,cover,date,release,youtube,audio,howwe,listen,description,writer,producer,genre,newRelease,topPick,feature;
  if(!lyricsOnly){
   album=field(grid,'Album','album',prior.album,'select',{options:[...new Set([...s.draft.albums.map(x=>x.name),'Single'])]});
   cover=artworkField(grid,prior.cover);date=field(grid,'Release date','date',prior.date||'','date',{hint:'Used by the automatic latest-release cards.'});
   release=field(grid,'Release (eligible for latest release)','release',prior.release,'checkbox');
   youtube=field(grid,'YouTube video URL','youtube',prior.youtube,'url',{max:2048,full:true,placeholder:'https://youtu.be/…'});
   audio=field(grid,'Audio / download URL','audio',prior.audio,'url',{max:2048,full:true,placeholder:'https://…'});
   howwe=field(grid,'Howwe music page','howwe',prior.howwe,'url',{max:2048});listen=field(grid,'Official streaming link','listen',prior.listen,'url',{max:2048});
   writer=field(grid,'Written by','writer',prior.writer||prior.songwriter||prior.composer||'','text',{max:200});producer=field(grid,'Producer','producer',prior.producer,'text',{max:200});genre=field(grid,'Genre','genre',prior.genre,'text',{max:200});
   feature=field(grid,'Feature on app home (Our Latest Release)','feature',s.draft.featured===prior.title,'checkbox',{hint:'Only one released song can be featured at a time.'});
   newRelease=field(grid,'Include in curated New Releases','newRelease',s.draft.newReleases.includes(prior.title),'checkbox');topPick=field(grid,'Include in curated Top Picks','topPick',s.draft.topPicks.includes(prior.title),'checkbox');
   description=field(grid,'Song description','description',prior.description,'textarea',{max:4000,full:true,rows:3});
  }
  const alignment=field(grid,'Lyrics alignment','lyrics-align',prior.lyricsAlign||'left','select',{full:true,options:[{value:'left',label:'Left'},{value:'center',label:'Centre'},{value:'right',label:'Right'}],hint:'Applies to this song on the website and app after publishing.'});
  const lyrics=field(grid,'Lyrics','lyrics',prior.lyrics,'textarea',{max:12000,full:true,rows:9});
  lyrics.style.textAlign=alignment.value;alignment.onchange=()=>{lyrics.style.textAlign=alignment.value};
  const save=el('button','Save to draft','music-add-button');save.type='submit';form.append(grid,feedback,append(el('footer',undefined,'music-modal-actions'),btn('Cancel',()=>d.close()),save));d.append(form);
  form.onsubmit=e=>{e.preventDefault();const next=clone(s.draft),index=next.songs.findIndex(x=>x.title===oldTitle);
   let value={...prior,lyrics:lyrics.value,lyricsAlign:alignment.value};
   if(!lyricsOnly){value={...value,title:title.value.trim(),album:album.value,cover:cover.value,youtube:youtube.value,audio:audio.value,howwe:howwe.value,listen:listen.value,release:release.checked,date:date.value,description:description.value,writer:writer.value,producer:producer.value,genre:genre.value};
    if(oldTitle&&oldTitle!==value.title){next.newReleases=next.newReleases.filter(t=>t!==oldTitle);next.topPicks=next.topPicks.filter(t=>t!==oldTitle);if(next.featured===oldTitle)next.featured=value.title}
    if(feature.checked){if(!value.release||!value.date){feedback.textContent="Mark this song as a release and enter its release date before featuring it.";return}next.featured=value.title}else if(next.featured===value.title||next.featured===oldTitle)next.featured="";
    next.newReleases=replaceSelection(next.newReleases,value.title,newRelease.checked);next.topPicks=replaceSelection(next.topPicks,value.title,topPick.checked)
   }
   if(index>=0)next.songs[index]=value;else next.songs.push(value);commitDraft(next,d,feedback)
  };d.showModal()
 }
 function editAlbum(oldName){
  if(s.connection==='publishing'||s.connection==='checking')return;
  const prior=s.draft.albums.find(x=>x.name===oldName)||{name:'',cover:'assets/logo.webp',description:''},published=s.base.albums.some(x=>x.name===oldName);const d=dialog(wrapper,oldName?'Edit album':'Add album'),form=el('form',undefined,'music-edit-form'),grid=el('div',undefined,'music-edit-grid'),name=field(grid,'Album name','album-name',prior.name,'text',{required:true,max:120,readonly:published,full:true,hint:published?'Published names are kept to preserve album links.':undefined}),cover=artworkField(grid,prior.cover),description=field(grid,'Album description','album-description',prior.description||'','textarea',{max:3000,full:true,rows:4}),feedback=el('p','','music-edit-feedback');feedback.setAttribute('role','status');const save=el('button','Save to draft','music-add-button');save.type='submit';form.append(grid,feedback,append(el('footer',undefined,'music-modal-actions'),btn('Cancel',()=>d.close()),save));d.append(form);
  form.onsubmit=e=>{e.preventDefault();const next=clone(s.draft),index=next.albums.findIndex(x=>x.name===oldName),value={name:name.value.trim(),cover:cover.value,description:description.value};if(index>=0){next.albums[index]=value;if(value.name!==oldName)for(const song of next.songs)if(song.album===oldName)song.album=value.name}else next.albums.push(value);commitDraft(next,d,feedback)};d.showModal()
 }
 function removeSong(title){if(s.connection==='publishing'||s.connection==='checking')return;if(!confirm('Remove "'+title+'" from the draft? Publishing will remove its public page from the catalogue. Existing reports and engagement records are not deleted.'))return;const next=clone(s.draft);next.songs=next.songs.filter(x=>x.title!==title);next.newReleases=next.newReleases.filter(x=>x!==title);next.topPicks=next.topPicks.filter(x=>x!==title);if(next.featured===title)next.featured='';const notice=el('p','','music-edit-feedback');commitDraft(next,null,notice);if(notice.textContent)s.message=notice.textContent;updateStatus()}
 function removeAlbum(name){if(s.connection==='publishing'||s.connection==='checking')return;if(s.draft.songs.some(x=>x.album===name)){s.message='Move all songs out of '+name+' before removing the album.';updateStatus();return}if(!confirm('Remove album "'+name+'" from the draft?'))return;const next=clone(s.draft);next.albums=next.albums.filter(x=>x.name!==name);const notice=el('p','','music-edit-feedback');commitDraft(next,null,notice);if(notice.textContent)s.message=notice.textContent;updateStatus()}
 async function publish(){
  if(!energy(s)||(!s.dirty&&s.connection!=='empty'))return;
  if(!confirm('Publish these catalogue changes to the public Spring of Hope Choir website and app?'))return;
  s.connection='publishing';s.message='Verifying administrator access…';updateStatus();
  try{
   if(!await permitted()||auth.currentUser?.uid!==user.uid){lock('Your account is not authorized. Return to sign in.');return}
   const payload=catalogPayload(s.draft),expected=s.revision;s.connection='publishing';s.message='Saving the shared catalogue…';updateStatus();
   const revision=await runTransaction(db,async tx=>{
    const current=await tx.get(ref);let currentRevision=0;if(current.exists())currentRevision=decodeDocument(current.data()).revision;
    if(currentRevision!==expected){const e=Error('Catalogue changed since your draft was loaded.');e.code='catalogue-conflict';throw e}
    const nextRevision=currentRevision+1;tx.set(ref,{schema:1,revision:nextRevision,payload,updatedAt:serverTimestamp()});return nextRevision
   });
   s.base=normalizeCatalog(JSON.parse(payload));s.draft=clone(s.base);s.revision=revision;s.dirty=false;s.connection='ready';s.message='Published successfully · version '+revision+'. Open or refresh the public music page to see the changes.';window.SOH_CATALOG=clone(s.base);writeCache(payload,revision);render()
  }catch(e){
   s.connection=e?.code==='catalogue-conflict'?'conflict':e?.code==='permission-denied'?'blocked':'error';
   s.message=e?.code==='catalogue-conflict'?'The live catalogue changed in another session. Discard the draft to reload, then make your edits again.':e?.code==='permission-denied'?'The database denied the publication. The draft was retained; enable the administrator write rule and retry.':'Publication failed. Your draft was retained. Retry the connection before publishing again.';render()
  }
 }
 render();if(s.connection==='checking'||s.connection==='error'||s.connection==='blocked')load();
}
