import {neon} from '@neondatabase/serverless';
export default async function handler(req,res){
  const url=process.env.DATABASE_URL, id=String(req.query.id||'');
  if(!url)return res.status(503).json({error:'Database not connected'});
  if(!/^[0-9a-f-]{36}$/.test(id))return res.status(400).json({error:'Bad pilot ID'});
  try{
    const sql=neon(url);
    await sql`create table if not exists saves(id text primary key,data jsonb not null,updated timestamptz default now())`;
    if(req.method==='POST'){const body=JSON.stringify(req.body);
      if(body.length>8000)return res.status(413).end();
      await sql`insert into saves(id,data) values(${id},${body}) on conflict(id) do update set data=excluded.data,updated=now()`;
      return res.json({ok:true})}
    const rows=await sql`select data from saves where id=${id}`;res.json(rows[0]?.data??null);
  }catch{res.status(500).json({error:'Database error'})}
}
