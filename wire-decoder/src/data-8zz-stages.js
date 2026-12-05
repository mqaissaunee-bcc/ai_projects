// ---------- stages: every lesson's packets grouped into named steps for the sidebar ----------
var PH={
 journey:[['DNS resolution','Finds the server’s address',2],['TCP connection','Opens a reliable link',3],['HTTP exchange','Request and response',2]],
 https:[['DNS lookup','Same as HTTP, not encrypted',2],['TCP handshake','Opens a connection to port 443',3],['TLS handshake','Agrees keys, checks the certificate',3],['Encrypted exchange','HTTP inside TLS records',3]],
 tcp:[['Three-way handshake','SYN, SYN-ACK, ACK',3],['Data transfer','Bytes numbered and acknowledged',2],['Teardown','Each side closes its direction',3]],
 ssh:[['Say hello','Version strings, in plain text',2],['Agree on algorithms','KEXINIT lists, first match wins',1],['Key exchange','Shared keys and a host key check',3],['Log in','User authentication, encrypted',1],['Use the session','A channel, then a keystroke',2]],
 wpa3:[['Discover','The beacon asks for SAE',1],['SAE commit','Each side commits to the password',2],['SAE confirm','Proof, without the password',2],['Associate','Join the network',2],['4-way handshake','Per-session keys',4],['Protected frames','Forged disconnects stop working',1]],
 dot1x:[['Who are you?','The switch asks for an identity',3],['Ask RADIUS','The login is relayed to the server',2],['TLS inside EAP','The server proves itself, then the login',3],['Access granted','VLAN and keys; the port opens',2]],
 dnssec:[['Signed answer','An RRSIG comes with the A record',2],['The zone’s keys','DNSKEY records, signed too',2],['Vouched by .com','The parent’s DS record',2],['Up to the root','Where the chain ends',2],['A checked answer','With the AD flag',1]],
 tls:[['Hello','Offers, choices and key shares',2],['Server proves itself','Certificate and Finished, encrypted',1],['Client finishes','One round trip, then data',1],['Encrypted data','Request, ticket and response',3],['Closing','An authenticated goodbye',1]],
 sip:[['Invite','The call request and its route',2],['Ringing and answer','180 Ringing, then 200 OK',2],['Confirm','The ACK goes direct',1],['Talk','RTP audio between the phones',1],['Hang up','BYE ends the call',1]],
 ftp:[['Log in','USER and PASS, in the clear',5],['Passive mode','The server opens a data port',2],['Transfer','Command, data connection, completion',3]],
 pop3:[['Log in','USER and PASS',5],['Fetch','RETR returns the message',2],['Delete and quit','DELE, then QUIT',2]],
 imap:[['Log in','A tagged LOGIN',3],['Select','Open the mailbox',2],['Fetch','Only the part asked for',2],['Log out','Mail stays on the server',1]],
 smb:[['Negotiate','Agree a dialect',2],['Log on','Session setup',2],['Connect and open','The share, then the file',2],['Read','File contents',2]],
 wifi:[['Discover','Beacon and probe',3],['Authenticate','A formality',2],['Associate','Join the network',2]],
 ws:[['Upgrade','HTTP switches protocols',2],['Messages','Frames in both directions',2],['Keepalive','Ping and pong',2],['Close','A status code, then TCP ends',1]],
 captive:[['Detect','The check gets a redirect',2],['Sign in','The portal page',3],['Online','The check succeeds',2]],
 proxy:[['Plain HTTP','The proxy reads and forwards',4],['HTTPS','CONNECT opens a tunnel',3]],
 wg:[['Handshake','Two messages, one round trip',2],['Into the tunnel','A packet inside a packet',1],['Out and back','Decrypted, forwarded, returned',3],['Keeping it open','A keepalive, and new keys',1]],
 rtsp:[['Describe','What the camera offers',2],['Set up','Transport and session',2],['Play','RTP video flows',2],['Tear down','Release the session',1]]
};
for(var _k in PH_EXTRA)PH[_k]=PH_EXTRA[_k];
P.forEach(function(p){
  var d=PH[p.id], k=0; p.stages=[];
  if(d){d.forEach(function(x,i){p.stages.push({t:x[0],sub:x[1],first:k});for(var j=0;j<x[2];j++){if(p.steps[k])p.steps[k].sg=i;k++;}});p.stagesOK=(k===p.steps.length);}
  else{p.steps.forEach(function(s,i){p.stages.push({t:s.title,sub:p.nodes[s.from]+' → '+p.nodes[s.to]+(s.bad?' · forged':''),first:i,bad:s.bad});s.sg=i;});p.stagesOK=true;}
});
BY0('nat').noCloud=true; BY0('downgrade').noCloud=true;
