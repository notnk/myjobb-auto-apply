const fs=require('node:fs'), path=require('node:path'),crypto=require('node:crypto')
const hash=b=>crypto.createHash('sha256').update(b).digest('hex')
function reserve(folder,limit){
 if(!Number.isSafeInteger(limit)||limit<1)throw Error('Missing daily limit')
 const read=f=>fs.readFileSync(path.join(folder,f))
 const j=JSON.parse(read('job.json')),r=JSON.parse(read('review.json')),a=JSON.parse(read('answers.json'))
 if(j.mode!=='live')throw Error('Submission disabled for test or unspecified mode')
 if('requiredJavaYears' in j && (!Number.isFinite(j.requiredJavaYears)||!Number.isFinite(j.confirmedJavaYears)||j.confirmedJavaYears<j.requiredJavaYears))throw Error('Java experience minimum not verified')
 if(!j.employer?.trim()||!j.id?.trim()||new URL(j.destination).protocol!=='https:'||r.verdict!=='PASS'||r.id!==j.id||r.destination!==j.destination)throw Error('Review mismatch')
 if(!Array.isArray(a)||!a.length||a.some(x=>!x.field||x.unresolved!==false||!x.source||x.value==null||!String(x.value).trim()))throw Error('Incomplete answers')
 if(!read('resume.pdf').subarray(0,5).equals(Buffer.from('%PDF-')))throw Error('Invalid attachment')
 for(const f of ['job.json','answers.json','resume.pdf'])if(r.hashes?.[f]!==hash(read(f)))throw Error('Changed file '+f)
 const root=path.join(path.dirname(folder),'attempts')
 fs.mkdirSync(root,{recursive:true})
 const lock=path.join(root,'lock')
 fs.mkdirSync(lock)
 try{
 const now=new Date(),day=now.toDateString()
 const key=hash(JSON.stringify([j.employer,j.id].map(s=>s.trim().toLowerCase())))
 const dest=path.join(root,key+'.json')
 if(fs.existsSync(dest)||fs.existsSync(path.join(folder,'receipt.txt')))throw Error('Duplicate attempt')
 if(fs.readdirSync(root).filter(f=>f.endsWith('.json')&&JSON.parse(fs.readFileSync(path.join(root,f))).day===day).length>=limit)throw Error('Daily limit')
 const pending={day,time:now.toISOString(),status:'PENDING',destination:j.destination}
 fs.writeFileSync(dest,JSON.stringify(pending),{flag:'wx'})
 fs.writeFileSync(path.join(folder,'receipt.txt'),JSON.stringify(pending)+'\n',{flag:'wx'})
 }finally{fs.rmdirSync(lock)}
}
module.exports={reserve,hash}
if(require.main===module){reserve(path.resolve(process.argv[2]),Number(process.argv[3]));console.log('Reserved once. No application sent.')}
