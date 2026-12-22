import {Parser} from 'htmlparser2'

const url='https://sachet.ndma.gov.in/cap_public_website/rss/rss_india.xml'
type Notice={title:string; issued:string; link:string}
export function parseBulletins(text:string){
  let field='',value='',link='',title='',issued='',recognized=false
  const items:Notice[]=[]
  const collect=()=>{
    if(title && link && Number.isFinite(Date.parse(issued)) &&
       /^(https:\/\/sachet\.ndma\.gov\.in\/cap_public_website\/FetchXMLFile\?identifier=\d+)$/.test(link))
      items.push({title:title.slice(0,1600),issued:new Date(issued).toISOString(),link})
    link=title=issued=''
  }
  const parser=new Parser({
    onopentag(name,attrs){
      if(name==='channel'||attrs.class==='Snippet')recognized=true
      if(name==='a' && attrs.href?.includes('FetchXMLFile'))link=attrs.href
      if(['title','a','link','pubdate'].includes(name)||attrs.class==='comments'){
        field=name;value=''
      }
    },
    ontext(t){if(field)value+=t},
    onclosetag(name){
      if(name===field){
        if(name==='title'||name==='a')title=value.trim()
        if(name==='link')link=value.trim()
        if(name==='pubdate'||name==='span')issued=value.trim()
        field=''
      }
      if(name==='dt'||name==='item')collect()
    }
  },{xmlMode:/<rss\b/i.test(text),lowerCaseTags:true})
  parser.end(text)
  if(!recognized || (!items.length && /FetchXMLFile|<item\b/i.test(text)))throw Error('Unrecognized feed')
  const notices=items.filter(i=>/\bChennai\b|சென்னை/i.test(i.title))
  return {notices,latest:items.map(i=>i.issued).sort().at(-1)??null}
}
let cache:{checked:number;notices:Notice[];latest:string|null}|undefined
let pending:Promise<void>|undefined
export async function bulletins(){
  if(!cache || Date.now()-cache.checked>60000){
    pending??=(async()=>{
      const controller=new AbortController()
      const timer=setTimeout(()=>controller.abort(),10000)
      const result=await fetch(url,{redirect:'manual',signal:controller.signal,headers:{Accept:'application/rss+xml,text/html'}}).finally(()=>clearTimeout(timer))
      if(!result.ok)throw Error('HTTP '+result.status)
      const data=await result.text()
      if(data.length>2000000)throw Error('Oversized feed')
      cache={...parseBulletins(data),checked:Date.now()}
    })().finally(()=>{pending=undefined})
    try{await pending}catch(error){const reason=error instanceof Error && /^(HTTP [0-9]+|Unrecognized feed|Oversized feed)$/.test(error.message)?error.message:'Connection failed';return {...cache,reason,unavailable:true,notices:cache?.notices??[]}}
  }
  return {...cache,unavailable:false}
}
