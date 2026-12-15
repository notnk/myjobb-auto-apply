const {reserve,hash}=require('./reserve.cjs'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),p=require('node:path')
const root=fs.mkdtempSync(p.join(os.tmpdir(),'job-test-'))
function packet(name,id,verdict='PASS',mode='live'){
 const d=p.join(root,name);fs.mkdirSync(d)
 const job={employer:'Example',id,destination:'https://example.org/jobs/'+id,mode}
 const files={'job.json':JSON.stringify(job),'answers.json':JSON.stringify([{field:'test',source:'fixture',value:'example',unresolved:false}]),'resume.pdf':'%PDF-test'}
 const hashes={}
 for(const [f,v] of Object.entries(files)){fs.writeFileSync(p.join(d,f),v);hashes[f]=hash(v)}
 fs.writeFileSync(p.join(d,'review.json'),JSON.stringify({...job,verdict,hashes}))
 return d
}
try{
 const a=packet('a','1')
 assert.throws(()=>reserve(a,0),/limit/)
 assert.throws(()=>reserve(packet('b','2','HOLD'),1),/mismatch/)
 const c=packet('c','3');fs.appendFileSync(p.join(c,'resume.pdf'),'edit')
 assert.throws(()=>reserve(c,1),/Changed/)
 reserve(a,1)
 assert.throws(()=>reserve(packet('d','1'),2),/Duplicate/)
 assert.throws(()=>reserve(packet('e','5'),1),/Daily/)
 assert.throws(()=>reserve(packet('dry','6','PASS','dry-run'),2),/disabled/)
 assert.throws(()=>reserve(packet('missing','7','PASS',null),2),/disabled/)
 const short=packet('short','8')
 const jf=p.join(short,'job.json')
 fs.writeFileSync(jf,JSON.stringify({...JSON.parse(fs.readFileSync(jf)),requiredJavaYears:4,confirmedJavaYears:3}))
 assert.throws(()=>reserve(short,2),/Java experience/)
 console.log('9 checks passed')
}finally{fs.rmSync(root,{recursive:true})}
