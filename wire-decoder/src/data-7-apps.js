// ---------- applications, files, control, real-time ----------
function line(name,text,say,why,from,to,extra){var s={from:from,to:to,title:text.length>38?text.slice(0,36)+'…':text,stack:['TCP','Text line'],say:say,f:[S(name,text,why)]};if(extra)for(var k in extra)s[k]=extra[k];return s;}
function smb(cmd,ctxt,resp,mid,tree,sess,body,why){
  var blenTotal=0; body.forEach(function(f){blenTotal+=blen(f[1]);});
  return [['NetBIOS session length','00 '+hx(64+blenTotal,3),(64+blenTotal)+' bytes','SMB over TCP 445 prefixes each message with its length.'],
   ['Protocol ID','fe 53 4d 42','0xFE “SMB”','SMB2 and SMB3. The obsolete SMB1 starts with 0xFF and should be disabled: it is what WannaCry exploited.'],
   ['Header size, credit charge','40 00 01 00','64 bytes',''],
   ['Status','00 00 00 00',resp?'STATUS_SUCCESS':'0 in a request',''],
   ['Command',cmd,ctxt,why||''],
   ['Credits','01 00','1','Flow control: how many more requests the client may send.'],
   ['Flags',resp?'01 00 00 00':'00 00 00 00',resp?'response':'request',''],
   ['Next command','00 00 00 00','none chained',''],
   ['Message ID',hx(mid,1)+' 00 00 00 00 00 00 00',String(mid),'Matches responses to requests.'],
   ['Process ID','ff fe 00 00','default',''],
   ['Tree ID',tree,tree==='00 00 00 00'?'none yet':'share handle 1','Identifies the connected share.'],
   ['Session ID',sess,sess.slice(0,2)==='00'?'none yet':'assigned at session setup',''],
   ['Signature',sess.slice(0,2)==='00'?'00 00 00 00 +12':'7a 3c 91 e5 +12',sess.slice(0,2)==='00'?'zero: unsigned':'message signature','Once a session exists, signing stops an on-path attacker altering or relaying messages. SMB 3 can also encrypt.']].concat(body);}
var SMB_SESS='41 00 00 a8 03 00 00 00';
function mbap(tid,len,pdu){return [
  ['Transaction ID',tid,String(num(tid)),'Echoed by the device so replies can be matched.'],
  ['Protocol ID','00 00','0 = Modbus',''],
  ['Length',len,num(len)+' bytes follow',''],
  ['Unit ID','01','device 1','Addresses a serial device behind a gateway.']].concat(pdu);}
function stun(type,ttxt,len,attrs){return [
  ['Message type',type,ttxt,''],['Message length',len,num(len)+' bytes of attributes',''],
  ['Magic cookie','21 12 a4 42','fixed value','Distinguishes STUN from other protocols on the same port.'],
  ['Transaction ID','b7 e7 a7 01 bc 34 d6 86 fa 87 df ae','96 random bits','']].concat(attrs||[]);}
function sipMsg(first,firstWhy,hdrs,sdp){
  var body=sdp?sdp.join('\r\n')+'\r\n':'', f=[S('Start line',first,firstWhy)];
  hdrs.forEach(function(h){f.push(S(h[0],h[1],h[2]||''));});
  if(first.indexOf('SIP/2.0')!==0)f.push(S('Max-Forwards','Max-Forwards: '+(first.indexOf('INVITE sip:bob@198')===0?69:70),'A hop limit, like the IP TTL. Each proxy subtracts one, so a looping request eventually dies. Every SIP request must carry it.'));
  if(sdp)f.push(S('Content-Type','Content-Type: application/sdp',''));
  f.push(S('Content-Length','Content-Length: '+body.length,''));
  f.push(['End of headers','0d 0a','blank line','']);
  if(sdp)sdp.forEach(function(l,i){f.push(S('SDP line '+(i+1),l,SDP_WHY[l.charAt(0)]||''));});
  return f;}
var SDP_WHY={v:'Protocol version.',o:'Session originator and ID.',s:'Session name.',c:'Where to send media. Private addresses here are why SIP struggles with NAT.',t:'Timing: 0 0 means unbounded.',m:'Media line: type, port, transport and codec list.',a:'Attribute.'};
var VIA='Via: SIP/2.0/UDP 192.168.1.50:5060;branch=z9hG4bK776asdhds', FROM='From: <sip:alice@example.org>;tag=1928301774', TO='To: <sip:bob@example.net>', CID='Call-ID: a84b4c76e66710@192.168.1.50';
function rtp(pt,ptTxt,seq,enc){return [
  ['Version, flags','80','version 2, no padding or extension',''],
  ['Payload type',pt,ptTxt,''],
  ['Sequence number',seq,String(num(seq)),'Lets the receiver detect loss and reordering.'],
  ['Timestamp','00 02 8f 00','sampling instant','Drives smooth playout.'],
  ['SSRC','3e 91 c7 02','stream identifier',''],
  enc?['Media payload','9a 04 +158','encrypted audio','SRTP leaves the header readable and encrypts only the payload.','e']:['Media payload','d5 d5 d4 d6 +156','160 bytes of audio, unencrypted','Plain RTP. Anyone on the path can record and play back the call.']
 ].concat(enc?[['Authentication tag','7c 0e 51 a9 d3 28 44 f1 0b 6e','10 bytes','']]:[]);}
function rtmpChunk(csid,len,type,ttxt,sid,body){return [
  ['Chunk basic header',csid,'format 0, chunk stream '+num(csid),''],
  ['Timestamp','00 00 00','0',''],['Message length',len,num(len)+' bytes',''],
  ['Message type',type,ttxt,''],['Message stream ID',sid,'little-endian '+parseInt(sid.slice(0,2),16),'']].concat(body);}

P.push(
{id:'captive',name:'Captive portal',proto:'HTTP',nodes:['Phone','Hotspot gateway','Internet'],icons:['phone','router','cloud'],
 goals:['Explain how a device detects that it is behind a captive portal.','Describe how the gateway intercepts the first web request.','Say why HTTPS sites show certificate errors instead of the portal.'],
 intro:'A <strong>captive portal</strong> holds a new Wi-Fi client’s traffic until someone accepts terms or signs in. It works by answering the client’s first plain-HTTP request with a redirect.',
 steps:[
 {from:0,to:1,title:'Connectivity check',stack:['TCP 80','HTTP'],w:{l4:'tcp',port:80,ipto:2},
  say:'Right after joining, the phone asks a well-known server for a page that should return “204 No Content”. The gateway intercepts it.',
  f:[S('Request line','GET /generate_204 HTTP/1.1',''),S('Host','Host: connectivitycheck.example.com','Each operating system has its own check address.'),['End of headers','0d 0a','blank line','']]},
 {from:1,to:0,title:'302 redirect to the portal',stack:['TCP 80','HTTP'],w:{l4:'tcp',port:80,ipfrom:2},
  say:'The gateway replies as if it were that server. Look at the source IP: it is forged. Getting anything other than 204 tells the phone it is captive, and it opens the sign-in sheet.',
  f:[S('Status line','HTTP/1.1 302 Found',''),S('Location','Location: http://192.168.1.1/portal','Where the sign-in page lives.'),S('Content-Length','Content-Length: 0',''),['End of headers','0d 0a','blank line','This trick only works on plain HTTP. For an HTTPS request the gateway cannot present a valid certificate, so the user sees a certificate warning instead. Newer networks advertise the portal address by DHCP (option 114) to avoid interception altogether.']]},
 {from:0,to:1,title:'Load the portal',stack:['TCP 80','HTTP'],
  say:'The phone fetches the sign-in page from the gateway itself.',
  f:[S('Request line','GET /portal HTTP/1.1',''),S('Host','Host: 192.168.1.1',''),['End of headers','0d 0a','blank line','']]},
 {from:1,to:0,title:'Portal page',stack:['TCP 80','HTTP'],
  say:'The page asks the user to accept terms.',
  f:[S('Status line','HTTP/1.1 200 OK',''),S('Content-Type','Content-Type: text/html',''),['End of headers','0d 0a','blank line',''],['Body','s:<form method="post"> <button name="accept">Connect</button> </form>','a form with a Connect button','A real portal is indistinguishable from a fake one at this point. See the Evil twin lesson.']]},
 {from:0,to:1,title:'Accept',stack:['TCP 80','HTTP'],
  say:'The user taps Connect. The gateway records the phone’s MAC address as allowed.',
  f:[S('Request line','POST /portal HTTP/1.1',''),S('Host','Host: 192.168.1.1',''),S('Content-Length','Content-Length: 8',''),['End of headers','0d 0a','blank line',''],['Body','s:accept=1','accept=1','Access is tied to the MAC address, so someone who copies an authorized MAC inherits the access.']]},
 {from:0,to:2,title:'Check again',stack:['TCP 80','HTTP'],
  say:'The phone repeats its check. This time the gateway lets it through.',
  f:[S('Request line','GET /generate_204 HTTP/1.1',''),S('Host','Host: connectivitycheck.example.com',''),['End of headers','0d 0a','blank line','']]},
 {from:2,to:0,title:'204 No Content',stack:['TCP 80','HTTP'],
  say:'The expected answer arrives from the real server. The phone marks the network as online.',
  f:[S('Status line','HTTP/1.1 204 No Content',''),['End of headers','0d 0a','blank line','']]}],
 quiz:[
 {q:'How does a phone know it is behind a captive portal?',a:['Its connectivity check gets a redirect instead of the expected reply','The access point sends a special beacon','DNS fails','The DHCP lease is short'],why:'An unexpected response to a known URL is the signal.'},
 {q:'Why can a captive portal not cleanly redirect an HTTPS request?',a:['It cannot present a valid certificate for the requested site','HTTPS uses UDP','Port 443 is always blocked','The browser has no cookies yet'],why:'TLS authentication is doing its job: the gateway is an on-path interceptor.'}]},

{id:'pop3',name:'POP3',proto:'POP3',nodes:['Mail client','Mail server'],icons:['pc','server'],
 goals:['Follow a POP3 session from greeting to quit.','Point to where the password appears on the wire.','Contrast POP3’s download-and-delete model with IMAP.'],
 intro:'<strong>POP3</strong> downloads mail from a server to one device. It is a plain text conversation, and without TLS the password is the fourth line anyone listening will see.',
 steps:[
 line('Greeting','+OK POP3 server ready','The server speaks first.','Every reply starts with +OK or -ERR.',1,0),
 line('Command','USER alice','The client names the mailbox.','',0,1),
 line('Reply','+OK','Accepted so far.','',1,0),
 line('Command','PASS hunter2','The password, as typed.','Cleartext. POP3 should only be used over TLS: port 995, or STLS on port 110.',0,1),
 line('Reply','+OK 2 messages (320 octets)','Logged in. The mailbox is locked for this session.','',1,0),
 line('Command','RETR 1','Fetch the first message.','',0,1),
 {from:1,to:0,title:'+OK message follows',stack:['TCP','Text lines'],say:'The whole message comes back, ending with a line containing only a dot.',
  f:[S('Reply','+OK 120 octets',''),S('Header','From: bob@example.net',''),S('Header','Subject: Lunch?',''),['Blank line','0d 0a','end of headers',''],S('Body','Noon at the usual place?',''),S('Terminator','.','A lone dot marks the end.')]},
 line('Command','DELE 1','Mark it for deletion. POP3 clients traditionally remove mail from the server once downloaded.','Why mail read over POP3 on one device is missing on another.',0,1),
 line('Command','QUIT','Deletions happen now, and the session ends.','',0,1)],
 quiz:[
 {q:'What is the main difference between POP3 and IMAP?',a:['POP3 downloads and usually deletes; IMAP keeps mail on the server','POP3 is encrypted; IMAP is not','POP3 sends mail; IMAP receives it','POP3 uses UDP'],why:'IMAP was designed for several devices sharing one mailbox.'},
 {q:'Which port carries POP3 inside TLS from the first byte?',a:['995','110','143','25'],why:'110 is cleartext POP3, optionally upgraded with STLS.'}]},

{id:'imap',name:'IMAP',proto:'IMAP',nodes:['Mail client','Mail server'],icons:['pc','server'],
 goals:['Read IMAP’s tagged commands and untagged responses.','Follow login, mailbox selection and a partial fetch.','Explain why IMAP suits several devices.'],
 intro:'<strong>IMAP</strong> leaves mail on the server and lets clients search, flag and fetch parts of messages. Every command carries a tag so that replies can be matched even when they overlap.',
 steps:[
 line('Greeting','* OK IMAP4rev1 service ready','The server greets. An asterisk marks an untagged line.','',1,0),
 line('Command','a1 LOGIN alice hunter2','Tag “a1”, then the command.','Cleartext credentials. Use port 993 or STARTTLS, and prefer OAuth or app passwords over the account password.',0,1),
 line('Reply','a1 OK LOGIN completed','The tag ties this reply to the command.','',1,0),
 line('Command','a2 SELECT INBOX','Open a mailbox.','',0,1),
 {from:1,to:0,title:'* 2 EXISTS … a2 OK',stack:['TCP','Text lines'],say:'Several untagged lines describe the mailbox, then the tagged completion.',
  f:[S('Untagged','* 2 EXISTS','Two messages.'),S('Untagged','* FLAGS (\\Seen \\Answered \\Flagged \\Deleted)','Flags live on the server, so every device sees the same read and unread state.'),S('Completion','a2 OK [READ-WRITE] SELECT completed','')]},
 line('Command','a3 FETCH 1 (FLAGS BODY[HEADER.FIELDS (SUBJECT)])','Ask for just the subject of message 1, not the whole message.','Partial fetch is why IMAP is fast on slow links.',0,1),
 {from:1,to:0,title:'* 1 FETCH …',stack:['TCP','Text lines'],say:'The server returns only what was asked for.',
  f:[S('Untagged','* 1 FETCH (FLAGS (\\Seen) BODY[HEADER.FIELDS (SUBJECT)] {19}','{19} announces 19 bytes of literal data.'),S('Literal','Subject: Lunch?',''),['Blank line','0d 0a','last two bytes of the literal',''],S('Close',')',''),S('Completion','a3 OK FETCH completed','')]},
 line('Command','a4 LOGOUT','Done. The mail stays on the server.','',0,1)],
 quiz:[
 {q:'What is the purpose of the tag at the start of each IMAP command?',a:['To match each completion reply to its command','To encrypt the command','To number the messages','To select the mailbox'],why:'A client can send several commands without waiting; tags sort out the answers.'},
 {q:'Where are “read” and “flagged” states stored in IMAP?',a:['On the server','On each device separately','In the message headers','In DNS'],why:'That is what keeps several devices in agreement.'}]},

{id:'ftp',name:'FTP',proto:'FTP',nodes:['FTP client','FTP server'],icons:['pc','server'],
 goals:['Separate FTP’s control connection from its data connection.','Decode a passive-mode reply into an IP address and port.','List the security problems of plain FTP.'],
 intro:'<strong>FTP</strong> uses two connections: one for commands, and a second, opened on demand, for each file or listing. Everything, including the password, is cleartext.',
 steps:[
 line('Greeting','220 FTP server ready','The control connection, port 21.','',1,0),
 line('Command','USER alice','','',0,1),
 line('Reply','331 Password required','','',1,0),
 line('Command','PASS hunter2','The password in the clear.','Use SFTP (over SSH) or FTPS instead.',0,1),
 line('Reply','230 Login successful','','',1,0),
 line('Command','PASV','The client asks the server to open a port for data. Passive mode exists because firewalls and NAT block the server from connecting back to the client.','',0,1),
 line('Reply','227 Entering Passive Mode (192,0,2,21,195,80)','Four numbers of IP address, then the port as two bytes: 195 × 256 + 80 = 50000.','Firewalls have to read this line to know which port to allow, which they cannot do if the control channel is encrypted.',1,0),
 line('Command','RETR report.txt','Ask for a file, still on the control connection.','',0,1),
 {from:1,to:0,title:'File contents (data connection)',proto:'FTP-DATA',stack:['TCP 50000','File data'],w:{l4:'tcp',port:50000},
  say:'The file travels on the second connection, to port 50000. Closing that connection marks the end of the file.',
  f:[['File data','s:Quarterly numbers attached.\n','Quarterly numbers attached.','Raw bytes, no framing. Unencrypted and unauthenticated.']]},
 line('Reply','226 Transfer complete','Back on the control connection.','',1,0)],
 quiz:[
 {q:'A server replies “227 Entering Passive Mode (10,0,0,5,19,137)”. Which port will the client connect to?',a:['5001','19137','156','137'],why:'19 × 256 + 137 = 5001.'},
 {q:'Why does passive mode exist?',a:['So the client opens both connections, which firewalls and NAT allow','To encrypt the data channel','To compress files','To allow anonymous logins'],why:'In active mode the server connects to the client, which is usually blocked.'}]},

{id:'smb',name:'SMB',proto:'SMB2',nodes:['PC','File server'],icons:['pc','server'],
 goals:['Order the steps of opening a file on a Windows share.','Find the dialect negotiation and explain why SMB1 must be off.','Explain what SMB signing protects against.'],
 intro:'<strong>SMB</strong> is Windows file sharing. Opening a file takes a fixed sequence: agree a dialect, log on, connect to the share, open, read, close.',
 steps:[
 {from:0,to:1,title:'Negotiate request',stack:['TCP 445','SMB2'],say:'The PC lists the dialects it speaks.',
  f:smb('00 00','0 = NEGOTIATE',false,0,'00 00 00 00','00 00 00 00 00 00 00 00',[
   ['Structure size, dialect count','24 00 05 00','five dialects',''],['Security mode','01 00','signing enabled',''],
   ['Capabilities, client GUID, context offset + count','00 00 7f 00 00 00 +24','30 bytes',''],
   ['Dialects','02 02 10 02 00 03 02 03 11 03','2.0.2, 2.1, 3.0, 3.0.2, 3.1.1','SMB 3.1.1 protects this negotiation with a hash, so an attacker cannot quietly strip the newer dialects.'],
   ['Padding + negotiate contexts','00 00 01 00 26 00 +58','2 bytes of padding, then pre-auth integrity and encryption ciphers','Contexts start on an 8-byte boundary, so two zero bytes come first.']])},
 {from:1,to:0,title:'Negotiate response',stack:['TCP 445','SMB2'],say:'The server picks the highest dialect both support.',
  f:smb('00 00','0 = NEGOTIATE',true,0,'00 00 00 00','00 00 00 00 00 00 00 00',[
   ['Structure size, security mode','41 00 03 00','signing enabled and required','When signing is required, relay attacks against this server fail.'],
   ['Dialect','11 03','SMB 3.1.1',''],
   ['Context count, server GUID, capabilities, sizes, times','02 00 5c 3a +54','58 bytes',''],
   ['Security blob','60 28 06 06 +38','SPNEGO: Kerberos or NTLM offered',''],
   ['Padding + negotiate contexts','00 00 00 00 00 00 01 00 26 00 +56','6 bytes of padding, then the chosen hash and cipher','SMB 3.1.1 answers with its own contexts: the pre-auth integrity hash and the one encryption cipher it picked.']])},
 {from:0,to:1,title:'Session setup',stack:['TCP 445','SMB2'],say:'The PC logs on by sending a Kerberos ticket. See the Kerberos lesson for where it came from.',
  f:smb('01 00','1 = SESSION_SETUP',false,1,'00 00 00 00','00 00 00 00 00 00 00 00',[
   ['Session setup fields','19 00 00 01 +20','24 bytes',''],
   ['Security blob','60 82 01 83 +387','SPNEGO wrapping a Kerberos AP-REQ','If the client falls back to NTLM here, the exchange can be captured and relayed or cracked. Disabling NTLM where possible removes that route.']])},
 {from:1,to:0,title:'Session setup response',stack:['TCP 445','SMB2'],say:'Logon succeeds and the server issues a session ID. Messages are signed from here on.',
  f:smb('01 00','1 = SESSION_SETUP',true,1,'00 00 00 00',SMB_SESS,[['Session flags + blob','09 00 00 00 48 00 +100','106 bytes, includes the Kerberos AP-REP','']])},
 {from:0,to:1,title:'Tree connect',stack:['TCP 445','SMB2'],say:'The PC connects to a share by its UNC path.',
  f:smb('03 00','3 = TREE_CONNECT',false,2,'00 00 00 00',SMB_SESS,[
   ['Structure size, flags, path offset + length','09 00 00 00 48 00 20 00','path is 32 bytes',''],
   ['Share path','5c 00 5c 00 66 00 69 00 +24','\\\\files\\projects (UTF-16)','Share permissions are checked here; file permissions are checked at each open.']])},
 {from:0,to:1,title:'Create (open file)',stack:['TCP 445','SMB2'],say:'After the server returns a tree ID, the PC opens a file.',
  f:smb('05 00','5 = CREATE',false,3,'01 00 00 00',SMB_SESS,[
   ['Create fields','39 00 00 00 +52','desired access: read; share mode; disposition: open',''],
   ['File name','72 00 65 00 70 00 6f 00 +12','report.txt (UTF-16)','']])},
 {from:0,to:1,title:'Read',stack:['TCP 445','SMB2'],say:'The server returned a file handle. The PC reads through it.',
  f:smb('08 00','8 = READ',false,4,'01 00 00 00',SMB_SESS,[
   ['Structure size, flags','31 00 00 00','',''],['Length','00 10 00 00','4096 bytes requested',''],['Offset','00 00 00 00 00 00 00 00','from the start',''],
   ['File ID','4d 00 00 00 08 00 00 00 +8','the handle from CREATE',''],['Remaining fields','00 00 00 00 +13','17 bytes','']])},
 {from:1,to:0,title:'Read response',stack:['TCP 445','SMB2'],say:'The file contents. Unless SMB 3 encryption is turned on for the share, the data itself is readable on the wire even though it is signed.',
  f:smb('08 00','8 = READ',true,4,'01 00 00 00',SMB_SESS,[
   ['Structure size, data offset','11 00 50 00','',''],['Data length','1c 00 00 00','28 bytes',''],['Remaining','00 00 00 00 00 00 00 00','',''],
   ['File data','s:Quarterly numbers attached.\n','Quarterly numbers attached.','']])}],
 quiz:[
 {q:'Why should SMB1 be disabled?',a:['It has unfixable weaknesses and was the entry point for WannaCry','It is slower than FTP','It requires IPv6','It cannot share printers'],why:'EternalBlue exploited SMB1. Modern systems negotiate SMB 2 or 3.'},
 {q:'What does required SMB signing defend against?',a:['Tampering and relay by an on-path attacker','Eavesdropping on file contents','Weak passwords','Denial of service'],why:'Signing gives integrity and authenticity. Confidentiality needs SMB 3 encryption.'}]},

{id:'proxy',name:'Proxies',proto:'HTTP',nodes:['Browser','Proxy','Web server'],icons:['pc','server','server'],
 goals:['Tell a proxied HTTP request from a direct one by its request line.','Explain what CONNECT does and what the proxy can still see.','Name headers a proxy adds.'],
 intro:'A forward <strong>proxy</strong> makes web requests on a client’s behalf, for filtering, caching or logging. Plain HTTP it can read and change. HTTPS it can only tunnel, unless the organization installs its own certificate authority to intercept.',
 steps:[
 {from:0,to:1,title:'GET with a full URL',stack:['TCP 3128','HTTP'],w:{l4:'tcp',port:3128},say:'Talking to a proxy, the browser puts the whole URL in the request line.',
  f:[S('Request line','GET http://example.com/ HTTP/1.1','An absolute URL: the sign of a proxied request.'),S('Host','Host: example.com',''),['End of headers','0d 0a','blank line','']]},
 {from:1,to:2,title:'Proxy fetches the page',stack:['TCP 80','HTTP'],w:{l4:'tcp',port:80},say:'The proxy opens its own connection. The server sees the proxy’s address, not the browser’s.',
  f:[S('Request line','GET / HTTP/1.1',''),S('Host','Host: example.com',''),S('Via','Via: 1.1 proxy.corp.example','Announces the proxy.'),S('X-Forwarded-For','X-Forwarded-For: 192.168.1.50','The original client. Servers should only trust this header from proxies they control, since anyone can send it.'),['End of headers','0d 0a','blank line','']]},
 {from:2,to:1,title:'200 OK to the proxy',stack:['TCP 80','HTTP'],w:{l4:'tcp',port:80},say:'The proxy may cache this, scan it, or block it.',
  f:[S('Status line','HTTP/1.1 200 OK',''),S('Content-Length','Content-Length: 15',''),['End of headers','0d 0a','blank line',''],['Body','s:<h1>Hello</h1>\n','<h1>Hello</h1>','']]},
 {from:1,to:0,title:'200 OK to the browser',stack:['TCP 3128','HTTP'],w:{l4:'tcp',port:3128},say:'The response is relayed.',
  f:[S('Status line','HTTP/1.1 200 OK',''),S('Content-Length','Content-Length: 15',''),S('Via','Via: 1.1 proxy.corp.example',''),['End of headers','0d 0a','blank line',''],['Body','s:<h1>Hello</h1>\n','<h1>Hello</h1>','']]},
 {from:0,to:1,title:'CONNECT for HTTPS',stack:['TCP 3128','HTTP'],w:{l4:'tcp',port:3128},say:'For an HTTPS site the browser asks for a raw tunnel instead.',
  f:[S('Request line','CONNECT example.com:443 HTTP/1.1','The proxy learns the host name and port, and nothing else about the request.'),S('Host','Host: example.com:443',''),['End of headers','0d 0a','blank line','']]},
 {from:1,to:0,title:'200 Connection established',stack:['TCP 3128','HTTP'],w:{l4:'tcp',port:3128},say:'The proxy has connected to the server and will now copy bytes in both directions.',
  f:[S('Status line','HTTP/1.1 200 Connection established',''),['End of headers','0d 0a','blank line','']]},
 {from:0,to:1,title:'TLS inside the tunnel',stack:['TCP 3128','TLS record'],w:{l4:'tcp',port:3128},say:'The TLS handshake passes through untouched. The proxy sees sizes and timing only.',
  f:[['Record header','16 03 01 00 ac','Handshake, 172 bytes',''],['ClientHello','01 00 00 a8 03 03 +166','TLS ClientHello for example.com','End-to-end with the web server. A TLS-inspecting proxy would instead answer this itself with a certificate from a corporate CA installed on the device.']]}],
 quiz:[
 {q:'What can a forward proxy see when a browser uses CONNECT to reach an HTTPS site?',a:['The destination host name and port','The full URL','Cookies and passwords','The page content'],why:'Unless it intercepts TLS with its own certificate authority, everything inside the tunnel is opaque.'},
 {q:'Why should a web server be wary of the X-Forwarded-For header?',a:['Any client can set it to anything','It is encrypted','It slows responses','It contains the server’s own address'],why:'Trust it only when it was added by a proxy you operate.'}]},

{id:'socks',name:'SOCKS5',proto:'SOCKS5',nodes:['Client','SOCKS proxy','Web server'],icons:['pc','server','server'],
 goals:['Decode the three SOCKS5 exchanges: methods, request, reply.','Explain why sending a domain name instead of an IP address matters.','State what SOCKS5 does not provide.'],
 intro:'<strong>SOCKS5</strong> is a generic relay: any TCP connection, and UDP too, can be forwarded through it. Tor and SSH’s dynamic port forwarding both expose a SOCKS interface.',
 steps:[
 {from:0,to:1,title:'Method offer',stack:['TCP 1080','SOCKS5'],w:{l4:'tcp',port:1080},say:'The client lists the authentication methods it supports.',
  f:[['Version','05','SOCKS5',''],['Method count','02','2',''],['Methods','00 02','no authentication; username and password','']]},
 {from:1,to:0,title:'Method choice',stack:['TCP 1080','SOCKS5'],w:{l4:'tcp',port:1080},say:'The proxy picks one.',
  f:[['Version','05','SOCKS5',''],['Chosen method','00','no authentication','']]},
 {from:0,to:1,title:'Connect request',stack:['TCP 1080','SOCKS5'],w:{l4:'tcp',port:1080},say:'The client asks the proxy to connect to a destination, here given by name.',
  f:[['Version','05','SOCKS5',''],['Command','01','CONNECT','2 would be BIND, 3 UDP ASSOCIATE.'],['Reserved','00','',''],
   ['Address type','03','domain name','Sending the name means the proxy does the DNS lookup. If the client resolved it first, the lookup would leak outside the proxy.'],
   ['Name length','0b','11',''],['Destination name','s:example.com','example.com',''],['Destination port','01 bb','443','']]},
 {from:1,to:2,title:'Proxy opens the connection',stack:['TCP 443','TLS record'],w:{l4:'tcp',port:443},say:'The proxy connects to the destination. The web server sees the proxy’s address.',
  f:[['Relayed data','16 03 01 00 ac +172','the client’s TLS ClientHello, passed along','SOCKS adds no encryption of its own. Here the payload is protected because it is TLS; plain HTTP through SOCKS would be readable to the proxy.']]},
 {from:1,to:0,title:'Reply',stack:['TCP 1080','SOCKS5'],w:{l4:'tcp',port:1080},say:'Success. From now on the connection is a transparent pipe.',
  f:[['Version','05','SOCKS5',''],['Reply','00','succeeded','Other values report failures such as “host unreachable”.'],['Reserved','00','',''],['Address type','01','IPv4',''],['Bound address','c0 a8 01 50','192.168.1.80',''],['Bound port','c8 a4','51364','']]}],
 quiz:[
 {q:'Why do privacy tools send the destination to a SOCKS5 proxy as a domain name?',a:['So the DNS lookup happens at the proxy instead of leaking locally','Because IP addresses are not supported','To make the request shorter','To enable caching'],why:'A local DNS query would reveal the destination to the local network.'},
 {q:'What does SOCKS5 itself encrypt?',a:['Nothing','The destination address','The whole connection','Only UDP traffic'],why:'It is a relay. Confidentiality depends on what is carried through it.'}]},

{id:'modbus',name:'Modbus',proto:'Modbus/TCP',nodes:['Operator station','PLC'],icons:['pc','plc'],
 goals:['Read a Modbus/TCP request and its response.','Distinguish read functions from write functions.','Explain why Modbus must be isolated from untrusted networks.'],
 intro:'<strong>Modbus</strong> dates from 1979 and still runs factories, pumps and building controls. A client reads and writes numbered registers and coils on a device. There is no login and no encryption.',
 steps:[
 {from:0,to:1,title:'Read holding registers',stack:['TCP 502','Modbus'],say:'The operator station asks for three registers, perhaps a temperature, a pressure and a setpoint.',
  f:mbap('00 01','00 06',[['Function code','03','Read Holding Registers',''],['Starting address','00 6b','register 107',''],['Quantity','00 03','3 registers','']])},
 {from:1,to:0,title:'Register values',stack:['TCP 502','Modbus'],say:'The controller returns the raw values. Their meaning comes from the device’s documentation, not the protocol.',
  f:mbap('00 01','00 09',[['Function code','03','Read Holding Registers',''],['Byte count','06','6 bytes',''],['Register 107','02 2b','555',''],['Register 108','00 00','0',''],['Register 109','00 64','100','']])},
 {from:0,to:1,title:'Write single coil',stack:['TCP 502','Modbus'],say:'A coil is an on/off output: a relay, a valve, a motor starter. This request switches one on.',
  f:mbap('00 02','00 06',[['Function code','05','Write Single Coil','Nothing in this message says who is asking. Any device that can reach port 502 can send it.'],['Coil address','00 ac','coil 172',''],['Value','ff 00','ON','0xFF00 is on, 0x0000 is off.']])},
 {from:1,to:0,title:'Write confirmed',stack:['TCP 502','Modbus'],say:'The controller echoes the request to confirm. The physical output has changed.',
  f:mbap('00 02','00 06',[['Function code','05','Write Single Coil',''],['Coil address','00 ac','coil 172',''],['Value','ff 00','ON','']])},
 {from:0,to:1,title:'Request for a bad address',stack:['TCP 502','Modbus'],say:'Asking for a register that does not exist.',
  f:mbap('00 03','00 06',[['Function code','03','Read Holding Registers',''],['Starting address','27 0f','register 9999',''],['Quantity','00 01','1 register','']])},
 {from:1,to:0,title:'Exception response',stack:['TCP 502','Modbus'],say:'Errors come back with the top bit of the function code set. Because the protocol has no security of its own, defense means network segmentation, firewalls that understand Modbus, and monitoring for unexpected writes.',
  f:mbap('00 03','00 03',[['Function code','83','0x03 + 0x80: exception',''],['Exception code','02','Illegal Data Address','']])}],
 quiz:[
 {q:'What authentication does Modbus/TCP require before a write?',a:['None','A password','A client certificate','A Kerberos ticket'],why:'The protocol predates networked threats. Protection has to come from the network around it.'},
 {q:'How does a Modbus device signal an error?',a:['It sets the high bit of the function code and adds an exception code','It closes the TCP connection','It sends an ICMP message','It returns function code 00'],why:'For example, function 0x03 becomes 0x83.'}]},

{id:'ws',name:'WebSocket',proto:'WebSocket',nodes:['Browser','Web server'],icons:['pc','server'],
 goals:['Follow the HTTP upgrade that starts a WebSocket.','Decode a frame header: FIN, opcode, mask and length.','Explain why client frames are masked.'],
 intro:'<strong>WebSocket</strong> turns an HTTP connection into a two-way message channel, so a server can push data without being asked. Chat, live dashboards and multiplayer games use it.',
 steps:[
 {from:0,to:1,title:'Upgrade request',proto:'HTTP',stack:['TCP 80','HTTP'],say:'It starts as an ordinary HTTP request with special headers.',
  f:[S('Request line','GET /chat HTTP/1.1',''),S('Host','Host: example.com',''),S('Upgrade','Upgrade: websocket',''),S('Connection','Connection: Upgrade',''),
   S('Sec-WebSocket-Key','Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==','A random value. It is not a secret; it only proves the server understands WebSocket.'),
   S('Sec-WebSocket-Version','Sec-WebSocket-Version: 13',''),S('Origin','Origin: http://example.com','Servers must check this. Browsers do not apply the same-origin policy to WebSockets, so a malicious page could otherwise connect using the victim’s cookies.'),['End of headers','0d 0a','blank line','']]},
 {from:1,to:0,title:'101 Switching Protocols',proto:'HTTP',stack:['TCP 80','HTTP'],say:'The server agrees. After this blank line the connection no longer speaks HTTP.',
  f:[S('Status line','HTTP/1.1 101 Switching Protocols',''),S('Upgrade','Upgrade: websocket',''),S('Connection','Connection: Upgrade',''),
   S('Sec-WebSocket-Accept','Sec-WebSocket-Accept: s3pPLMBiTxaQ9kYGzzhZRbK+xOo=','SHA-1 of the key plus a fixed string from the standard, Base64-encoded.'),['End of headers','0d 0a','blank line','']]},
 {from:0,to:1,title:'Text frame from the client',stack:['TCP 80','WebSocket'],say:'The browser sends “Hello”. Client frames are always masked.',
  f:[['FIN + opcode','81','final fragment, opcode 1 (text)',''],['Mask bit + length','85','masked, 5 bytes',''],['Masking key','37 fa 21 3d','random per frame','Each payload byte is XORed with this key. It is not encryption, since the key is right here. It stops a malicious script crafting bytes that a confused proxy might mistake for an HTTP request.'],['Payload','7f 9f 4d 51 58','“Hello” after unmasking','']]},
 {from:1,to:0,title:'Text frame from the server',stack:['TCP 80','WebSocket'],say:'Server frames are not masked, so the text is directly readable.',
  f:[['FIN + opcode','81','final fragment, text',''],['Mask bit + length','05','unmasked, 5 bytes',''],['Payload','s:Hello','Hello','Readable by anyone on the path. Use wss://, which runs the same thing inside TLS.']]},
 {from:1,to:0,title:'Ping',stack:['TCP 80','WebSocket'],say:'Either side can check that the other is still there.',
  f:[['FIN + opcode','89','opcode 9 (ping)',''],['Mask bit + length','00','no payload','']]},
 {from:0,to:1,title:'Pong',stack:['TCP 80','WebSocket'],say:'The reply is automatic.',
  f:[['FIN + opcode','8a','opcode 10 (pong)',''],['Mask bit + length','80','masked, no payload',''],['Masking key','5c 11 9e 02','','']]},
 {from:0,to:1,title:'Close',stack:['TCP 80','WebSocket'],say:'A close frame carries a status code. The other side echoes it and the TCP connection ends.',
  f:[['FIN + opcode','88','opcode 8 (close)',''],['Mask bit + length','82','masked, 2 bytes',''],['Masking key','37 fa 21 3d','',''],['Payload','34 12','status 1000 (normal closure) after unmasking','']]}],
 quiz:[
 {q:'Which HTTP status code completes a WebSocket handshake?',a:['101 Switching Protocols','200 OK','301 Moved Permanently','204 No Content'],why:'After 101 the same TCP connection carries WebSocket frames.'},
 {q:'Why must a WebSocket server check the Origin header?',a:['Browsers will open cross-site WebSockets and send cookies with them','To choose the right language','To set the frame size','Because Origin contains the masking key'],why:'Without the check, another site’s script can hijack a logged-in user’s socket.'}]},

{id:'webrtc',name:'WebRTC',proto:'STUN',nodes:['Laptop A','STUN server','Laptop B'],icons:['laptop','server','laptop'],
 goals:['Explain why two browsers behind NAT need STUN.','Order the stages: discover address, check connectivity, DTLS, media.','Say what SRTP encrypts and what it leaves visible.'],
 intro:'<strong>WebRTC</strong> puts voice, video and data directly between two browsers. The hard part is finding a path through two home routers. The session description itself is exchanged through a website, which is not shown here.',
 steps:[
 {from:0,to:1,title:'STUN binding request',stack:['UDP 3478','STUN'],w:{l4:'udp',sp:'d4 31',dp:'0d 96'},say:'Laptop A is behind a router and only knows its private address. It asks a public server: “what address do you see me coming from?”',
  f:stun('00 01','Binding Request','00 00')},
 {from:1,to:0,title:'STUN binding response',stack:['UDP 3478','STUN'],w:{l4:'udp',sp:'0d 96',dp:'d4 31'},say:'The server reports A’s public address and port. A offers this to B as a candidate.',
  f:stun('01 01','Binding Success Response','00 0c',[['Attribute: XOR-MAPPED-ADDRESS','00 20 00 08 00 01','type 0x0020, 8 bytes, IPv4',''],['Port (XORed)','f5 23','54321','XORed with the magic cookie so that routers which rewrite addresses inside packets leave it alone.'],['Address (XORed)','e7 21 c0 8a','198.51.100.200','A’s address as the internet sees it. WebRTC can therefore reveal a user’s real IP address to a website even behind a VPN, unless the browser restricts candidates.']])},
 {from:0,to:2,title:'ICE connectivity check',stack:['UDP','STUN'],w:{l4:'udp',sp:'d4 31',dp:'ee 48'},say:'Having swapped candidates, each laptop fires STUN requests straight at the other. The outgoing packets open a path through each router for the incoming ones.',
  f:stun('00 01','Binding Request','00 44',[['Attribute: USERNAME','00 06 00 09 +12','the two sides’ ICE user fragments',''],['Attribute: PRIORITY, ICE-CONTROLLING','00 24 00 04 +16','candidate priority and role',''],['Attribute: MESSAGE-INTEGRITY','00 08 00 14 +20','HMAC-SHA1 keyed with the ICE password','Stops a third party from injecting itself into the checks.'],['Attribute: FINGERPRINT','80 28 00 04 +4','CRC-32','']])},
 {from:0,to:2,title:'DTLS ClientHello',proto:'DTLS',stack:['UDP','DTLS'],w:{l4:'udp',sp:'d4 31',dp:'ee 48'},say:'On the working path, the browsers run a TLS handshake adapted for UDP. Each checks the other’s certificate against a fingerprint that arrived through the website.',
  f:[['Content type','16','22 = Handshake',''],['Version','fe fd','DTLS 1.2','Version numbers count downward in DTLS.'],['Epoch + sequence number','00 00 00 00 00 00 00 00','epoch 0, sequence 0','UDP may lose or reorder packets, so every record is numbered explicitly.'],['Length','00 9c','156 bytes',''],['ClientHello','01 00 00 90 +152','includes the use_srtp extension','The keys for media encryption come out of this handshake. The website that relayed the session descriptions never sees them.']]},
 {from:0,to:2,title:'SRTP media',proto:'SRTP',stack:['UDP','SRTP'],w:{l4:'udp',sp:'d4 31',dp:'ee 48'},say:'Audio flows peer to peer, 50 packets a second.',
  f:rtp('6f','111 (Opus audio)','1a 2b',true)}],
 quiz:[
 {q:'What does a STUN server tell a WebRTC client?',a:['Its public IP address and port as seen from outside','The other peer’s password','Which codec to use','The website’s certificate'],why:'A client behind NAT cannot see its own public mapping.'},
 {q:'Where do the keys that encrypt WebRTC media come from?',a:['A DTLS handshake directly between the two peers','The signaling website','The STUN server','The SDP offer'],why:'DTLS-SRTP keeps the keys away from every intermediary.'}]},

{id:'sip',name:'SIP',proto:'SIP',nodes:['Phone A','SIP proxy','Phone B'],icons:['phone','server','phone'],
 goals:['Follow a call from INVITE to BYE.','Separate signaling (SIP) from media (RTP).','Find the media address and codec in an SDP body.'],
 intro:'<strong>SIP</strong> sets up and ends voice calls. It looks like HTTP. The call’s audio does not pass through SIP at all: it travels separately as RTP, to an address the phones tell each other in the SIP messages.',
 steps:[
 {from:0,to:1,title:'INVITE',stack:['UDP 5060','SIP'],w:{l4:'udp',port:5060,eph:5060},say:'Alice’s phone asks its proxy to call Bob, and describes how it wants to receive audio.',
  f:sipMsg('INVITE sip:bob@example.net SIP/2.0','Method, the address being called, version.',[['Via',VIA,'Records the path so replies can retrace it.'],['From',FROM],['To',TO],['Call-ID',CID,'With the From and To tags, identifies this call.'],['CSeq','CSeq: 1 INVITE'],['Contact','Contact: <sip:alice@192.168.1.50>']],
   ['v=0','o=alice 2890844526 2890844526 IN IP4 192.168.1.50','s=-','c=IN IP4 192.168.1.50','t=0 0','m=audio 4000 RTP/AVP 0'])},
 {from:1,to:2,title:'INVITE forwarded',stack:['UDP 5060','SIP'],w:{l4:'udp',port:5060,eph:5060},say:'The proxy finds where Bob is registered and passes the invitation on, adding itself to the path.',
  f:sipMsg('INVITE sip:bob@198.51.100.23 SIP/2.0','Now addressed to Bob’s actual device.',[['Via','Via: SIP/2.0/UDP 203.0.113.60:5060;branch=z9hG4bKnashds8','The proxy’s own Via goes on top.'],['Via',VIA],['From',FROM],['To',TO],['Call-ID',CID],['CSeq','CSeq: 1 INVITE'],['Contact','Contact: <sip:alice@192.168.1.50>']],
   ['v=0','o=alice 2890844526 2890844526 IN IP4 192.168.1.50','s=-','c=IN IP4 192.168.1.50','t=0 0','m=audio 4000 RTP/AVP 0'])},
 {from:2,to:1,title:'180 Ringing',stack:['UDP 5060','SIP'],w:{l4:'udp',port:5060,eph:5060},say:'Bob’s phone is ringing. The proxy relays this back to Alice, who hears ringback tone.',
  f:sipMsg('SIP/2.0 180 Ringing','Responses use HTTP-style status codes.',[['Via','Via: SIP/2.0/UDP 203.0.113.60:5060;branch=z9hG4bKnashds8'],['Via',VIA],['From',FROM],['To',TO+';tag=a6c85cf'],['Call-ID',CID],['CSeq','CSeq: 1 INVITE']])},
 {from:1,to:0,title:'200 OK',stack:['UDP 5060','SIP'],w:{l4:'udp',port:5060,eph:5060},say:'Bob answers. His phone’s reply, relayed by the proxy, says where it wants to receive audio.',
  f:sipMsg('SIP/2.0 200 OK','',[['Via',VIA],['From',FROM],['To',TO+';tag=a6c85cf'],['Call-ID',CID],['CSeq','CSeq: 1 INVITE'],['Contact','Contact: <sip:bob@198.51.100.23>']],
   ['v=0','o=bob 2890844527 2890844527 IN IP4 198.51.100.23','s=-','c=IN IP4 198.51.100.23','t=0 0','m=audio 6000 RTP/AVP 0'])},
 {from:0,to:2,title:'ACK',stack:['UDP 5060','SIP'],w:{l4:'udp',port:5060,eph:5060},say:'Alice confirms. Now that each phone knows the other’s Contact address, this goes direct.',
  f:sipMsg('ACK sip:bob@198.51.100.23 SIP/2.0','',[['Via','Via: SIP/2.0/UDP 192.168.1.50:5060;branch=z9hG4bK74bf9'],['From',FROM],['To',TO+';tag=a6c85cf'],['Call-ID',CID],['CSeq','CSeq: 1 ACK']])},
 {from:0,to:2,title:'RTP audio',proto:'RTP',stack:['UDP','RTP'],w:{l4:'udp',sp:'0f a0',dp:'17 70'},say:'The conversation itself: one packet every 20 ms in each direction, to the ports named in the SDP.',
  f:rtp('00','0 (G.711 µ-law)','4e 20',false)},
 {from:2,to:0,title:'BYE',stack:['UDP 5060','SIP'],w:{l4:'udp',port:5060,eph:5060},say:'Bob hangs up. Alice’s phone answers 200 OK and the audio stops.',
  f:sipMsg('BYE sip:alice@192.168.1.50 SIP/2.0','Unauthenticated SIP lets an attacker who knows the Call-ID and tags forge this and cut the call. SIP over TLS and SRTP address both signaling and audio.',[['Via','Via: SIP/2.0/UDP 198.51.100.23:5060;branch=z9hG4bKnp149'],['From',(TO+';tag=a6c85cf').replace('To:','From:')],['To',FROM.replace('From:','To:')],['Call-ID',CID],['CSeq','CSeq: 231 BYE']])}],
 quiz:[
 {q:'Which protocol carries the audio of a SIP call?',a:['RTP','SIP','SDP','HTTP'],why:'SIP only sets the call up. SDP, carried inside SIP, describes the media. RTP carries it.'},
 {q:'Which SDP line tells the other phone where to send audio?',a:['The c= line (with the port from m=)','The v= line','The s= line','The t= line'],why:'c= gives the address, m= the port and codecs.'}]},

{id:'rtsp',name:'RTSP',proto:'RTSP',nodes:['Viewer','IP camera'],icons:['pc','camera'],
 goals:['Order the RTSP methods used to start a stream.','Explain the roles of RTSP and RTP.','Recognize why exposed cameras are a common finding.'],
 intro:'<strong>RTSP</strong> is the remote control for a video stream: describe, set up, play, stop. IP cameras and recorders use it everywhere. The video itself arrives as RTP.',
 steps:[
 {from:0,to:1,title:'DESCRIBE',stack:['TCP 554','RTSP'],say:'The viewer asks what the camera offers.',
  f:[S('Request line','DESCRIBE rtsp://192.168.1.64/stream1 RTSP/1.0','HTTP-like, but the URL scheme is rtsp.'),S('CSeq','CSeq: 2','Numbers each request.'),S('Accept','Accept: application/sdp',''),['End of headers','0d 0a','blank line','A camera with no password, or a factory default, answers this for anyone who can reach port 554. Search engines index thousands of them.']]},
 {from:1,to:0,title:'200 OK with SDP',stack:['TCP 554','RTSP'],say:'The camera describes its stream.',
  f:[S('Status line','RTSP/1.0 200 OK',''),S('CSeq','CSeq: 2',''),S('Content-Type','Content-Type: application/sdp',''),S('Content-Length','Content-Length: 72',''),['End of headers','0d 0a','blank line',''],
   S('SDP line 1','v=0',''),S('SDP line 2','m=video 0 RTP/AVP 96','One video stream, dynamic payload type 96.'),S('SDP line 3','a=rtpmap:96 H264/90000','H.264 video with a 90 kHz clock.'),S('SDP line 4','a=control:trackID=1','')]},
 {from:0,to:1,title:'SETUP',stack:['TCP 554','RTSP'],say:'The viewer says where it wants the video delivered.',
  f:[S('Request line','SETUP rtsp://192.168.1.64/stream1/trackID=1 RTSP/1.0',''),S('CSeq','CSeq: 3',''),S('Transport','Transport: RTP/AVP;unicast;client_port=5000-5001','RTP to port 5000, its control channel to 5001.'),['End of headers','0d 0a','blank line','']]},
 {from:1,to:0,title:'200 OK with session',stack:['TCP 554','RTSP'],say:'The camera confirms and issues a session ID.',
  f:[S('Status line','RTSP/1.0 200 OK',''),S('CSeq','CSeq: 3',''),S('Transport','Transport: RTP/AVP;unicast;client_port=5000-5001;server_port=6970-6971',''),S('Session','Session: 12345678',''),['End of headers','0d 0a','blank line','']]},
 {from:0,to:1,title:'PLAY',stack:['TCP 554','RTSP'],say:'Start the stream.',
  f:[S('Request line','PLAY rtsp://192.168.1.64/stream1 RTSP/1.0',''),S('CSeq','CSeq: 4',''),S('Session','Session: 12345678',''),S('Range','Range: npt=0.000-','From the beginning, with no end.'),['End of headers','0d 0a','blank line','']]},
 {from:1,to:0,title:'RTP video',proto:'RTP',stack:['UDP','RTP'],w:{l4:'udp',sp:'1b 3a',dp:'13 88'},say:'Video packets flow over UDP to the port the viewer chose. They are unencrypted unless the camera supports SRTP or the stream is tunneled.',
  f:[['Version, flags','80','version 2',''],['Marker + payload type','60','payload type 96 (H.264)',''],['Sequence number','00 01','1',''],['Timestamp','00 00 0b b8','3000',''],['SSRC','5a 13 9e 44','stream identifier',''],['H.264 data','7c 85 88 +1021','1024 bytes, part of a key frame','']]},
 {from:0,to:1,title:'TEARDOWN',stack:['TCP 554','RTSP'],say:'Stop and release the session.',
  f:[S('Request line','TEARDOWN rtsp://192.168.1.64/stream1 RTSP/1.0',''),S('CSeq','CSeq: 5',''),S('Session','Session: 12345678',''),['End of headers','0d 0a','blank line','']]}],
 quiz:[
 {q:'In an RTSP session, what does SETUP establish?',a:['The transport and ports the media will use','The video resolution','The user’s password','The DNS name of the camera'],why:'DESCRIBE says what is available; SETUP agrees how it will be delivered; PLAY starts it.'},
 {q:'Why are internet-exposed RTSP cameras a frequent security finding?',a:['Many accept connections with default or no credentials','RTSP uses weak encryption','They crash under load','They leak DNS queries'],why:'Anyone who reaches port 554 can ask for the stream.'}]},

{id:'rtmp',name:'RTMP',proto:'RTMP',nodes:['Encoder','Streaming server'],icons:['pc','server'],
 goals:['Describe the RTMP handshake.','Follow connect and publish commands.','Explain why the stream key must be protected.'],
 intro:'<strong>RTMP</strong> began as Flash’s streaming protocol. Players moved on, but it is still how most live broadcasts are sent from an encoder to a streaming service.',
 steps:[
 {from:0,to:1,title:'Handshake C0 + C1',stack:['TCP 1935','RTMP handshake'],w:{none:true},say:'The encoder sends a version byte and 1536 bytes of mostly random data. This is larger than one packet, so it spans two TCP segments, shown here joined together.',
  f:[['C0: version','03','RTMP version 3',''],['C1: time','00 00 00 00','0',''],['C1: zero','00 00 00 00','',''],['C1: random data','8a 3c f1 07 +1524','1528 bytes','The handshake only checks that both ends are speaking RTMP. It provides no security.']]},
 {from:1,to:0,title:'Handshake S0 + S1 + S2',stack:['TCP 1935','RTMP handshake'],w:{none:true},say:'The server sends its own version and random block, then echoes the encoder’s block back.',
  f:[['S0: version','03','RTMP version 3',''],['S1: time + zero','00 00 00 00 00 00 00 00','',''],['S1: random data','c4 19 5e a2 +1524','1528 bytes',''],['S2: echo of C1','00 00 00 00 00 00 00 00 8a 3c f1 07 +1524','1536 bytes','']]},
 {from:0,to:1,title:'connect',stack:['TCP 1935','RTMP'],say:'After echoing the server’s block (C2), the encoder sends its first command, encoded in AMF.',
  f:rtmpChunk('03','00 00 7a','14','20 = AMF0 command','00 00 00 00',[
   ['Command name','02 00 07 63 6f 6e 6e 65 63 74','string “connect”',''],['Transaction ID','00 3f f0 00 00 00 00 00 00','number 1.0',''],
   ['Command object','03 00 03 +100','app: “live”, tcUrl: rtmp://ingest.example.com/live','Names the application on the server.']])},
 {from:0,to:1,title:'publish',stack:['TCP 1935','RTMP'],say:'Once the server accepts and a stream is created, the encoder names the stream it is publishing.',
  f:rtmpChunk('04','00 00 28','14','20 = AMF0 command','01 00 00 00',[
   ['Command name','02 00 07 70 75 62 6c 69 73 68','string “publish”',''],['Transaction ID','00 40 14 00 00 00 00 00 00','number 5.0',''],['Null','05','no command object',''],
   ['Stream key','02 00 0a 73 33 63 72 33 74 2d 6b 65 79','string “s3cr3t-key”','On most services the stream key is the only credential, and plain RTMP sends it in the clear. Anyone who captures it can broadcast to the channel. Use rtmps://, which wraps the connection in TLS.'],
   ['Publish type','02 00 04 6c 69 76 65','string “live”','']])},
 {from:0,to:1,title:'Video data',stack:['TCP 1935','RTMP'],say:'Encoded video and audio follow, interleaved in chunks.',
  f:rtmpChunk('06','00 00 64','09','9 = video','01 00 00 00',[['Video payload','17 01 +98','H.264 key frame, 100 bytes shown','0x17 = key frame, AVC codec.']])}],
 quiz:[
 {q:'What security does the RTMP handshake provide?',a:['None: it only confirms both ends speak RTMP','Mutual authentication','Encryption of the stream key','Forward secrecy'],why:'Protection has to come from TLS (RTMPS).'},
 {q:'Why is a leaked stream key serious?',a:['It lets anyone broadcast to that channel','It decrypts past streams','It reveals viewer IP addresses','It disables the encoder'],why:'The key is effectively the channel’s publishing password.'}]}
);

Object.assign(OV,{
 captive:['Captive portal','Application (Layer 7)','80','TCP','HTTP redirect','RFC 8910 (DHCP option), RFC 8908 (API)',[7]],
 pop3:['Post Office Protocol version 3','Application (Layer 7)','110; 995 with TLS','TCP','Text','RFC 1939',[7]],
 imap:['Internet Message Access Protocol','Application (Layer 7)','143; 993 with TLS','TCP','Text','RFC 3501; IMAP4rev2 is RFC 9051',[7]],
 ftp:['File Transfer Protocol','Application (Layer 7)','21 control; data port negotiated','TCP','Text commands, raw data','RFC 959',[7]],
 smb:['Server Message Block 2 and 3','Application (Layer 7)','445','TCP','Binary, 64-byte header','Microsoft MS-SMB2',[7]],
 proxy:['HTTP forward proxy','Application (Layer 7)','3128 or 8080 by convention','TCP','HTTP','RFC 9110 (CONNECT), RFC 7239',[7]],
 socks:['SOCKS version 5','Session (Layer 5)','1080','TCP; can relay UDP','Binary','RFC 1928',[7]],
 modbus:['Modbus/TCP','Application (Layer 7)','502','TCP','Binary: 7-byte header + function','Modbus Application Protocol v1.1b3',[7]],
 ws:['WebSocket','Application (Layer 7)','80; 443 for wss','TCP','HTTP upgrade, then binary frames','RFC 6455',[7]],
 webrtc:['Web Real-Time Communication','Application (Layer 7)','None fixed; STUN is 3478','UDP','STUN, DTLS, SRTP','RFC 8825, 8445 (ICE), 8489 (STUN), 5764',[7]],
 sip:['Session Initiation Protocol','Application (Layer 7)','5060; 5061 with TLS','UDP or TCP','Text, with an SDP body','RFC 3261; SDP is RFC 8866; RTP is RFC 3550',[7]],
 rtsp:['Real-Time Streaming Protocol','Application (Layer 7)','554','TCP for control; RTP on UDP','Text','RFC 2326',[7]],
 rtmp:['Real-Time Messaging Protocol','Application (Layer 7)','1935','TCP','Binary chunks, AMF commands','Adobe RTMP specification',[7]]
});
Object.assign(WRAP,{captive:{l4:'tcp',port:80},pop3:{l4:'tcp',port:110},imap:{l4:'tcp',port:143},ftp:{l4:'tcp',port:21},smb:{l4:'tcp',port:445,lan:true},
 proxy:{l4:'tcp',port:3128},socks:{l4:'tcp',port:1080},modbus:{l4:'tcp',port:502,lan:true},ws:{l4:'tcp',port:80},rtsp:{l4:'tcp',port:554,lan:true},rtmp:{l4:'tcp',port:1935}});
Object.assign(ADDR,{captive:[PCI,RTI,'cb 00 71 50'],pop3:[PCI,'c0 00 02 19'],imap:[PCI,'c0 00 02 19'],ftp:[PCI,'c0 00 02 15'],smb:[PCI,'c0 a8 01 14'],
 proxy:[PCI,'c0 a8 01 50',WEB],socks:[PCI,'c0 a8 01 50',WEB],modbus:['c0 a8 0a 05','c0 a8 0a 14'],ws:[PCI,WEB],
 webrtc:[PCI,'cb 00 71 22','c6 33 64 17'],sip:[PCI,'cb 00 71 3c','c6 33 64 17'],rtsp:[PCI,'c0 a8 01 40'],rtmp:[PCI,'cb 00 71 5a']});
['pop3','imap','ftp'].forEach(function(id){var p=BY0(id),port=WRAP[id].port;p.steps.forEach(function(s){if(s.stack[0]==='TCP')s.stack=['TCP '+port,p.proto];});});

// ---------- final grouping ----------
GROUPS=[
 {id:'web',name:'Web trip',blurb:'From plugging in to loading a page. Start here.',ids:['journey','dhcp','arp','dns','tcp','http']},
 {id:'base',name:'Network basics',blurb:'The layers underneath: frames, packets, routing and time.',ids:['eth','wifi','ip','ipv6','icmp','udp','igmp','ntp','bgp','pppoe']},
 {id:'app',name:'Mail, files & control',blurb:'Everyday application protocols, most of them older than encryption.',ids:['pop3','imap','ftp','smb','proxy','socks','captive','modbus']},
 {id:'rt',name:'Real-time',blurb:'Protocols for live connections, calls and video.',ids:['ws','webrtc','sip','rtsp','rtmp']},
 {id:'sec',name:'Encryption',blurb:'Protocols that protect data in transit.',ids:['tls','tls12','quic','ssh','smtp','doh','dnssec']},
 {id:'net',name:'Access & VPN',blurb:'Proving who you are and tunnelling between networks.',ids:['wpa3','dot1x','krb','ipsec','wg']},
 {id:'atk',name:'Attacks',blurb:'What goes wrong when the earlier protocols are trusted too much. Forged packets are marked.',ids:['arpspoof','dnspoison','downgrade','eviltwin']}
];
