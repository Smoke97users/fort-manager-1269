// Legacy map import disabled. Current map is maintained manually inside Alliance Hub.
Deno.serve(()=>new Response(JSON.stringify({error:"Legacy map import retired"}),{status:410,headers:{"Content-Type":"application/json"}}));
