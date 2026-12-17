import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const cors = {"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS"};
const json = (data: unknown, status=200) => new Response(JSON.stringify(data), {status, headers:{...cors,"Content-Type":"application/json"}});

Deno.serve(async (req: Request) => {
  if (req.method==="OPTIONS") return new Response("ok",{headers:cors});
  if (req.method!=="POST") return json({error:"Método não permitido."},405);
  try {
    const token=(req.headers.get("Authorization")||"").replace(/^Bearer\s+/i,"");
    const url=Deno.env.get("SUPABASE_URL")!;
    const publishable=JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS")||"{}").default||Deno.env.get("SUPABASE_ANON_KEY")||"";
    const serviceKey=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")||"{}").default||"";
    const pagbankToken=Deno.env.get("PAGBANK_ACCESS_TOKEN");
    if(!token||!publishable||!serviceKey) return json({error:"Sessão ou configuração indisponível."},401);
    if(!pagbankToken) return json({error:"Pagamento ainda não configurado. Tente novamente mais tarde."},503);
    const userRes=await fetch(url+"/auth/v1/user",{headers:{apikey:publishable,Authorization:"Bearer "+token}});
    if(!userRes.ok) return json({error:"Entre novamente na sua conta."},401);
    const user=await userRes.json();
    if(!user?.id||!user?.email) return json({error:"Conta sem e-mail válido."},400);
    const admin:Record<string,string>={apikey:serviceKey,"Content-Type":"application/json"};
    if(!serviceKey.startsWith("sb_secret_")) admin.Authorization="Bearer "+serviceKey;
    const id=crypto.randomUUID(), expires=new Date(Date.now()+30*60*1000).toISOString();
    const insert=await fetch(url+"/rest/v1/rnl_pix_payments",{method:"POST",headers:{...admin,Prefer:"return=representation"},body:JSON.stringify({id,user_id:user.id,amount_minor:1490,currency:"BRL",status:"pending"})});
    if(!insert.ok) throw new Error("Não foi possível registrar a cobrança.");
    const orderRes=await fetch("https://sandbox.api.pagseguro.com/orders",{method:"POST",headers:{Authorization:"Bearer "+pagbankToken,Accept:"application/json","Content-Type":"application/json"},body:JSON.stringify({reference_id:id,customer:{email:user.email},items:[{name:"Roda no Lucro Motoboy Premium",quantity:1,unit_amount:1490}],charges:[{reference_id:id,description:"Roda no Lucro Motoboy Premium",amount:{value:1490,currency:"BRL"},payment_method:{type:"PIX",pix:{expiration_date:expires}}}],notification_urls:[url+"/functions/v1/rnl-pagbank-webhook"]})});
    const order=await orderRes.json().catch(()=>({}));
    if(!orderRes.ok||!order.id){await fetch(url+"/rest/v1/rnl_pix_payments?id=eq."+id,{method:"PATCH",headers:admin,body:JSON.stringify({status:"failed"})});return json({error:"O PagBank não conseguiu gerar o Pix. Tente novamente."},502);}
    const charge=order.charges?.[0]||{}, qr=charge.qr_code?.text||null, link=(charge.links||[]).find((x:any)=>x.rel==="QRCODE.PNG");
    const update=await fetch(url+"/rest/v1/rnl_pix_payments?id=eq."+id,{method:"PATCH",headers:admin,body:JSON.stringify({provider_order_id:order.id,pix_copy_paste:qr,qr_code_url:link?.href||null})});
    if(!update.ok||!qr) throw new Error("Pedido criado, mas não foi possível salvar os dados do Pix.");
    return json({payment_id:id,status:"pending",amount:14.90,pix_copy_paste:qr,qr_code_url:link?.href||null,expires_at:expires});
  } catch(error) { console.error("rnl-create-pix",error); return json({error:"Não foi possível iniciar o pagamento."},500); }
});