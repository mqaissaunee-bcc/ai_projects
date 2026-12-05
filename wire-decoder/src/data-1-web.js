// ---------- shared helpers for the newer lessons ----------
var PCM='3c 22 fb 4a 91 07', RTM='9c 53 22 0e a4 10', BADM='de ad be ef 00 66', BC='ff ff ff ff ff ff';
var PCI='c0 a8 01 32', RTI='c0 a8 01 01', WEB='c0 00 02 0a', ZERO4='00 00 00 00';
function m(x){return x.replace(/ /g,':');}
function ipt(x){return x.split(' ').map(function(h){return parseInt(h,16);}).join('.');}
function num(x){return parseInt(x.replace(/ /g,''),16);}
function eth(d,s,t,dwhy,swhy){return [
  ['Destination MAC',d,d===BC?'broadcast':m(d),dwhy||''],
  ['Source MAC',s,m(s),swhy||''],
  ['EtherType',t,t==='08 00'?'IPv4':t==='08 06'?'ARP':t,'Tells the receiver which protocol the frame carries.']];}
function ip4(len,proto,s,d,swhy,dwhy){return [
  ['Version, header length, DSCP','45 00','IPv4, 20-byte header',''],
  ['Total length',len,num(len)+' bytes',''],
  ['ID, flags, fragment offset','1c 46 40 00','Don’t Fragment set',''],
  ['TTL','40','64','Decremented by every router. At zero the packet is dropped, which stops routing loops.'],
  ['Protocol',proto,{'11':'17 = UDP','06':'6 = TCP','01':'1 = ICMP'}[proto],''],
  ['Header checksum','b1 e6','illustrative',''],
  ['Source IP',s,ipt(s),swhy||''],
  ['Destination IP',d,ipt(d),dwhy||'']];}
function udp(sp,dp,len,spwhy,dpwhy){return [
  ['Source port',sp,String(num(sp)),spwhy||''],
  ['Destination port',dp,String(num(dp)),dpwhy||''],
  ['UDP length',len,num(len)+' bytes',''],
  ['UDP checksum','7a 0c','illustrative','']];}
function S(name,text,why,flag){var a=[name,'s:'+text+'\r\n',text,why||''];if(flag)a.push(flag);return a;}
function dhcp(srv,ipLen,udpLen,yi,opts){
  return (srv?eth(PCM,RTM,'08 00'):eth(BC,PCM,'08 00','Broadcast. The PC has no idea where a DHCP server is, so every device on the LAN receives this.'))
  .concat(srv?ip4(ipLen,'11',RTI,PCI):ip4(ipLen,'11',ZERO4,'ff ff ff ff','The PC has no address yet, so it uses 0.0.0.0.','Limited broadcast. Routers never forward it, which is why other subnets need a DHCP relay.'))
  .concat(srv?udp('00 43','00 44',udpLen):udp('00 44','00 43',udpLen,'68 = DHCP client','67 = DHCP server'))
  .concat([
  ['Op',srv?'02':'01',srv?'2 = reply':'1 = request',''],
  ['Hardware type, length, hops','01 06 00','Ethernet, 6-byte MAC, 0 hops','Relay agents increment hops.'],
  ['Transaction ID','3e 1d 7a 22','0x3e1d7a22','Chosen by the client. Ties the four messages together.'],
  ['Seconds, flags','00 00 00 00','0 s, unicast reply accepted',''],
  ['Client IP (ciaddr)',ZERO4,'0.0.0.0','Only filled in when renewing an existing lease.'],
  ['Your IP (yiaddr)',yi,ipt(yi),srv?'The address the server is handing to the client.':''],
  ['Server IP (siaddr)',srv?RTI:ZERO4,srv?ipt(RTI):'0.0.0.0',''],
  ['Relay IP (giaddr)',ZERO4,'0.0.0.0','A relay agent writes its address here so the server knows which subnet to allocate from.'],
  ['Client hardware address',PCM+' +10','MAC, padded to 16 bytes',''],
  ['Server name + boot file','00 00 00 00 +188','192 bytes, unused','Left over from BOOTP. PXE network boot still uses them.'],
  ['Magic cookie','63 82 53 63','DHCP','Marks the start of the options.']]).concat(opts);}
var DHCP_SRV_OPTS=function(t,txt){return [
  ['Option 53: message type','35 01 '+t,txt,''],
  ['Option 54: server identifier','36 04 '+RTI,ipt(RTI),'Which server made this offer. There may be several.'],
  ['Option 51: lease time','33 04 00 01 51 80','86400 s (24 hours)','The client tries to renew at half the lease time.'],
  ['Option 1: subnet mask','01 04 ff ff ff 00','255.255.255.0',''],
  ['Option 3: router','03 04 '+RTI,ipt(RTI),'The default gateway. Nothing authenticates this value: a rogue DHCP server can name itself and intercept all traffic. Switches defend with DHCP snooping.'],
  ['Option 6: DNS server','06 04 '+RTI,ipt(RTI),'Also unauthenticated. A rogue server can point clients at a malicious resolver.'],
  ['End','ff','end of options','']];};
function arp(op,sha,spa,tha,tpa,shaWhy,flag){var r=[
  ['Hardware type','00 01','Ethernet',''],
  ['Protocol type','08 00','IPv4',''],
  ['Address lengths','06 04','6-byte MAC, 4-byte IP',''],
  ['Operation',op,op==='00 01'?'1 = request':'2 = reply',''],
  ['Sender MAC',sha,m(sha),shaWhy||''],
  ['Sender IP',spa,ipt(spa),''],
  ['Target MAC',tha,tha==='00 00 00 00 00 00'?'unknown (that is the question)':m(tha),''],
  ['Target IP',tpa,ipt(tpa),'']];
  if(flag){r[4].push(flag);} return r;}
var ICMP=[
  ['ICMP type, code','08 00','echo request',''],
  ['ICMP checksum','f7 4b','illustrative',''],
  ['Identifier, sequence','00 01 00 01','id 1, seq 1',''],
  ['Data','61 62 63 64 +52','56 bytes','']];
function tcp(c2s,seq,seqTxt,ack,ackTxt,fl,flTxt,flWhy,opts,pay){return [
  ['Source port',c2s?'c7 3a':'00 50',c2s?'51002 (ephemeral)':'80 (HTTP)',''],
  ['Destination port',c2s?'00 50':'c7 3a',c2s?'80 (HTTP)':'51002',''],
  ['Sequence number',seq,seqTxt,'Numbers the first byte of data in this segment.'],
  ['Acknowledgment number',ack,ackTxt,'The next byte this side expects from the other.'],
  ['Header length + flags',fl,flTxt,flWhy||''],
  ['Window','fa f0','64240','Flow control: how many more bytes this side is ready to receive.'],
  ['Checksum','5d 2e','illustrative','Covers the header, the data and a pseudo-header with the IP addresses.'],
  ['Urgent pointer','00 00','unused','']].concat((opts||[]).map(function(o){
    if(c2s)return o;
    if(o[0]==='Option: timestamps')return [o[0],'08 0a 00 9c 4e 10 00 1a 2b 3c','the server’s clock value, plus an echo of the client’s','Each side sends its own timestamp and echoes the last one it received. The echo is how round-trip time is measured.'];
    if(o[0]==='Options: NOP, NOP, timestamps')return [o[0],'01 01 08 0a 00 9c 4e 11 00 1a 2b 3d','12 bytes: the server’s value, then the client’s echoed',''];
    return o;}),pay||[]);}
var TCP_SYN_OPTS=[
  ['Option: MSS','02 04 05 b4','1460 bytes','Largest segment this side can receive. Only sent in SYN segments.'],
  ['Option: SACK permitted','04 02','yes','Allows selective acknowledgment of out-of-order data.'],
  ['Option: timestamps','08 0a 00 1a 2b 3c 00 00 00 00','the client’s clock value; echo is zero in the first SYN','Used to measure round-trip time and to reject very old segments.'],
  ['Option: NOP','01','padding',''],
  ['Option: window scale','03 03 07','shift 7 (multiply window by 128)','The 16-bit window field is too small for fast links.']];
var TCP_OPTS=[['Options: NOP, NOP, timestamps','01 01 08 0a 00 1a 2b 3d 00 9c 4e 10','12 bytes','']];

P.push(
{id:'dhcp',name:'DHCP',nodes:['PC','DHCP server'],icons:['pc','server'],
 goals:['Name the four DORA messages and who sends each.','Explain why Discover is a broadcast from 0.0.0.0.','Describe what a rogue DHCP server can do and how DHCP snooping stops it.'],
 intro:'<strong>DHCP</strong> gives a device its address, gateway and DNS server in four messages: Discover, Offer, Request, Acknowledge. None of them is authenticated.',
 steps:[
 {from:0,to:1,title:'Discover',stack:['Ethernet','IPv4','UDP 68 → 67','DHCP'],
  say:'The PC has just joined the network and knows nothing. It shouts to everyone: is there a DHCP server?',
  f:dhcp(false,'01 1f','01 0b',ZERO4,[
   ['Option 53: message type','35 01 01','DHCPDISCOVER',''],
   ['Option 55: parameter request list','37 04 01 03 06 0f','subnet mask, router, DNS, domain name','What the client would like to be told.'],
   ['Option 61: client identifier','3d 07 01 '+PCM,'Ethernet, '+m(PCM),'Servers key leases on this. Randomized MACs on phones change it per network.'],
   ['End','ff','end of options','']])},
 {from:1,to:0,title:'Offer',stack:['Ethernet','IPv4','UDP 67 → 68','DHCP'],
  say:'The server proposes an address and the settings that go with it.',
  f:dhcp(true,'01 2e','01 1a',PCI,DHCP_SRV_OPTS('02','DHCPOFFER'))},
 {from:0,to:1,title:'Request',stack:['Ethernet','IPv4','UDP 68 → 67','DHCP'],
  say:'The PC accepts. It still broadcasts, so any other server that made an offer learns it was not chosen.',
  f:dhcp(false,'01 22','01 0e',ZERO4,[
   ['Option 53: message type','35 01 03','DHCPREQUEST',''],
   ['Option 50: requested IP','32 04 '+PCI,ipt(PCI),''],
   ['Option 54: server identifier','36 04 '+RTI,ipt(RTI),'Names the winning server.'],
   ['Option 55: parameter request list','37 04 01 03 06 0f','subnet mask, router, DNS, domain name',''],
   ['End','ff','end of options','']])},
 {from:1,to:0,title:'Acknowledge',stack:['Ethernet','IPv4','UDP 67 → 68','DHCP'],
  say:'The server confirms the lease. The PC configures its interface and usually ARPs for its own address to check nobody else has it.',
  f:dhcp(true,'01 2e','01 1a',PCI,DHCP_SRV_OPTS('05','DHCPACK'))}],
 quiz:[
 {q:'Why does a DHCP Discover use source address 0.0.0.0?',a:['The client has no IP address yet','To hide the client from attackers','Because the server requires it for IPv6','It is the address of the default gateway'],why:'Getting an address is the whole point of the exchange.'},
 {q:'Which switch feature blocks a rogue DHCP server?',a:['DHCP snooping','Port mirroring','Spanning tree','PoE'],why:'DHCP snooping only allows server messages (Offer, Ack) from trusted ports.'}]},

{id:'arp',name:'ARP',nodes:['PC','Router'],icons:['pc','router'],
 goals:['Explain why a host needs a MAC address before it can send an IP packet.','Read the sender and target fields of an ARP request and reply.','State why ARP is easy to abuse.'],
 intro:'<strong>ARP</strong> answers one question: “who on this LAN has this IP address?” The PC needs the router’s MAC address before it can send anything off-network.',
 steps:[
 {from:0,to:1,title:'ARP request',stack:['Ethernet','ARP'],
  say:'The PC wants to reach the internet, so it needs the MAC of its default gateway, 192.168.1.1. It asks everyone.',
  f:eth(BC,PCM,'08 06','Broadcast: every device on the LAN hears the question.').concat(arp('00 01',PCM,PCI,'00 00 00 00 00 00',RTI))},
 {from:1,to:0,title:'ARP reply',stack:['Ethernet','ARP'],
  say:'The router answers directly. The PC caches the mapping for a few minutes.',
  f:eth(PCM,RTM,'08 06').concat(arp('00 02',RTM,RTI,PCM,PCI,'The answer. The PC believes this without any proof, and will even accept replies it never asked for.'))},
 {from:0,to:1,title:'First IP packet',stack:['Ethernet','IPv4','ICMP'],
  say:'Now the PC can build the frame. Notice the destination IP is the far-away server, but the destination MAC is the router.',
  f:eth(RTM,PCM,'08 00','The router’s MAC, learned a moment ago. MAC addresses only matter hop by hop.').concat(ip4('00 54','01',PCI,WEB,'','The final destination. This does not change as the packet crosses routers (ignoring NAT).'),ICMP)}],
 quiz:[
 {q:'A PC sends a packet to a server on another network. What is the destination MAC address?',a:['The default gateway’s MAC','The server’s MAC','The broadcast address','The switch’s MAC'],why:'Layer 2 addresses are rewritten at every hop. Only the IP addresses are end to end.'},
 {q:'Why is ARP vulnerable to spoofing?',a:['Replies are accepted without authentication','It uses weak encryption','It runs over UDP','Routers forward it to the internet'],why:'Any host can claim any IP address. See the ARP spoofing lesson.'}]},

{id:'dns',name:'DNS',nodes:['PC','Resolver','.com NS','Zone NS'],icons:['pc','server','server','server'],
 goals:['Tell a recursive query from an iterative one by its flags.','Follow a referral from a TLD server to an authoritative server.','Explain what plain DNS exposes to an eavesdropper.'],
 intro:'<strong>DNS</strong> turns a name into an address. The PC asks one resolver, and the resolver walks the hierarchy on its behalf. Everything is cleartext and unauthenticated.',
 steps:[
 {from:0,to:1,title:'Recursive query',stack:['UDP 53','DNS'],
  say:'The PC asks its resolver for the address of example.com and sets “recursion desired”: please do the legwork.',
  f:dnsHdr('7c 21','01 00','standard query, RD = 1','RD (recursion desired) asks the resolver to chase the answer down.','00','00').concat(qname('00 01','A (IPv4 address)'))},
 {from:1,to:2,title:'Iterative query to .com',stack:['UDP 53','DNS'],
  say:'Nothing is cached for example.com, but the resolver already knows the .com servers. It asks one of them.',
  f:dnsHdr('b0 4e','00 00','standard query, RD = 0','Resolvers ask authoritative servers iteratively.','00','00').concat(qname('00 01','A'))},
 {from:2,to:1,title:'Referral',stack:['UDP 53','DNS'],
  say:'The .com server does not know the address. It knows who does, and says so.',
  f:[['Transaction ID','b0 4e','0xb04e','Must match the query. Only 16 bits, which matters in the cache poisoning lesson.'],
   ['Flags','80 00','response, not authoritative','No answer and no AA bit: this is a referral.'],
   ['Questions','00 01','1',''],['Answer RRs','00 00','0',''],['Authority RRs','00 01','1',''],['Additional RRs','00 01','1','']]
   .concat(qname('00 01','A'),[
   ['NS record header','c0 0c 00 02 00 01 00 02 a3 00 00 06','example.com NS, TTL 172800, 6 bytes','c0 0c is a pointer back to the name at offset 12, saving space.'],
   ['Name server','03 6e 73 31 c0 0c','ns1.example.com','“Ask this server instead.”'],
   ['Glue record header','c0 29 00 01 00 01 00 02 a3 00 00 04','ns1.example.com A, 4 bytes',''],
   ['Glue address','c0 00 02 35','192.0.2.53','Without glue the resolver would have to look up ns1.example.com, which is inside the zone it is trying to find.']])},
 {from:1,to:3,title:'Iterative query to the zone',stack:['UDP 53','DNS'],
  say:'The resolver repeats the question to the server it was referred to.',
  f:dnsHdr('5a c3','00 00','standard query, RD = 0','','00','00').concat(qname('00 01','A'))},
 {from:3,to:1,title:'Authoritative answer',stack:['UDP 53','DNS'],
  say:'This server owns the zone and answers with authority.',
  f:dnsHdr('5a c3','84 00','response, AA = 1','AA marks an answer from the zone’s own data.','01','00').concat(qname('00 01','A'),[
   RRH('00 01','A','00 00 0e 10','00 04','TTL 3600, 4 bytes'),
   ['Address','c0 00 02 0a','192.0.2.10','']])},
 {from:1,to:0,title:'Answer to the PC',stack:['UDP 53','DNS'],
  say:'The resolver caches the record for its TTL and replies. Anyone on the path saw which site was looked up, and could have forged the reply.',
  f:dnsHdr('7c 21','81 80','response, RD, RA','RA: recursion available. No AA: this came from cache or recursion.','01','00').concat(qname('00 01','A'),[
   RRH('00 01','A','00 00 0e 10','00 04','TTL 3600, 4 bytes'),
   ['Address','c0 00 02 0a','192.0.2.10','']])}],
 quiz:[
 {q:'What does a referral response contain?',a:['NS records pointing to servers closer to the answer','The final A record','An error code','A signature'],why:'Each level of the hierarchy delegates to the next with NS records, plus glue addresses when needed.'},
 {q:'What can an eavesdropper learn from plain DNS?',a:['Every name the device looks up','Nothing, it is encrypted','Only the resolver’s address','Only the TTL'],why:'Queries and answers are cleartext. DNS over TLS or HTTPS addresses privacy; DNSSEC addresses forgery.'}]},

{id:'tcp',name:'TCP',nodes:['Browser','Web server'],icons:['pc','server'],
 goals:['Trace sequence and acknowledgment numbers through the three-way handshake.','Identify SYN, ACK, PSH and FIN from the flags byte.','Explain why initial sequence numbers are random.'],
 intro:'<strong>TCP</strong> turns unreliable packets into a reliable byte stream. It opens with a three-way handshake, numbers every byte, and closes each direction separately.',
 steps:[
 {from:0,to:1,title:'SYN',stack:['IPv4','TCP'],
  say:'The browser asks to open a connection and announces its starting sequence number.',
  f:tcp(true,'3a 1f 9c 00','client ISN','00 00 00 00','0 (nothing to acknowledge yet)','a0 02','40-byte header, SYN','A server must remember each half-open connection. A SYN flood exploits that; SYN cookies are the defense.',TCP_SYN_OPTS)},
 {from:1,to:0,title:'SYN-ACK',stack:['IPv4','TCP'],
  say:'The server agrees, picks its own sequence number, and acknowledges the client’s.',
  f:tcp(false,'8e 44 d2 10','server ISN','3a 1f 9c 01','client ISN + 1','a0 12','40-byte header, SYN + ACK','The SYN itself counts as one byte, so the ack is ISN + 1.',TCP_SYN_OPTS)},
 {from:0,to:1,title:'ACK',stack:['IPv4','TCP'],
  say:'The browser acknowledges. The connection is open in both directions.',
  f:tcp(true,'3a 1f 9c 01','client ISN + 1','8e 44 d2 11','server ISN + 1','80 10','32-byte header, ACK','An attacker who cannot see the server’s random ISN cannot complete this step with a spoofed address.',TCP_OPTS)},
 {from:0,to:1,title:'Data (PSH, ACK)',stack:['IPv4','TCP','HTTP'],
  say:'The browser sends 37 bytes of HTTP request.',
  f:tcp(true,'3a 1f 9c 01','first data byte','8e 44 d2 11','unchanged','80 18','32-byte header, PSH + ACK','PSH asks the receiver to hand the data to the application now.',TCP_OPTS,[
   S('HTTP request line','GET / HTTP/1.1','16 bytes of payload.'),
   S('HTTP Host header','Host: example.com','19 bytes.'),
   ['End of headers','0d 0a','CRLF','2 bytes. 37 in total.']])},
 {from:1,to:0,title:'ACK of the data',stack:['IPv4','TCP'],
  say:'The server acknowledges all 37 bytes by naming the next byte it expects.',
  f:tcp(false,'8e 44 d2 11','server ISN + 1','3a 1f 9c 26','client ISN + 1 + 37','80 10','32-byte header, ACK','If this ACK never arrives, the browser retransmits.',TCP_OPTS)},
 {from:0,to:1,title:'FIN',stack:['IPv4','TCP'],
  say:'Later, the browser has nothing more to send and closes its direction.',
  f:tcp(true,'3a 1f 9c 26','after the data','8e 44 d2 11','unchanged','80 11','32-byte header, FIN + ACK','FIN closes one direction only. The server could still send.',TCP_OPTS)},
 {from:1,to:0,title:'FIN, ACK',stack:['IPv4','TCP'],
  say:'The server acknowledges the FIN and closes its own direction in the same segment.',
  f:tcp(false,'8e 44 d2 11','server ISN + 1','3a 1f 9c 27','client FIN counted as one byte','80 11','32-byte header, FIN + ACK','',TCP_OPTS)},
 {from:0,to:1,title:'Final ACK',stack:['IPv4','TCP'],
  say:'The browser acknowledges the server’s FIN. Both sides release the connection.',
  f:tcp(true,'3a 1f 9c 27','','8e 44 d2 12','server FIN counted as one byte','80 10','32-byte header, ACK','',TCP_OPTS)}],
 quiz:[
 {q:'A client’s SYN has sequence number 1000. What acknowledgment number does the SYN-ACK carry?',a:['1001','1000','0','The server’s own ISN'],why:'The SYN consumes one sequence number, so the server expects 1001 next.'},
 {q:'Why are initial sequence numbers random?',a:['So off-path attackers cannot inject or hijack segments','To make the handshake faster','To encrypt the payload','Because port numbers are random'],why:'Predictable ISNs let an attacker forge segments for a connection they cannot see.'}]},

{id:'http',name:'HTTP',nodes:['Browser','Web server'],icons:['pc','server'],
 goals:['Label the request line, headers and body of an HTTP message.','Explain how a cookie carries a session.','Show exactly what an eavesdropper captures from a login over plain HTTP.'],
 intro:'<strong>HTTP</strong> is plain text: a request line or status line, headers, a blank line, then an optional body. Without TLS, every byte is readable on the wire.',
 steps:[
 {from:0,to:1,title:'GET request',stack:['TCP 80','HTTP'],
  say:'The browser asks for a page.',
  f:[S('Request line','GET /index.html HTTP/1.1','Method, path, version.'),
   S('Host','Host: example.com','Lets one IP address serve many sites. Required in HTTP/1.1.'),
   S('User-Agent','User-Agent: Mozilla/5.0','Identifies the browser. Useful for fingerprinting.'),
   S('Accept','Accept: text/html','What content types the browser prefers.'),
   ['End of headers','0d 0a','blank line','A bare CRLF ends the headers. GET has no body.']]},
 {from:1,to:0,title:'200 OK',stack:['TCP 80','HTTP'],
  say:'The server returns the page and sets a session cookie.',
  f:[S('Status line','HTTP/1.1 200 OK','Version, status code, reason phrase.'),
   S('Content-Type','Content-Type: text/html',''),
   S('Content-Length','Content-Length: 15','Tells the browser where the body ends.'),
   S('Set-Cookie','Set-Cookie: sid=8f3a2c; HttpOnly','HttpOnly hides the cookie from JavaScript. It lacks the Secure flag, so it will be sent over plain HTTP.'),
   ['End of headers','0d 0a','blank line',''],
   ['Body','s:<h1>Hello</h1>\n','<h1>Hello</h1>','15 bytes, matching Content-Length.']]},
 {from:0,to:1,title:'POST login',stack:['TCP 80','HTTP'],
  say:'The user signs in. Flip between the two views: nothing changes, because nothing here is encrypted.',
  f:[S('Request line','POST /login HTTP/1.1',''),
   S('Host','Host: example.com',''),
   S('Cookie','Cookie: sid=8f3a2c','The browser returns the cookie on every request. Whoever copies it becomes this session.'),
   S('Content-Type','Content-Type: application/x-www-form-urlencoded',''),
   S('Content-Length','Content-Length: 23',''),
   ['End of headers','0d 0a','blank line',''],
   ['Body','s:user=alice&pass=hunter2','user=alice&pass=hunter2','The password, in the clear, readable by anyone on the same Wi-Fi or anywhere along the path. This is the case for HTTPS.']]},
 {from:1,to:0,title:'302 redirect',stack:['TCP 80','HTTP'],
  say:'Login succeeds. The server issues a fresh session ID and redirects.',
  f:[S('Status line','HTTP/1.1 302 Found',''),
   S('Location','Location: /account','Where the browser should go next.'),
   S('Set-Cookie','Set-Cookie: sid=c41d9e; HttpOnly','Changing the ID at login prevents session fixation.'),
   S('Content-Length','Content-Length: 0',''),
   ['End of headers','0d 0a','blank line','']]}],
 quiz:[
 {q:'What separates HTTP headers from the body?',a:['A blank line (CRLF CRLF)','The Content-Length header','A null byte','The Host header'],why:'Headers end at the first empty line.'},
 {q:'An attacker on the same open Wi-Fi captures a plain HTTP session. What do they get?',a:['Passwords and session cookies in cleartext','Only the server’s IP address','Only encrypted records','Nothing without the Wi-Fi password'],why:'HTTP has no confidentiality. TLS provides it.'}]}
);
