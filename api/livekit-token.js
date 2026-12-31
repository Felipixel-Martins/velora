const crypto = require('crypto');
function b64url(o){return Buffer.from(JSON.stringify(o)).toString('base64url')}
module.exports = (req,res)=>{
  const room=(req.query.room||'velora-live').toString().slice(0,80);
  const identity=(req.query.identity||'visitante').toString().slice(0,80);
  const now=Math.floor(Date.now()/1000);
  const header={alg:'HS256',typ:'JWT'};
  const payload={iss:process.env.LIVEKIT_API_KEY,sub:identity,nbf:now,exp:now+3600,
    video:{room,roomJoin:true,canPublish:true,canSubscribe:true,canPublishData:true}};
  const data=b64url(header)+'.'+b64url(payload);
  const sig=crypto.createHmac('sha256',process.env.LIVEKIT_API_SECRET).update(data).digest('base64url');
  res.status(200).json({token:data+'.'+sig,url:process.env.LIVEKIT_URL});
};
