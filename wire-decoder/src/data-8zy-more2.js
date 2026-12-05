// ---------- troubleshooting scenarios and identity protocols ----------
function H(name,text,why){return [name,'s:'+text,text,why||'','e'];}
function HL(name,text,why){return S(name,text,why,'e');}
function tcpP(c2s,sp,dp,stxt,dtxt,seq,seqTxt,ack,ackTxt,fl,flTxt,flWhy,opts,pay){var a=tcp(c2s,seq,seqTxt,ack,ackTxt,fl,flTxt,flWhy,opts,pay);a[0][1]=sp;a[0][2]=stxt;a[1][1]=dp;a[1][2]=dtxt;return a;}
function arpReq(tpa,spa){return eth(BC,PCM,'08 06','Broadcast: everyone on the LAN hears it.').concat(arp('00 01',PCM,spa||PCI,'00 00 00 00 00 00',tpa));}
function dhcpDisc(){return dhcp(false,'01 1f','01 0b',ZERO4,[['Option 53: message type','35 01 01','DHCPDISCOVER',''],['Option 55: parameter request list','37 04 01 03 06 0f','subnet mask, router, DNS, domain name',''],['Option 61: client identifier','3d 07 01 '+PCM,'Ethernet, '+m(PCM),''],['End','ff','end of options','']]);}
function bigSeg(n,first){return tcpP(true,'c7 3a','01 bb','51002','443 (HTTPS)','3a 1f 9c 01','first byte of this segment','8e 44 d2 11','unchanged','50 10','20-byte header, ACK','',[],[['TLS data',first+' +'+(n-5),n+' bytes of an encrypted upload','']]);}
function tac(type,ttxt,seq,sid,body){var n=0;body.forEach(function(f){n+=blen(f[1]);});return [
  ['Version','c0','major 12, minor 0',''],['Type',type,ttxt,'1 = authentication, 2 = authorization, 3 = accounting. Keeping the three separate is the main design difference from RADIUS.'],
  ['Sequence number',hx(seq,1),String(seq),'The client sends odd numbers, the server even.'],
  ['Flags','00','body obfuscated','Flag 0x01 would mean an unobfuscated body, which must not be used in production.'],
  ['Session ID',sid,'random','One per authentication, authorization or accounting exchange.'],
  ['Length',hx(n,4),n+' bytes','']].concat(body);}
function E(a){a.push('e');return a;}
var OH1=function(){return ospfHello('0a 00 00 01','00 2c');}, OH2=function(){var f=ospfHello('0a 00 00 02','00 2c');f.forEach(function(x){if(x[0]==='Hello interval'){x[1]='00 1e';x[2]='30 seconds';x[3]='Router A sends 10. The values must match.';x.push('x');}if(x[0]==='Dead interval'){x[1]='00 00 00 78';x[2]='120 seconds';x[3]='Router A uses 40.';x.push('x');}});return f;};
var OW={l3:'59',lan:true,ttl:1,dst:'e0 00 00 05',dmac:'01 00 5e 00 00 05'};
var CH_SHORT=function(host){return [['Record + handshake headers','16 03 01 00 ac 01 00 00 a8','ClientHello, 168 bytes',''],['Version, random, session ID, cipher suites','03 03 8f 2c +73','77 bytes',''],['Extensions length','00 59','89 bytes',''],['SNI extension header','00 00 00 10 00 0e 00 00 0b','host name of 11 bytes',''],['SNI host name','s:'+host,host,''],['Other extensions','00 0a 00 04 +65','groups, signature algorithms, versions, key share','']];};

P.push(
{id:'fixgw',name:'No internet, LAN fine',proto:'ARP',nodes:['PC','Switch','File server'],icons:['pc','switch','server'],
 goals:['Use ARP traffic to tell a local problem from a gateway problem.','Recognize an unanswered ARP request.','Identify a wrong default gateway from a capture.'],
 intro:'<strong>The report:</strong> “I can open the shared drive but no websites load.” Step through the capture from the user’s PC, decide what is wrong, then open the diagnosis.',
 steps:[
 {from:0,to:1,t:0,title:'Who has 192.168.1.254?',stack:['Ethernet','ARP'],say:'The PC wants to send something off the network, so it looks for its default gateway.',f:arpReq('c0 a8 01 fe')},
 {from:0,to:1,t:1,title:'Who has 192.168.1.254? (retry)',stack:['Ethernet','ARP'],say:'One second later it asks again. Nobody answered.',f:arpReq('c0 a8 01 fe')},
 {from:0,to:1,t:2,title:'Who has 192.168.1.254? (retry)',stack:['Ethernet','ARP'],say:'And again. After this the PC gives up and the browser shows an error.',f:arpReq('c0 a8 01 fe')},
 {from:0,to:2,t:5,title:'Who has 192.168.1.20?',stack:['Ethernet','ARP'],say:'For comparison: the PC looks for the file server.',f:arpReq('c0 a8 01 14')},
 {from:2,to:0,t:5.001,title:'192.168.1.20 is at 00:1b:21:3a:4f:22',stack:['Ethernet','ARP'],say:'An answer within a millisecond. The network card, cable, switch port and VLAN are all working.',f:eth(PCM,PCB,'08 06').concat(arp('00 02',PCB,'c0 a8 01 14',PCM,PCI))}],
 quiz:[
 {q:'A PC’s ARP requests for its default gateway get no reply, but ARP for a neighbor works. What is the most likely cause?',a:['The configured gateway address is wrong or that device is down','The switch port is disabled','The DNS server is unreachable','The PC has no IP address'],why:'Local ARP working rules out the PC’s own link. Only the gateway address is failing.'},
 {q:'Which command on the PC shows the default gateway it is trying to use?',a:['ipconfig or ip route','ping 127.0.0.1','nslookup','arp -d'],why:'Compare the configured gateway with the router’s real address.'}]},

{id:'fixdns',name:'Sites by IP only',proto:'DNS',nodes:['PC','DNS server','Web server'],icons:['pc','server','server'],
 goals:['Recognize DNS retransmissions and a timeout.','Separate a name resolution failure from a connectivity failure.','List the checks that isolate a DNS fault.'],
 intro:'<strong>The report:</strong> “Nothing loads in the browser, but the monitoring page I bookmarked by IP address still works.” Step through the capture, decide what is wrong, then open the diagnosis.',
 steps:[
 {from:0,to:1,t:0,title:'Standard query A example.com',stack:['UDP 53','DNS'],say:'The browser needs an address for a name.',f:dnsHdr('7c 21','01 00','standard query, RD = 1','','00','00').concat(qname('00 01','A (IPv4 address)'))},
 {from:0,to:1,t:1,title:'Standard query A example.com (retransmission)',stack:['UDP 53','DNS'],say:'No answer after a second, so the same query goes out again. Note the identical transaction ID.',f:dnsHdr('7c 21','01 00','standard query, RD = 1','The same ID as before: a retry, not a new question.','00','00').concat(qname('00 01','A'))},
 {from:0,to:1,t:3,title:'Standard query A example.com (retransmission)',stack:['UDP 53','DNS'],say:'A third try, after a longer wait. Then the lookup fails and the browser reports that the site cannot be found.',f:dnsHdr('7c 21','01 00','standard query, RD = 1','','00','00').concat(qname('00 01','A'))},
 {from:0,to:2,t:9,proto:'ICMP',title:'Echo request to 192.0.2.10',stack:['IPv4','ICMP'],w:{l3:'01'},say:'The technician pings the web server by address.',f:ICMP},
 {from:2,to:0,t:9.018,proto:'ICMP',title:'Echo reply',stack:['IPv4','ICMP'],w:{l3:'01'},say:'It answers. Routing, the gateway and the internet link are fine.',f:ICMP_R}],
 quiz:[
 {q:'DNS queries are retransmitted with no response, but pinging an internet address works. Where is the fault?',a:['Name resolution: the DNS server or the path to it','The default gateway','The PC’s network card','The web server'],why:'Connectivity by address proves the lower layers. Only the name lookup is failing.'},
 {q:'Which quick test confirms a DNS problem is with one particular server?',a:['Query a different DNS server with nslookup or dig','Replace the network cable','Restart the web browser','Renew the DHCP lease'],why:'If another resolver answers, the configured one is at fault.'}]},

{id:'fixdhcp',name:'169.254 address',proto:'DHCP',nodes:['PC','Switch'],icons:['pc','switch'],
 goals:['Recognize a DHCP exchange that never gets past Discover.','Explain where a 169.254.x.x address comes from.','List the usual causes of DHCP failure.'],
 intro:'<strong>The report:</strong> “My laptop says it is connected but has no internet. The address looks odd: 169.254.83.107.” Step through the capture, decide what is wrong, then open the diagnosis.',
 steps:[
 {from:0,to:1,t:0,title:'DHCP Discover',stack:['Ethernet','IPv4','UDP 68 → 67','DHCP'],say:'The laptop asks for an address.',f:dhcpDisc()},
 {from:0,to:1,t:4,title:'DHCP Discover (retry)',stack:['Ethernet','IPv4','UDP 68 → 67','DHCP'],say:'Four seconds later, no Offer has arrived. It asks again.',f:dhcpDisc()},
 {from:0,to:1,t:12,title:'DHCP Discover (retry)',stack:['Ethernet','IPv4','UDP 68 → 67','DHCP'],say:'The wait doubles each time. Still nothing.',f:dhcpDisc()},
 {from:0,to:1,t:21,proto:'ARP',title:'ARP probe for 169.254.83.107',stack:['Ethernet','ARP'],say:'The laptop gives up on DHCP and picks an address for itself, first checking that nobody else is using it.',
  f:eth(BC,PCM,'08 06').concat(arp('00 01',PCM,ZERO4,'00 00 00 00 00 00','a9 fe 53 6b','A sender IP of 0.0.0.0 marks this as a probe: “is anyone using this address?”'))},
 {from:0,to:1,t:23,proto:'ARP',title:'ARP announcement for 169.254.83.107',stack:['Ethernet','ARP'],say:'Nobody objected, so it claims the address. It can now talk only to other devices that also fell back to 169.254.x.x.',
  f:eth(BC,PCM,'08 06').concat(arp('00 01',PCM,'a9 fe 53 6b','00 00 00 00 00 00','a9 fe 53 6b','Sender and target the same: an announcement.'))}],
 quiz:[
 {q:'What does an address in 169.254.0.0/16 tell you?',a:['The device asked for DHCP and got no answer','The device has a static address','The DHCP lease is about to expire','The device is on a guest network'],why:'It is the automatic link-local range a host assigns itself when DHCP fails.'},
 {q:'DHCP works for PCs on the server’s own subnet but not for a new VLAN. What is the likely cause?',a:['No DHCP relay (helper address) is configured for the new VLAN','The lease time is too short','The DNS server is wrong','Spanning Tree is blocking the port'],why:'Discover is a broadcast and does not cross routers without a relay agent.'}]},

{id:'fixport',name:'Refused or timed out',proto:'TCP',nodes:['PC','Server'],icons:['pc','server'],
 goals:['Tell a closed port from a filtered port in a capture.','Explain what a TCP reset means.','Choose the next check for each case.'],
 intro:'<strong>The report:</strong> “The web console on port 8080 says connection refused, and remote desktop to the same server just hangs.” Two different failures on one host. Step through the capture, then open the diagnosis.',
 steps:[
 {from:0,to:1,t:0,title:'51002 → 8080 [SYN]',stack:['IPv4','TCP'],w:{l3:'06'},say:'The PC tries to open the web console.',
  f:tcpP(true,'c7 3a','1f 90','51002','8080','3a 1f 9c 00','client ISN','00 00 00 00','0','a0 02','40-byte header, SYN','',TCP_SYN_OPTS)},
 {from:1,to:0,t:0.001,title:'8080 → 51002 [RST, ACK]',stack:['IPv4','TCP'],w:{l3:'06'},say:'The server answers at once with a reset. The browser shows “connection refused”.',
  f:tcpP(false,'1f 90','c7 3a','8080','51002','00 00 00 00','0','3a 1f 9c 01','client ISN + 1','50 14','20-byte header, RST + ACK','A reset in reply to a SYN means the host is up and reachable, and nothing is listening on that port.',[])},
 {from:0,to:1,t:5,title:'51003 → 3389 [SYN]',stack:['IPv4','TCP'],w:{l3:'06'},say:'Now the PC tries remote desktop.',
  f:tcpP(true,'c7 3b','0d 3d','51003','3389','5b 20 11 40','client ISN','00 00 00 00','0','a0 02','40-byte header, SYN','',TCP_SYN_OPTS)},
 {from:0,to:1,t:6,title:'51003 → 3389 [SYN] (retransmission)',stack:['IPv4','TCP'],w:{l3:'06'},say:'One second with no reply of any kind, so the SYN is sent again.',
  f:tcpP(true,'c7 3b','0d 3d','51003','3389','5b 20 11 40','same ISN: a retransmission','00 00 00 00','0','a0 02','40-byte header, SYN','',TCP_SYN_OPTS)},
 {from:0,to:1,t:8,title:'51003 → 3389 [SYN] (retransmission)',stack:['IPv4','TCP'],w:{l3:'06'},say:'Two seconds more, and again. The client keeps doubling the wait until it gives up with a timeout.',
  f:tcpP(true,'c7 3b','0d 3d','51003','3389','5b 20 11 40','same ISN','00 00 00 00','0','a0 02','40-byte header, SYN','',TCP_SYN_OPTS)}],
 quiz:[
 {q:'A SYN is answered immediately with RST, ACK. What does that tell you?',a:['The host is reachable but no service is listening on that port','A firewall is silently dropping the traffic','The host is powered off','The route is missing'],why:'The reset comes from the host’s own TCP stack.'},
 {q:'A SYN is retransmitted several times with no reply at all, while another port on the same host answers. What is the likely cause?',a:['A firewall is dropping packets to that port','The service crashed','The client’s DNS is wrong','The server’s disk is full'],why:'A stopped service would produce a reset. Silence points to filtering.'}]},

{id:'fixmtu',name:'Large uploads hang',proto:'TCP',nodes:['PC','Router','Web server'],icons:['pc','router','server'],
 goals:['Explain path MTU discovery.','Recognize an MTU black hole from retransmissions of full-size packets.','Name two fixes.'],
 intro:'<strong>The report:</strong> “Since we changed provider, small web pages load but uploads and some sites hang forever.” Step through the capture, decide what is wrong, then open the diagnosis.',
 steps:[
 {from:0,to:1,t:0,title:'Full-size segment, 1500 bytes',stack:['IPv4','TCP','TLS'],w:{l3:'06',ipto:2},say:'The handshake and small requests went through. Now the PC sends its first full-size packet, with “Don’t Fragment” set as usual.',f:bigSeg(1460,'17 03 03 05 af')},
 {from:0,to:1,t:0.3,title:'Full-size segment (retransmission)',stack:['IPv4','TCP','TLS'],w:{l3:'06',ipto:2},say:'No acknowledgment, so TCP sends it again. Nothing came back to explain why.',f:bigSeg(1460,'17 03 03 05 af')},
 {from:0,to:1,t:0.9,title:'Full-size segment (retransmission)',stack:['IPv4','TCP','TLS'],w:{l3:'06',ipto:2},say:'And again, waiting longer each time. The upload never moves.',f:bigSeg(1460,'17 03 03 05 af')},
 {from:0,to:1,t:60,title:'Full-size segment, 1500 bytes',stack:['IPv4','TCP','TLS'],w:{l3:'06',ipto:2},say:'After the fix, the same packet is sent.',f:bigSeg(1460,'17 03 03 05 af')},
 {from:1,to:0,t:60.001,proto:'ICMP',title:'Fragmentation needed, MTU 1492',stack:['IPv4','ICMP'],w:{l3:'01',lan:true},say:'This time the router’s message gets through: the packet is too big for the next link, and here is the size that fits.',
  f:[['Type','03','3 = Destination Unreachable',''],['Code','04','fragmentation needed and DF set',''],['Checksum','f4 ff','illustrative',''],['Unused','00 00','zero',''],
   ['Next-hop MTU','05 d4','1492 bytes','The PPPoE link carries 8 bytes less than Ethernet.'],['Original IP header','45 00 05 dc +16','the 1500-byte packet’s header',''],['Original transport header','c7 3a 01 bb 3a 1f 9c 01','TCP 51002 → 443','']]},
 {from:0,to:1,t:60.002,title:'Resent as 1492 bytes',stack:['IPv4','TCP','TLS'],w:{l3:'06',ipto:2},say:'The PC lowers its packet size for this destination and the upload proceeds.',f:bigSeg(1452,'17 03 03 05 a7')}],
 quiz:[
 {q:'Small packets pass but full-size packets are retransmitted forever. What is the classic cause?',a:['ICMP “fragmentation needed” messages are being blocked','The DNS server is slow','The TCP window is zero','The server’s certificate expired'],why:'Without that ICMP message the sender never learns to use a smaller size: an MTU black hole.'},
 {q:'Besides allowing the ICMP message, what else fixes it?',a:['Clamping the TCP MSS on the router','Increasing the TTL','Disabling TCP timestamps','Using a longer cable'],why:'MSS clamping makes both ends agree on smaller segments during the handshake.'}]},

{id:'fixcert',name:'Certificate warning',proto:'TLSv1.3',nodes:['Browser','Web server'],icons:['pc','server'],
 goals:['Locate where in the handshake a certificate is checked.','Recognize a handshake that ends in an alert.','List the causes of a certificate date error.'],
 intro:'<strong>The report:</strong> “The intranet site shows ‘Your connection is not private’ on every PC since this morning.” Step through the capture, decide what is wrong, then open the diagnosis.',
 steps:[
 {from:0,to:1,title:'Client Hello',stack:['TCP 443','TLS record','Handshake'],say:'The handshake starts normally.',f:CH_SHORT('example.com')},
 {from:1,to:0,title:'Server Hello + certificate',stack:['TCP 443','TLS record','Handshake'],say:'The server replies and sends its certificate, encrypted. Switch to the Decrypted view to read its dates.',
  f:[['ServerHello record','16 03 03 00 7a 02 00 00 76 03 03 +116','TLS 1.3 chosen, key share',''],['Encrypted record header','17 03 03 03 bb','955 bytes',''],
   ['Certificate and proof','0b 00 03 2e +934','certificate for example.com, valid 2025-11-30 to 2026-11-30','The “not after” date has passed.','e'],['Inner content type','16','22 = Handshake','','e'],['AEAD tag','9d 41 e8 02 +12','16 bytes','']]},
 {from:0,to:1,title:'Alert',stack:['TCP 443','TLS record','Alert'],say:'The browser checks the certificate, rejects it, and ends the handshake. On the wire this is one short encrypted record followed by the connection closing.',
  f:[['Record header','17 03 03 00 13','“Application Data”, 19 bytes','In TLS 1.3 the alert is encrypted, so a capture alone cannot show the reason. The browser’s error page or “openssl s_client” can.'],
   ['Alert level','02','fatal','','e'],['Alert description','2d','45 = certificate_expired','','e'],['Inner content type','15','21 = Alert','','e'],['AEAD tag','0e 6b f2 18 +12','16 bytes','']]}],
 quiz:[
 {q:'Every client reports a certificate date error for one site starting on the same day. What is the most likely cause?',a:['The server’s certificate has expired','Every client’s clock is wrong','The DNS record changed','The site switched to HTTP/3'],why:'One site failing for everyone at once points at the server’s certificate. A single client failing on many sites would point at that client’s clock.'},
 {q:'Which practice prevents this outage?',a:['Automated certificate renewal with expiry monitoring','Longer passwords','Disabling TLS 1.3','Using a wildcard DNS record'],why:'Certificates expire by design. Renewal has to be automatic or tracked.'}]},

{id:'fixospf',name:'Neighbors won’t form',proto:'OSPF',nodes:['Router A','Router B'],icons:['router','router'],
 goals:['Read the settings carried in an OSPF Hello.','Spot a parameter mismatch between two routers.','Know which values must agree.'],
 intro:'<strong>The report:</strong> “We added Router B, the link is up and the routers can ping each other, but no OSPF routes appear.” Step through the capture, compare the two routers’ Hello packets, then open the diagnosis.',
 steps:[
 {from:0,to:1,t:0,title:'Hello from A',stack:['IPv4','OSPF'],w:OW,say:'Router A’s Hello. Look at its timers.',f:OH1()},
 {from:1,to:0,t:3,title:'Hello from B',stack:['IPv4','OSPF'],w:OW,say:'Router B’s Hello. Compare it field by field with A’s.',f:OH2()},
 {from:0,to:1,t:10,title:'Hello from A',stack:['IPv4','OSPF'],w:OW,say:'Ten seconds later A sends another. It still lists no neighbor, even though it has received B’s Hello.',f:OH1()},
 {from:1,to:0,t:33,title:'Hello from B',stack:['IPv4','OSPF'],w:OW,say:'B’s next Hello comes thirty seconds after its first, also with no neighbor listed. Each router is discarding the other’s Hellos.',f:OH2()}],
 quiz:[
 {q:'Two OSPF routers exchange Hellos but never list each other as neighbors. What should you compare first?',a:['Hello and dead intervals, area ID, subnet mask and authentication','Router IDs, which must be equal','Interface descriptions','The number of routes on each router'],why:'A Hello with mismatched parameters is silently ignored.'},
 {q:'Which of these must be different on two OSPF neighbors?',a:['Router ID','Area ID','Hello interval','Subnet mask'],why:'Duplicate router IDs also prevent an adjacency.'}]},

{id:'tacacs',name:'TACACS+',proto:'TACACS+',nodes:['Router','TACACS+ server'],icons:['router','server'],
 goals:['Follow an administrator login through TACACS+.','Explain per-command authorization.','Contrast TACACS+ with RADIUS.'],
 intro:'<strong>TACACS+</strong> controls who can administer network devices and what each person may do there. It runs over TCP, keeps authentication, authorization and accounting as separate exchanges, and hides the whole message body.',
 steps:[
 {from:0,to:1,title:'Authentication START',stack:['TCP 49','TACACS+'],say:'An administrator has connected to the router and typed a user name. The router asks the server what to do.',
  f:tac('01','1 = authentication',1,'5e 1a 9c 03',[E(['Action, privilege, type, service','01 01 01 01','login, privilege 1, ASCII, login service','']),E(['Field lengths','05 04 0c 00','user 5, port 4, remote address 12, data 0','']),H('User','admin',''),H('Port','tty1',''),H('Remote address','192.168.10.5','Where the administrator is connecting from, for the audit trail.')])},
 {from:1,to:0,title:'REPLY: get password',stack:['TCP 49','TACACS+'],say:'The server tells the router to prompt for a password without echoing it.',
  f:tac('01','1 = authentication',2,'5e 1a 9c 03',[E(['Status','05','GETPASS','']),E(['Flags','01','NOECHO','']),E(['Message and data lengths','00 0a 00 00','message 10, data 0','']),H('Server message','Password: ','The server supplies the prompt text.')])},
 {from:0,to:1,title:'CONTINUE: the password',stack:['TCP 49','TACACS+'],say:'The router passes on what was typed.',
  f:tac('01','1 = authentication',3,'5e 1a 9c 03',[E(['Message and data lengths','00 07 00 00','message 7, data 0','']),E(['Flags','00','none','']),H('User message','hunter2','Hidden on the wire, but only by XOR with an MD5-derived pad keyed by a shared secret. The standard itself calls this obfuscation, with no integrity protection, and a newer RFC runs TACACS+ inside TLS instead.')])},
 {from:1,to:0,title:'REPLY: pass',stack:['TCP 49','TACACS+'],say:'The login succeeds.',
  f:tac('01','1 = authentication',4,'5e 1a 9c 03',[E(['Status','01','PASS','']),E(['Flags','00','none','']),E(['Message and data lengths','00 00 00 00','none',''])])},
 {from:0,to:1,title:'Authorization REQUEST',stack:['TCP 49','TACACS+'],say:'The administrator types “show running-config”. Before running it, the router asks whether this user may.',
  f:tac('02','2 = authorization',1,'a4 07 e2 91',[E(['Method, privilege, type, service','06 01 01 01','authenticated by TACACS+, privilege 1','']),E(['Field lengths','05 04 0c 03','user, port, address, 3 arguments','']),E(['Argument lengths','0d 08 16','13, 8, 22','']),H('User','admin',''),H('Port','tty1',''),H('Remote address','192.168.10.5',''),H('Argument 1','service=shell',''),H('Argument 2','cmd=show',''),H('Argument 3','cmd-arg=running-config','Every command can be checked like this, so a help desk account might be allowed “show” but refused “configure”. RADIUS decides once, at login.')])},
 {from:1,to:0,title:'Authorization REPLY: pass',stack:['TCP 49','TACACS+'],say:'Permitted. A third exchange, accounting, then records that the command was run.',
  f:tac('02','2 = authorization',2,'a4 07 e2 91',[E(['Status','01','PASS_ADD','']),E(['Argument count','00','none added','']),E(['Message and data lengths','00 00 00 00','none',''])])}],
 quiz:[
 {q:'Which capability makes TACACS+ the usual choice for administering network devices?',a:['Authorizing each command separately','Running over UDP','Assigning VLANs to users','Carrying EAP for Wi-Fi'],why:'It separates authentication, authorization and accounting, and can check every command.'},
 {q:'How does TACACS+ differ from RADIUS on the wire?',a:['TCP port 49 with the whole body hidden; RADIUS is UDP with only the password hidden','It uses UDP 1812','It sends everything in cleartext','It requires IPv6'],why:'RADIUS leaves most attributes readable.'}]},

{id:'oauth',name:'OAuth 2.0 & OpenID Connect',proto:'HTTPS',nodes:['Browser','Web app','Identity provider'],icons:['pc','server','server'],
 goals:['Follow the authorization code flow from redirect to tokens.','Explain what state and PKCE each protect.','Tell an access token from an ID token.'],
 intro:'<strong>OAuth 2.0</strong> lets an app act for a user without ever seeing their password, and <strong>OpenID Connect</strong> adds “who is this user?” on top. This is what happens behind “Sign in with…”. Every message here is inside HTTPS; switch to the Decrypted view to read them.',
 steps:[
 {from:1,to:0,title:'302 to the identity provider',stack:['TCP 443','TLS record','HTTP'],say:'The user clicks “Sign in”. The app sends the browser to the identity provider with a description of what it wants.',
  f:tlsRec([HL('Status line','HTTP/1.1 302 Found',''),H('Location','Location: https://id.example/authorize',''),H('Parameter','?response_type=code','Ask for a one-time code, not a token. Tokens never pass through the browser’s address bar.'),H('Parameter','&client_id=app123','Which app is asking.'),H('Parameter','&redirect_uri=https%3A%2F%2Fapp.example%2Fcallback','Where to send the user back. The provider must compare this exactly with the registered value; loose matching lets codes be sent elsewhere.'),H('Parameter','&scope=openid%20email','What is requested. “openid” makes it OpenID Connect.'),H('Parameter','&state=xyzABC','A random value tied to this browser session. The app checks it on return, so nobody can inject a login the user did not start.'),H('Parameter','&code_challenge=E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM&code_challenge_method=S256','PKCE: the hash of a secret the app keeps for itself.')])},
 {from:0,to:2,title:'GET /authorize',stack:['TCP 443','TLS record','HTTP'],say:'The browser follows the redirect. The user now signs in at the identity provider, with a password, a passkey or whatever it requires. The app sees none of it.',
  f:tlsRec([HL('Request line','GET /authorize?response_type=code&client_id=app123&… HTTP/1.1',''),HL('Host','Host: id.example','The user should check this is really the identity provider before typing a password.'),['End of headers','0d 0a','blank line','','e']])},
 {from:2,to:0,title:'302 back with a code',stack:['TCP 443','TLS record','HTTP'],say:'After sign-in and consent, the provider sends the browser back to the app with a short-lived authorization code.',
  f:tlsRec([HL('Status line','HTTP/1.1 302 Found',''),H('Location','Location: https://app.example/callback',''),H('Parameter','?code=SplxlOBeZQQYbYS6WxSbIA','Single-use and valid for about a minute. Useless on its own without the PKCE secret.'),H('Parameter','&state=xyzABC','Echoed unchanged.')])},
 {from:0,to:1,title:'GET /callback',stack:['TCP 443','TLS record','HTTP'],say:'The browser delivers the code to the app.',
  f:tlsRec([HL('Request line','GET /callback?code=SplxlOBeZQQYbYS6WxSbIA&state=xyzABC HTTP/1.1','The app first checks that state matches what it issued.'),HL('Host','Host: app.example',''),['End of headers','0d 0a','blank line','','e']])},
 {from:1,to:2,title:'POST /token',stack:['TCP 443','TLS record','HTTP'],say:'The app contacts the provider directly, server to server, and exchanges the code for tokens.',
  f:tlsRec([HL('Request line','POST /token HTTP/1.1',''),HL('Host','Host: id.example',''),HL('Content-Type','Content-Type: application/x-www-form-urlencoded',''),HL('Content-Length','Content-Length: 182',''),['End of headers','0d 0a','blank line','','e'],H('Body','grant_type=authorization_code&code=SplxlOBeZQQYbYS6WxSbIA',''),H('Body','&redirect_uri=https%3A%2F%2Fapp.example%2Fcallback&client_id=app123',''),H('Body','&code_verifier=dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk','The secret whose hash was sent in the first step. Someone who stole the code in transit does not have this.')])},
 {from:2,to:1,title:'Tokens',stack:['TCP 443','TLS record','HTTP'],say:'The provider returns the tokens.',
  f:tlsRec([HL('Status line','HTTP/1.1 200 OK',''),HL('Content-Type','Content-Type: application/json',''),['End of headers','0d 0a','blank line','','e'],H('JSON','{"access_token":"SlAV32hkKG","token_type":"Bearer","expires_in":3600,','The access token is what the app shows to an API. “Bearer” means whoever holds it can use it, so it must be kept secret and short-lived.'),H('JSON','"id_token":"eyJhbGciOiJSUzI1NiJ9.eyJpc3MiOiJodHRwczovL2lkLmV4YW1wbGUi….c2lnbmF0dXJl"}','The ID token is a signed statement about the user: three Base64 parts for header, claims and signature. The app must verify the signature, the issuer, the audience and the expiry before trusting it.')])},
 {from:1,to:0,title:'Signed in',stack:['TCP 443','TLS record','HTTP'],say:'The app creates its own session for the user.',
  f:tlsRec([HL('Status line','HTTP/1.1 302 Found',''),HL('Location','Location: /home',''),HL('Set-Cookie','Set-Cookie: session=9f3c2a; Secure; HttpOnly; SameSite=Lax','From here on it is an ordinary session cookie.')])}],
 quiz:[
 {q:'In the authorization code flow, what does the app receive through the browser?',a:['A short-lived code, which it then exchanges for tokens','The user’s password','The access token','The identity provider’s private key'],why:'Tokens travel only on the direct app-to-provider connection.'},
 {q:'What is the purpose of the state parameter?',a:['To tie the response to the request the app actually started','To encrypt the code','To list the requested permissions','To identify the app'],why:'It defends against cross-site request forgery on the callback.'}]},

{id:'saml',name:'SAML single sign-on',proto:'HTTPS',nodes:['Browser','Service provider','Identity provider'],icons:['pc','server','server'],
 goals:['Follow a SAML sign-in between a service and an identity provider.','Read the main parts of an assertion.','List what the service must validate.'],
 intro:'<strong>SAML</strong> is the XML-based single sign-on standard behind most enterprise and campus logins. The identity provider signs a statement about the user, and the browser carries it to the service. All of it is inside HTTPS.',
 steps:[
 {from:0,to:1,title:'GET /app',stack:['TCP 443','TLS record','HTTP'],say:'The user opens an application without being signed in.',
  f:tlsRec([HL('Request line','GET /app HTTP/1.1',''),HL('Host','Host: sp.example',''),['End of headers','0d 0a','blank line','','e']])},
 {from:1,to:0,title:'302 with a SAML request',stack:['TCP 443','TLS record','HTTP'],say:'The service redirects to the identity provider, carrying an authentication request.',
  f:tlsRec([HL('Status line','HTTP/1.1 302 Found',''),H('Location','Location: https://idp.example/sso',''),H('Parameter','?SAMLRequest=fZJNT8MwDIbvSPyHKPe2aT8YidZOEwgxiQ…','A compressed, Base64-encoded XML document naming the service and giving the request an ID.'),H('Parameter','&RelayState=%2Fapp','Where to return the user afterwards.')])},
 {from:0,to:2,title:'GET /sso',stack:['TCP 443','TLS record','HTTP'],say:'The browser follows. If the user already has a session at the identity provider, this step is invisible to them: that is the “single” in single sign-on.',
  f:tlsRec([HL('Request line','GET /sso?SAMLRequest=fZJNT8MwDIbvSPyHKPe2aT8YidZOEwgxiQ…&RelayState=%2Fapp HTTP/1.1',''),HL('Host','Host: idp.example',''),HL('Cookie','Cookie: idp_session=71b0e4','An existing sign-in at the identity provider.'),['End of headers','0d 0a','blank line','','e']])},
 {from:2,to:0,title:'A signed assertion',stack:['TCP 443','TLS record','HTTP'],say:'The identity provider returns a page that immediately posts a SAML response to the service. Inside is the assertion, shown here decoded.',
  f:tlsRec([HL('Status line','HTTP/1.1 200 OK',''),['End of headers','0d 0a','blank line','','e'],
   H('Assertion','<saml:Issuer>https://idp.example</saml:Issuer>','Who is making the statement.'),
   H('Assertion','<saml:NameID>alice@example.org</saml:NameID>','Who the statement is about.'),
   H('Assertion','<saml:Conditions NotBefore="2026-12-04T23:55:00Z" NotOnOrAfter="2026-12-05T00:00:00Z">','Valid for five minutes. Again, both clocks have to be right.'),
   H('Assertion','<saml:Audience>https://sp.example</saml:Audience>','Which service it is for. A service must refuse an assertion issued for someone else.'),
   H('Assertion','<ds:SignatureValue>dGhpcyBpcyBub3QgYSByZWFsIHNpZ25hdHVyZQ…</ds:SignatureValue>','The identity provider’s signature. The service must verify it, and must use only the signed part of the document: flaws in how XML signatures were checked have let attackers alter unsigned parts.')])},
 {from:0,to:1,title:'POST to the service',stack:['TCP 443','TLS record','HTTP'],say:'The browser submits the response to the service’s assertion consumer URL.',
  f:tlsRec([HL('Request line','POST /acs HTTP/1.1',''),HL('Host','Host: sp.example',''),HL('Content-Type','Content-Type: application/x-www-form-urlencoded',''),HL('Content-Length','Content-Length: 3412','The real body is a few kilobytes of Base64. It is shortened below.'),['End of headers','0d 0a','blank line','','e'],H('Body','SAMLResponse=PHNhbWxwOlJlc3BvbnNlIHhtbG5zOnNhbWxwPSJ1cm46b2FzaXM…&RelayState=%2Fapp','The service checks the signature, issuer, audience, time window and that the response answers a request it made.')])},
 {from:1,to:0,title:'Signed in',stack:['TCP 443','TLS record','HTTP'],say:'The service trusts the assertion and starts a session. It never saw a password.',
  f:tlsRec([HL('Status line','HTTP/1.1 302 Found',''),HL('Location','Location: /app',''),HL('Set-Cookie','Set-Cookie: sp_session=c2e91d; Secure; HttpOnly','')])}],
 quiz:[
 {q:'In SAML, who verifies the user’s password?',a:['The identity provider','The service provider','The browser','Both providers'],why:'The service only sees a signed assertion.'},
 {q:'Which check stops an assertion issued for one service being replayed to another?',a:['The audience restriction','The RelayState value','The NameID','The cookie'],why:'A service must reject assertions whose audience is not itself.'}]},

{id:'passkey',name:'Passkeys',proto:'HTTPS',nodes:['Browser','Website'],icons:['laptop','server'],
 goals:['Follow a passkey sign-in as challenge and signature.','Explain why a passkey cannot be phished.','Say what the website stores in place of a password.'],
 intro:'A <strong>passkey</strong> (WebAuthn) replaces the password with a key pair. The private key stays on the user’s device; the website holds only the public key. Signing in means signing a fresh challenge. All of it is inside HTTPS.',
 steps:[
 {from:0,to:1,title:'Begin sign-in',stack:['TCP 443','TLS record','HTTP'],say:'The user picks “Sign in with a passkey”.',
  f:tlsRec([HL('Request line','POST /login/begin HTTP/1.1',''),HL('Host','Host: example.com',''),HL('Content-Type','Content-Type: application/json',''),HL('Content-Length','Content-Length: 20',''),['End of headers','0d 0a','blank line','','e'],H('Body','{"username":"alice"}','')])},
 {from:1,to:0,title:'Challenge',stack:['TCP 443','TLS record','HTTP'],say:'The site sends a random challenge and says which credential it expects.',
  f:tlsRec([HL('Status line','HTTP/1.1 200 OK',''),['End of headers','0d 0a','blank line','','e'],
   H('JSON','{"challenge":"mK3vX0q9Zp1yT7uB2sLd4w",','Random and used once, so a recorded answer is worthless later.'),
   H('JSON','"rpId":"example.com",','The site’s identity. The browser will refuse to use this passkey for any other domain.'),
   H('JSON','"allowCredentials":[{"type":"public-key","id":"Xy9aQ2c1"}],"userVerification":"required"}','')])},
 {from:0,to:1,title:'Signed response',stack:['TCP 443','TLS record','HTTP'],say:'The device asks for a fingerprint, face or PIN, then signs. That check happens locally and is never sent.',
  f:tlsRec([HL('Request line','POST /login/finish HTTP/1.1',''),HL('Host','Host: example.com',''),HL('Content-Type','Content-Type: application/json',''),HL('Content-Length','Content-Length: 412','The full body; the long Base64 values are shortened below.'),['End of headers','0d 0a','blank line','','e'],
   H('JSON','{"id":"Xy9aQ2c1",',''),
   H('JSON','"clientDataJSON":{"type":"webauthn.get","challenge":"mK3vX0q9Zp1yT7uB2sLd4w","origin":"https://example.com"},','The browser, not the user, writes the origin. On a look-alike phishing site it would say that site’s name, and the signature would be useless to the real one.'),
   H('JSON','"authenticatorData":"o3mm9u6vuaVeN4wRgDTidR5oL6ufLTCrE9ISVYbOGUdBQAAAAw",','A hash of the site identity, flags saying the user was present and verified, and a signature counter.'),
   H('JSON','"signature":"MEUCIQDx8f1Yw3o2…"}','Made with the private key over the two items above. The site verifies it with the stored public key. A breach of the site’s database leaks nothing an attacker can sign in with.')])},
 {from:1,to:0,title:'Signed in',stack:['TCP 443','TLS record','HTTP'],say:'The signature checks out.',
  f:tlsRec([HL('Status line','HTTP/1.1 200 OK',''),HL('Set-Cookie','Set-Cookie: session=4be7a0; Secure; HttpOnly; SameSite=Lax','After sign-in, the session cookie is what needs protecting.'),['End of headers','0d 0a','blank line','','e']])}],
 quiz:[
 {q:'Why can a passkey not be given to a phishing site?',a:['The browser binds the signature to the real site’s origin','The user memorizes it','It is sent encrypted','It expires every minute'],why:'There is nothing to type, and a signature made for the wrong origin fails verification.'},
 {q:'What does a website store for a passkey account?',a:['A public key','A password hash','The user’s fingerprint','A shared secret'],why:'The private key and the biometric check never leave the user’s device.'}]}
);

var PH_EXTRA={fixmtu:[['The fault','A full-size packet vanishes',3],['After the fix','The router can say “too big”',3]],
 fixport:[['Port 8080','An immediate answer',2],['Port 3389','No answer at all',3]],
 fixgw:[['The gateway','Three unanswered requests',3],['A neighbor','An instant reply',2]],
 fixdns:[['By name','Three queries, no answer',3],['By address','Ping works',2]],
 fixdhcp:[['Asking for an address','Three Discovers, no Offer',3],['Falling back','A self-assigned address',2]],
 tacacs:[['Authentication','Is this user who they claim?',4],['Authorization','May they run this command?',2]],
 oauth:[['To the provider','A redirect describing the request',2],['Back with a code','Short-lived and single-use',2],['Code for tokens','Server to server',2],['Session','An ordinary cookie',1]],
 saml:[['Request','Sent to the identity provider',3],['Assertion','A signed statement about the user',2],['Session','The service trusts it',1]]};

var DIAG={
 fixgw:[['Evidence','ARP requests for 192.168.1.254 go unanswered three times, while ARP for the file server is answered in a millisecond.'],['Cause','The PC’s default gateway is set to 192.168.1.254. The router is at 192.168.1.1.'],['Fix','Correct the gateway: the DHCP scope’s router option, or the PC’s static settings.'],['Also check','If the address had been right, the next suspects would be the router itself or its switch port.']],
 fixdns:[['Evidence','Three identical DNS queries with no response; a ping to an internet address succeeds.'],['Cause','The configured DNS server is not answering: it is down, its address is wrong, or UDP 53 to it is blocked.'],['Fix','Restore the server or point clients at a working resolver, then correct the DHCP option so it stays fixed.'],['Also check','“nslookup example.com” against a second server separates a dead resolver from a wider block on port 53.']],
 fixdhcp:[['Evidence','Three Discovers with growing gaps and no Offer, then ARP for an address in 169.254.0.0/16.'],['Cause','No DHCP server heard the request. Common reasons: the server or its service is down, the address pool is exhausted, the port is in the wrong VLAN, or the VLAN has no relay to the server.'],['Fix','Find which applies: check the server and its free addresses, the switch port’s VLAN, and the relay (helper) address on that VLAN’s gateway.'],['Also check','DHCP snooping drops Offers arriving on an untrusted port, which looks identical from the client.']],
 fixport:[['Evidence','Port 8080: SYN answered at once by RST, ACK. Port 3389: three SYNs, no reply.'],['Cause','8080 is closed: the server is reachable but the web console service is not running or listens elsewhere. 3389 is filtered: a firewall is dropping the packets without answering.'],['Fix','Start or reconfigure the console service. For remote desktop, add or correct the firewall rule, on the host or on the network.'],['Also check','The reset on 8080 proves the server is up, which rules out “host down” as the reason for the silence on 3389.']],
 fixmtu:[['Evidence','A 1500-byte packet with Don’t Fragment set is retransmitted with nothing coming back. After the fix, the router answers with ICMP type 3 code 4 and a next-hop MTU of 1492.'],['Cause','The new provider link is PPPoE, which carries 1492 bytes. A firewall rule was dropping all ICMP, including the message that tells senders to use smaller packets.'],['Fix','Allow ICMP “fragmentation needed” (type 3, code 4) through the firewall, or clamp the TCP MSS on the router, or both.'],['Also check','“ping -f -l 1472” (Windows) or “ping -M do -s 1472” (Linux) finds the largest size that passes.']],
 fixcert:[['Evidence','The handshake reaches the certificate, then the client ends it with a fatal alert. The certificate’s “not after” date is 30 November 2026.'],['Cause','The server’s certificate expired.'],['Fix','Renew and install the certificate. Then automate renewal and add monitoring that warns weeks ahead.'],['Also check','If only one PC is affected, look at that PC’s clock. A wrong date makes valid certificates look expired or not yet valid.']],
 fixospf:[['Evidence','Router A’s Hellos carry a hello interval of 10 and dead interval of 40. Router B’s carry 30 and 120. Neither ever lists the other as a neighbor.'],['Cause','Mismatched timers. Each router discards Hellos whose intervals differ from its own.'],['Fix','Set the same hello and dead intervals on both ends of the link.'],['Also check','Area ID, subnet mask, authentication and MTU mismatches produce the same symptom at different stages.']]
};

Object.assign(OV,{
 fixgw:['Scenario: wrong default gateway','Data link (Layer 2) and network (Layer 3)','None','Ethernet','ARP requests and replies','Tools: arp -a, ipconfig, ip route',[2,3]],
 fixdns:['Scenario: DNS server not answering','Application (Layer 7)','53','UDP','DNS queries','Tools: nslookup, dig, ping',[7]],
 fixdhcp:['Scenario: no DHCP offer','Application (Layer 7)','67, 68','UDP','DHCP, then ARP','RFC 3927 (link-local addresses)',[7]],
 fixport:['Scenario: closed and filtered ports','Transport (Layer 4)','8080, 3389','TCP','SYN and RST segments','Tools: telnet, Test-NetConnection, nc',[4]],
 fixmtu:['Scenario: MTU black hole','Network (Layer 3)','None','IP, with ICMP','Full-size packets and an ICMP error','RFC 1191 (path MTU discovery)',[3]],
 fixcert:['Scenario: expired certificate','Between transport and application (Layer 6)','443','TCP','TLS handshake ending in an alert','RFC 9846; tools: browser details, openssl s_client',[6]],
 fixospf:['Scenario: OSPF timer mismatch','Network (Layer 3)','None (IP protocol 89)','IP','OSPF Hello packets','RFC 2328; tools: show ip ospf interface',[3]],
 tacacs:['Terminal Access Controller Access-Control System Plus','Application (Layer 7)','49','TCP','Binary, 12-byte header, body obfuscated','RFC 8907; TLS transport is RFC 9887',[7]],
 oauth:['OAuth 2.0 with OpenID Connect','Application (Layer 7)','443','TCP with TLS','HTTP redirects, form posts and JSON','RFC 6749, RFC 7636 (PKCE), OpenID Connect Core',[7]],
 saml:['Security Assertion Markup Language 2.0','Application (Layer 7)','443','TCP with TLS','Signed XML carried in HTTP','OASIS SAML 2.0',[7]],
 passkey:['Passkeys (WebAuthn and FIDO2)','Application (Layer 7)','443','TCP with TLS','JSON challenge and signed response','W3C Web Authentication',[7]]
});
OV.tls[5]='RFC 9846 (replaces RFC 8446)'; OV.https[5]='RFC 9110, RFC 9846 (TLS 1.3)'; OV.downgrade[5]='Defense: RFC 9846 section 4.1.3';
Object.assign(WRAP,{fixdns:{l4:'udp',port:53},fixcert:{l4:'tcp',port:443},tacacs:{l4:'tcp',port:49,lan:true},oauth:{l4:'tcp',port:443},saml:{l4:'tcp',port:443},passkey:{l4:'tcp',port:443}});
Object.assign(ADDR,{fixdns:[PCI,'c0 a8 01 35',WEB],fixport:[PCI,'c0 a8 01 14'],fixmtu:[PCI,RTI,WEB],fixcert:[PCI,WEB],fixospf:['0a 00 0c 01','0a 00 0c 02'],
 tacacs:['c0 a8 0a 01','c0 a8 0a 0a'],oauth:[PCI,'cb 00 71 14','cb 00 71 28'],saml:[PCI,'cb 00 71 14','cb 00 71 28'],passkey:[PCI,WEB]});
BY0('fixport').noCloud=true;
Object.assign(CERT,{fixgw:[[],[5],''],fixdns:[[],[5],''],fixdhcp:[[],[5],''],fixport:[[],[5],''],fixmtu:[[],[5],''],fixcert:[[1],[5],''],fixospf:[[],[5],''],
 tacacs:[[4],[4],''],oauth:[[4],[],''],saml:[[4],[],''],passkey:[[4],[],'']});
Object.assign(WSF,{fixgw:'arp',fixdns:'dns || icmp',fixdhcp:'dhcp || arp',fixport:'tcp.flags.syn == 1 || tcp.flags.reset == 1',fixmtu:'icmp.type == 3 && icmp.code == 4',fixcert:'tls.alert_message',fixospf:'ospf.msg == 1',
 tacacs:'tacplus',oauth:'tls && tcp.port == 443',saml:'tls && tcp.port == 443',passkey:'tls && tcp.port == 443'});
GLOSSARY=GLOSSARY.concat([
 ['Access token','In OAuth, the credential an app presents to an API on the user’s behalf.'],
 ['APIPA','Automatic private addressing. The 169.254.0.0/16 address a host gives itself when DHCP fails.'],
 ['Assertion','In SAML, the signed statement an identity provider makes about a user.'],
 ['Closed port','A port with no service listening. The host answers a connection attempt with a TCP reset.'],
 ['Filtered port','A port whose traffic a firewall drops silently, so connection attempts time out.'],
 ['ID token','In OpenID Connect, a signed token stating who the user is.'],
 ['Identity provider','The system that authenticates users and vouches for them to other services.'],
 ['MSS clamping','A router rewriting the TCP maximum segment size so packets fit a smaller link.'],
 ['Passkey','A key pair used in place of a password. The private key stays on the user’s device.'],
 ['Path MTU discovery','Finding the largest packet a route will carry, using ICMP “fragmentation needed” messages.'],
 ['PKCE','Proof Key for Code Exchange. Ties an OAuth authorization code to the app that requested it.'],
 ['TACACS+','A protocol for controlling administrator access to network devices, with per-command authorization.']
]).sort(function(a,b){return a[0].toLowerCase()<b[0].toLowerCase()?-1:1;});
(function(){var net=null,atk=-1;GROUPS.forEach(function(g,i){if(g.id==='net')net=g;if(g.id==='atk')atk=i;});
 net.name='Access & identity';net.blurb='Proving who you are, signing in across services, and tunnelling between networks.';net.ids=net.ids.concat(['tacacs','oauth','saml','passkey']);
 GROUPS.splice(atk,0,{id:'fix',name:'Troubleshooting',blurb:'Something is broken. Read the capture, decide what, then open the diagnosis.',ids:['fixgw','fixdns','fixdhcp','fixport','fixmtu','fixcert','fixospf']});})();
