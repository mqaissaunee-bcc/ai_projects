// ---------- more protocols, more troubleshooting, comparison tables ----------
function AH(s){return s.split('').map(function(c){return hx(c.charCodeAt(0),1);}).join(' ');}
function clone(x){return JSON.parse(JSON.stringify(x));}
function swapv(f,from,to){f.forEach(function(x){if(x[1].indexOf(from)>=0){x[1]=x[1].split(from).join(to);if(x[2]===ipt(from))x[2]=ipt(to);}});return f;}
function ip6u(plen,src,stxt,dst,dtxt,hop,dwhy){return L('IPv6',[
  ['Version, traffic class, flow label','60 00 00 00','version 6',''],
  ['Payload length',hx(plen,2),plen+' bytes','The UDP header plus the DHCPv6 message.'],
  ['Next header','11','17 = UDP',''],
  ['Hop limit',hop,String(num(hop)),''],
  ['Source address',src,stxt,''],
  ['Destination address',dst,dtxt,dwhy||'']]);}
var V6ADDR='20 01 0d b8 00 10 00 00 00 00 00 00 00 00 1f 4a', V6DNS='20 01 0d b8 00 10 00 00 00 00 00 00 00 00 00 53', DHCP6ALL='ff 02 00 00 00 00 00 00 00 00 00 00 00 01 00 02';
var D6CID=['Option 1: client identifier','00 01 00 0a 00 03 00 01 '+PCM,'DUID built from the MAC address','A DUID identifies the device, not the interface, and stays the same across networks. Servers key leases on it.'];
var D6SID=['Option 2: server identifier','00 02 00 0a 00 03 00 01 '+RTM,'the server’s DUID','Names which server the client is talking to. There may be several.'];
function d6(type,ttxt,opts,c2s){var n=4;opts.forEach(function(o){n+=blen(o[1]);});
  return (c2s?ip6u(n+8,LL_PC,'fe80::3e22:fbff:fe4a:9107',DHCP6ALL,'ff02::1:2 (all DHCP servers and relays)','01','IPv6 has no broadcast. DHCPv6 clients send to this multicast group instead.')
             :ip6u(n+8,LL_RT,'fe80::9e53:22ff:fe0e:a410',LL_PC,'fe80::3e22:fbff:fe4a:9107','40'))
   .concat(c2s?udp('02 22','02 23',hx(n+8,2),'546 = DHCPv6 client','547 = DHCPv6 server'):udp('02 23','02 22',hx(n+8,2)))
   .concat([['Message type',type,ttxt,''],['Transaction ID','5c 8a 21','0x5c8a21','Three bytes, chosen by the client.']],opts);}
var D6IA_EMPTY=['Option 3: IA_NA','00 03 00 0c 00 00 00 01 00 00 00 00 00 00 00 00','identity association 1, no address yet','“I want one ordinary (non-temporary) address.”'];
function d6ia(){return [['Option 3: IA_NA','00 03 00 28 00 00 00 01 00 00 a8 c0 00 01 0e 00','renew after 12 hours, rebind after 19.2 hours','The container for the address that follows.'],
  ['Option 5: address','00 05 00 18 '+V6ADDR,'2001:db8:10::1f4a','The address being offered.'],
  ['Address lifetimes','00 01 51 80 00 02 a3 00','preferred 1 day, valid 2 days','']];}
var D6DNS=['Option 23: DNS servers','00 17 00 10 '+V6DNS,'2001:db8:10::53','Unauthenticated, like its IPv4 counterpart. Whoever answers first decides which resolver the client uses.'];
var D6ORO=['Option 6: option request','00 06 00 02 00 17','please include DNS servers',''];
var D6W=function(c2s){return c2s?{l2:true,lan:true,et:['86 dd','IPv6'],smac:PCM,dmac:'33 33 00 01 00 02',dmacWhy:'The multicast MAC for ff02::1:2: 33:33 plus the last four bytes of the address.'}:{l2:true,lan:true,et:['86 dd','IPv6'],smac:RTM,dmac:PCM};};

function mh(id,flags,ftxt,fwhy,qd,an){return [['Transaction ID',id,'0x'+id.replace(' ',''),id==='00 00'?'Always zero in multicast DNS. Answers are matched by name instead.':'Matches the reply to the query.'],
  ['Flags',flags,ftxt,fwhy||''],['Questions','00 0'+qd,String(qd),''],['Answer RRs','00 0'+an,String(an),''],['Authority RRs','00 00','0',''],['Additional RRs','00 00','0','']];}
var MN_PRN='07 '+AH('printer')+' 05 '+AH('local')+' 00', MN_FS='08 '+AH('fileserv')+' 00';

function rattr(name,t,val,txt,why){return [name,hx(t,1)+' '+hx(blen(val)+2,1)+' '+val,txt,why||''];}
function racct(code,ctxt,id,auth,atxt,awhy,attrs){var n=20;attrs.forEach(function(a){n+=blen(a[1]);});
  return [['Code',code,ctxt,''],['Identifier',hx(id,1),String(id),'Matches each response to its request.'],['Length',hx(n,2),n+' bytes',''],['Authenticator',auth+' +12',atxt,awhy||'']].concat(attrs);}
function acctBase(status,stxt,swhy){return [rattr('Acct-Status-Type',40,'00 00 00 0'+status,stxt,swhy),
  rattr('Acct-Session-Id',44,AH('0000004f'),'“0000004f”','Ties the Start, the updates and the Stop for one session together.'),
  rattr('User-Name',1,AH('alice'),'alice','Readable by anyone on the path: RADIUS hides only passwords.'),
  rattr('NAS-IP-Address',4,'c0 a8 0a 01','192.168.10.1','Which switch.'),
  rattr('NAS-Port',5,'00 00 00 0c','12','Which port on it.'),
  rattr('Framed-IP-Address',8,'c0 a8 14 32','192.168.20.50','The address the user’s device is using.'),
  rattr('Calling-Station-Id',31,AH('3C-22-FB-4A-91-07'),'3C-22-FB-4A-91-07','The device’s MAC address.')];}
var RA_OK=function(id){return racct('05','5 = Accounting-Response',id,'9d 41 c7 02','hash of the reply and the shared secret','Proves the server holds the shared secret. If no response arrives, the switch retransmits, so a record is not lost with one dropped packet.',[]);};

function ipfix(seq,sets){var n=16;sets.forEach(function(f){n+=blen(f[1]);});
  return [['Version','00 0a','10 = IPFIX','NetFlow version 9 uses the same idea with a slightly different header.'],['Message length',hx(n,2),n+' bytes',''],
   ['Export time',hx(1795655220+seq*30,4),'2026-11-26 01:0'+(seq?'8:00':'7:00')+' UTC','Again, only useful if the exporter’s clock is right.'],
   ['Sequence number',hx(seq,4),String(seq),'Counts data records sent so far. A gap tells the collector that records were lost: this is UDP.'],
   ['Observation domain','00 00 00 01','1','']].concat(sets);}
function ie(name,id,len){return ['Field: '+name,hx(id,2)+' '+hx(len,2),'element '+id+', '+len+' byte'+(len>1?'s':''),''];}
function flowRec(n,src,dst,sp,dp,proto,ptxt,oct,pk,t0,t1,why){return [
  ['Flow '+n+': addresses',src+' '+dst,ipt(src)+' → '+ipt(dst),why||''],
  ['Flow '+n+': ports',hx(sp,2)+' '+hx(dp,2),sp+' → '+dp,''],
  ['Flow '+n+': protocol',proto,ptxt,''],
  ['Flow '+n+': bytes','00 00 00 00 '+hx(oct,4),oct.toLocaleString('en-US')+' bytes',''],
  ['Flow '+n+': packets','00 00 00 00 '+hx(pk,4),pk.toLocaleString('en-US')+' packets',''],
  ['Flow '+n+': start, end',hx(t0,4)+' '+hx(t1,4),(t1-t0)+' seconds long','']];}

function mqp(first,ftxt,fwhy,body){var n=0;body.forEach(function(f){n+=blen(f[1]);});
  return [['Packet type + flags',first,ftxt,fwhy||''],['Remaining length',hx(n,1),n+' bytes','How much follows. Values over 127 spill into more bytes.']].concat(body);}
function mstr(name,s,why){return [name,hx(s.length,2)+' '+AH(s),'“'+s+'”',why||''];}

var CAM='00 1b 21 77 c0 9e', RA_M='00 00 5e 00 01 0a', FWB_M='00 1b 21 f0 0b 01', SRV_M='02 00 5e 10 00 02';
function synIn(){return tcpP(true,'c7 3a','01 bb','51002','443 (HTTPS)','3a 1f 9c 00','client ISN','00 00 00 00','0','a0 02','40-byte header, SYN','',TCP_SYN_OPTS);}
function synAck(){return tcpP(false,'01 bb','c7 3a','443','51002','8e 44 d2 10','server ISN','3a 1f 9c 01','client ISN + 1','a0 12','40-byte header, SYN + ACK','',TCP_SYN_OPTS);}
var ASYM_IN={l3:'06',lan:true,ipfrom:0,ttl:63,smac:RA_M,dmac:SRV_M}, ASYM_OUT_B={l3:'06',lan:true,ipto:0,smac:SRV_M,dmac:FWB_M,dmacWhy:'Firewall B: the server’s default gateway. The request did not arrive from here.'}, ASYM_OUT_A={l3:'06',lan:true,ipto:0,smac:SRV_M,dmac:RA_M,dmacWhy:'Router A: the same device the request came in through.'};
function krbReq(){var f=clone(BY0('krb').steps[0].f);f.forEach(function(x){if(x[0]==='Encrypted timestamp'){x[2]='the PC’s idea of the time, encrypted';}});return f;}
function ntpPkt(mode,strat,stxt,org,otxt,rx,rtxt,tx,ttxt,twhy){return [['Leap, version, mode',mode,mode==='23'?'no warning, version 4, mode 3 (client)':'no warning, version 4, mode 4 (server)',''],
  ['Stratum',strat,stxt,''],['Poll interval','06','64 seconds',''],['Precision','ec','2^-20 seconds',''],
  ['Root delay + dispersion',strat==='00'?'00 00 00 00 00 00 00 00':'00 00 02 4a 00 00 05 1e',strat==='00'?'zero in a client request':'about 9 ms and 20 ms',''],
  ['Reference ID',strat==='00'?'00 00 00 00':'c0 00 02 7b',strat==='00'?'none':'192.0.2.123',''],
  ['Reference timestamp',strat==='00'?'00 00 00 00 00 00 00 00':ntpTs(1796116200,'00 00 00 00'),strat==='00'?'zero':'last synchronized 09:10:00',''],
  ['Origin timestamp',org,otxt,''],['Receive timestamp',rx,rtxt,''],['Transmit timestamp',tx,ttxt,twhy||'']];}

P.push(
{id:'dhcpv6',name:'DHCPv6',proto:'DHCPv6',nodes:['PC','Router'],icons:['pc','router'],
 goals:['Follow the four DHCPv6 messages and match them to DHCP for IPv4.','Explain what a DUID and an identity association are.','Name the control that blocks a rogue DHCPv6 server.'],
 intro:'<strong>DHCPv6</strong> hands out IPv6 addresses and settings when a network wants central control instead of, or as well as, self-configured addresses. The four messages mirror IPv4: Solicit, Advertise, Request, Reply.',
 steps:[
 {from:0,to:1,title:'Solicit',stack:['IPv6','UDP 546 → 547','DHCPv6'],w:D6W(true),say:'A Router Advertisement had its “managed” flag set, telling the PC to ask a DHCPv6 server for an address. It multicasts a Solicit from its link-local address.',
  f:d6('01','1 = Solicit',[D6CID,['Option 8: elapsed time','00 08 00 02 00 00','0: this is the first try',''],D6IA_EMPTY,D6ORO],true)},
 {from:1,to:0,title:'Advertise',stack:['IPv6','UDP 547 → 546','DHCPv6'],w:D6W(false),say:'A server offers an address and a DNS server. Notice what is missing compared with IPv4: no default gateway. In IPv6 the gateway always comes from the Router Advertisement.',
  f:d6('02','2 = Advertise',[D6CID,D6SID].concat(d6ia(),[D6DNS]),false)},
 {from:0,to:1,title:'Request',stack:['IPv6','UDP 546 → 547','DHCPv6'],w:D6W(true),say:'The PC accepts by naming the server it chose. It still multicasts, so other servers learn they were not picked.',
  f:d6('03','3 = Request',[D6CID,D6SID,['Option 8: elapsed time','00 08 00 02 00 00','0','']].concat(d6ia(),[D6ORO]),true)},
 {from:1,to:0,title:'Reply',stack:['IPv6','UDP 547 → 546','DHCPv6'],w:D6W(false),say:'The server confirms. The PC checks that nobody else is using the address (duplicate address detection) and then configures it.',
  f:d6('07','7 = Reply',[D6CID,D6SID].concat(d6ia(),[['Option 23: DNS servers','00 17 00 10 '+V6DNS,'2001:db8:10::53','Many operating systems send Solicits by default even on networks that only use IPv4. If nothing legitimate answers, a rogue device can, and its DNS server will be preferred. Switches defend with DHCPv6 Guard and RA Guard, which are worth enabling whether or not IPv6 is deployed.']]),false)}],
 quiz:[
 {q:'Which setting does a DHCPv6 server NOT provide?',a:['The default gateway','The DNS server','The IPv6 address','Address lifetimes'],why:'IPv6 hosts learn their default gateway from Router Advertisements, never from DHCPv6.'},
 {q:'Why enable DHCPv6 Guard on a network that only uses IPv4?',a:['Hosts still ask for DHCPv6, so a rogue server could answer','It speeds up IPv4 DHCP','IPv6 is required for DNS','It encrypts DHCP'],why:'Most operating systems have IPv6 on by default and will accept an answer from whoever responds.'}]},

{id:'mdns',name:'mDNS and LLMNR',proto:'mDNS',nodes:['Laptop','Printer','File server'],icons:['laptop','server','server'],
 goals:['Explain how devices resolve names on a LAN with no DNS server.','Tell mDNS from LLMNR in a capture by port and address.','Explain why hardened Windows networks turn LLMNR off.'],
 intro:'<strong>Multicast name resolution</strong> lets devices find each other by name with no DNS server: the question goes to everyone on the LAN, and whoever owns the name answers. mDNS (Apple, Linux, printers, casting) and LLMNR (Windows) do the same job in slightly different ways.',
 steps:[
 {from:0,to:1,title:'mDNS query: printer.local',stack:['UDP 5353','mDNS'],w:{l4:'udp',sp:'14 e9',dp:'14 e9',lan:true,dst:'e0 00 00 fb',dmac:'01 00 5e 00 00 fb',dmacWhy:'The multicast MAC for 224.0.0.251. Every device on the LAN that speaks mDNS receives this.',ttl:255},
  say:'The laptop wants to print. Names ending in .local are never sent to a DNS server: the question goes to the mDNS group, 224.0.0.251, on port 5353.',
  f:mh('00 00','00 00','standard query','',1,0).concat([['Query name',MN_PRN,'printer.local.','The same label format as ordinary DNS.'],['Query type','00 01','A (IPv4 address)',''],['Query class','00 01','IN; top bit clear = answer by multicast','']])},
 {from:1,to:0,title:'mDNS response: 192.168.1.60',stack:['UDP 5353','mDNS'],w:{l4:'udp',sp:'14 e9',dp:'14 e9',lan:true,dst:'e0 00 00 fb',dmac:'01 00 5e 00 00 fb',ttl:255},
  say:'The printer answers, also by multicast, so every other device can cache the answer too.',
  f:mh('00 00','84 00','response, authoritative','Each device is the authority for its own name.',0,1).concat([['Name',MN_PRN,'printer.local.',''],['Type','00 01','A',''],['Class','80 01','IN, cache-flush bit set','The top bit tells listeners to replace any older record for this name.'],['TTL','00 00 00 78','120 seconds',''],['Data length','00 04','4',''],['Address','c0 a8 01 3c','192.168.1.60','Nothing proves this answer came from the real printer. On an untrusted network any device can claim any .local name.']])},
 {from:0,to:2,proto:'LLMNR',title:'LLMNR query: fileserv',stack:['UDP 5355','LLMNR'],w:{l4:'udp',sp:'c9 a1',dp:'14 eb',lan:true,dst:'e0 00 00 fc',dmac:'01 00 5e 00 00 fc',dmacWhy:'The multicast MAC for 224.0.0.252, the LLMNR group.',ttl:1},
  say:'On a Windows PC, a short name that DNS could not resolve (a typing mistake is enough) is asked of the whole LAN by LLMNR: 224.0.0.252, port 5355.',
  f:mh('7b 31','00 00','standard query','',1,0).concat([['Query name',MN_FS,'fileserv','A single label with no domain: the kind of name DNS often cannot answer.'],['Query type','00 01','A (IPv4 address)',''],['Query class','00 01','IN','']])},
 {from:2,to:0,proto:'LLMNR',title:'LLMNR response: 192.168.1.77',stack:['UDP 5355','LLMNR'],w:{l4:'udp',sp:'14 eb',dp:'c9 a1',lan:true},
  say:'The machine with that name replies directly. The laptop believes the first answer it gets and connects, usually offering to log on.',
  f:mh('7b 31','80 00','response','',1,1).concat([['Query name',MN_FS,'fileserv',''],['Query type','00 01','A',''],['Query class','00 01','IN',''],['Answer name',MN_FS,'fileserv',''],['Type, class','00 01 00 01','A, IN',''],['TTL','00 00 00 1e','30 seconds',''],['Data length','00 04','4',''],
   ['Address','c0 a8 01 4d','192.168.1.77','Unauthenticated. Because the asker then tries to sign in to whoever answered, a false answer can collect a user’s logon exchange. The standard hardening is to disable LLMNR and NetBIOS name service by policy, rely on DNS, and require SMB signing.']])}],
 quiz:[
 {q:'A capture shows UDP port 5353 to 224.0.0.251. What is it?',a:['Multicast DNS','LLMNR','DHCP','NetBIOS name service'],why:'mDNS uses 5353 and 224.0.0.251. LLMNR uses 5355 and 224.0.0.252.'},
 {q:'Why do security baselines disable LLMNR on domain PCs?',a:['Any device on the LAN can answer, and the PC will try to sign in to it','It slows down DNS','It uses too much bandwidth','It conflicts with DHCP'],why:'Answers are unauthenticated, so a mistyped name can send a logon attempt to the wrong machine.'}]},

{id:'dot',name:'DNS over TLS',proto:'TLSv1.3',nodes:['PC','Resolver'],icons:['pc','server'],
 goals:['Describe how DNS over TLS carries queries.','Compare it with DNS over HTTPS.','Explain the difference between strict and opportunistic modes.'],
 intro:'<strong>DNS over TLS</strong> (DoT) wraps ordinary DNS messages in a TLS connection on its own port, 853. It hides lookups from the network path, like DNS over HTTPS, but is easy for a network to recognize.',
 steps:[
 {from:0,to:1,title:'Client Hello',stack:['TCP 853','TLS record','Handshake'],say:'After a TCP handshake to port 853, a normal TLS 1.3 handshake starts. The port number alone tells an observer this is encrypted DNS.',f:CH_SHORT('dns.example')},
 {from:1,to:0,title:'Server Hello + certificate',stack:['TCP 853','TLS record','Handshake'],say:'The resolver replies and proves its identity.',
  f:[['ServerHello record','16 03 03 00 7a 02 00 00 76 +118','TLS 1.3, cipher and key share',''],['Encrypted handshake record','17 03 03 03 bb +955','certificate, signature, Finished','In strict mode the client checks this certificate against the resolver name it was configured with. In opportunistic mode it accepts anything, or even falls back to plain DNS, which protects against passive listeners only.']]},
 {from:0,to:1,title:'Finished',stack:['TCP 853','TLS record'],say:'The handshake completes after one round trip.',f:[['Encrypted record','17 03 03 00 35 +53','client Finished','']]},
 {from:0,to:1,proto:'DNS',title:'Query (encrypted): example.com A',stack:['TCP 853','TLS record','DNS'],say:'The familiar 29-byte question, with a two-byte length in front, inside a TLS record. Switch to the Decrypted view to read it.',
  f:tlsRec([['Length prefix','00 1d','29 bytes','DNS over a stream has no packet boundaries, so each message is preceded by its length, exactly as in DNS over TCP.','e']].concat(dnsHdr('4a 1c','01 00','standard query, recursion desired','','00','00').concat(qname('00 01','A (IPv4 address)')).map(E)))},
 {from:1,to:0,proto:'DNS',title:'Answer (encrypted): 192.0.2.10',stack:['TCP 853','TLS record','DNS'],say:'The answer returns on the same connection, which stays open for later queries.',
  f:tlsRec([['Length prefix','00 2d','45 bytes','','e']].concat(dnsHdr('4a 1c','81 80','response, recursion available','','01','00').concat(qname('00 01','A'),[RRH('00 01','A record','00 00 01 2c','00 04','TTL 300 s, 4 bytes'),['Address','c0 00 02 0a','192.0.2.10','Hidden from the local network. As with DoH, the resolver itself still sees every name, and TLS does not prove the answer is true: that is DNSSEC’s job.']]).map(E)))}],
 quiz:[
 {q:'Which port does DNS over TLS use?',a:['853','443','53','5353'],why:'A dedicated port makes DoT easy to identify, allow or block. DoH hides among other HTTPS on 443.'},
 {q:'What does opportunistic DNS over TLS fail to protect against?',a:['An active attacker who impersonates the resolver or blocks port 853','A passive listener on the Wi-Fi','Someone reading old captures','Nothing: it is as strong as strict mode'],why:'Without certificate validation, and with fallback to cleartext, only passive eavesdropping is prevented.'}]},

{id:'radacct',name:'RADIUS accounting',proto:'RADIUS',nodes:['Switch','RADIUS server'],icons:['switch','server'],
 goals:['Name the three accounting record types and when each is sent.','Read session time and byte counters from a Stop record.','Explain how accounting supports investigations.'],
 intro:'<strong>RADIUS accounting</strong> is the third “A” of AAA. After 802.1X lets a user on, the switch tells the server when the session starts, how it is going, and when it ends. Those records answer “who had this address at that time?”',
 steps:[
 {from:0,to:1,title:'Accounting-Request (Start)',stack:['UDP 1813','RADIUS'],say:'A user has just authenticated on port 12. The switch opens an accounting session.',
  f:racct('04','4 = Accounting-Request',21,'6f 0c 5d e1','hash of the packet and the shared secret','Unlike an Access-Request, this value is computed over the whole packet, so the server can detect changes. The attributes themselves are still readable.',acctBase(1,'1 = Start','Start, Interim-Update (3) and Stop (2) bracket one session.'))},
 {from:1,to:0,title:'Accounting-Response',stack:['UDP 1813','RADIUS'],say:'The server has stored the record.',f:RA_OK(21)},
 {from:0,to:1,t:600,title:'Accounting-Request (Interim-Update)',stack:['UDP 1813','RADIUS'],say:'Ten minutes in, a progress report. If the switch later loses power, the server still knows the session existed and roughly how long it ran.',
  f:racct('04','4 = Accounting-Request',22,'b2 71 08 4a','hash of the packet and the shared secret','',acctBase(3,'3 = Interim-Update','').concat([rattr('Acct-Session-Time',46,'00 00 02 58','600 seconds',''),rattr('Acct-Input-Octets',42,'00 16 a0 a0','1,482,912 bytes received from the user',''),rattr('Acct-Output-Octets',43,'00 96 9f c4','9,871,300 bytes sent to the user','')]))},
 {from:1,to:0,title:'Accounting-Response',stack:['UDP 1813','RADIUS'],say:'Acknowledged.',f:RA_OK(22)},
 {from:0,to:1,t:3725,title:'Accounting-Request (Stop)',stack:['UDP 1813','RADIUS'],say:'The user unplugs. The Stop record closes the session with final totals and a reason.',
  f:racct('04','4 = Accounting-Request',23,'0e c8 3b 97','hash of the packet and the shared secret','',acctBase(2,'2 = Stop','').concat([rattr('Acct-Session-Time',46,'00 00 0e 8d','3,725 seconds (about 62 minutes)',''),rattr('Acct-Input-Octets',42,'00 4e 20 00','5,120,000 bytes',''),rattr('Acct-Output-Octets',43,'02 dc 6c 00','48,000,000 bytes','Unusual volumes stand out when these are reviewed or fed to a SIEM.'),rattr('Acct-Terminate-Cause',49,'00 00 00 01','1 = User-Request','Other values include lost carrier, idle timeout and admin reset.')]))},
 {from:1,to:0,title:'Accounting-Response',stack:['UDP 1813','RADIUS'],say:'The session is closed in the server’s records: user, device MAC, IP address, switch port, start and end. That is the trail an investigator follows from an IP address in a log back to a person.',f:RA_OK(23)}],
 quiz:[
 {q:'Which RADIUS accounting record carries the final byte counts and the reason a session ended?',a:['Stop','Start','Interim-Update','Access-Accept'],why:'The Stop record closes the session with totals and Acct-Terminate-Cause.'},
 {q:'An alert names an internal IP address at 02:14. Which records tie it to a user?',a:['RADIUS accounting (with DHCP logs)','The ARP cache of the firewall','BGP updates','The certificate store'],why:'Accounting links user name, MAC address, IP address, switch port and time.'}]},

{id:'netflow',name:'NetFlow / IPFIX',proto:'IPFIX',nodes:['Router','Collector'],icons:['router','server'],
 goals:['Explain what a flow record is and what it leaves out.','Read a template and the data records that follow it.','Give two security uses of flow data.'],
 intro:'<strong>Flow export</strong> is traffic metadata: who talked to whom, on which ports, for how long and how much, with none of the content. Routers summarize conversations and send the records to a collector. IPFIX is the standard form; NetFlow version 9 is its near-identical ancestor.',
 steps:[
 {from:0,to:1,title:'Template',stack:['UDP 4739','IPFIX'],say:'First the router describes its record layout. Without the template the data that follows is just bytes.',
  f:ipfix(0,[['Set header','00 02 00 2c','set 2 = templates, 44 bytes',''],['Template header','01 00 00 09','template 256, 9 fields','Data sets refer back to this number.'],
   ie('source IPv4 address',8,4),ie('destination IPv4 address',12,4),ie('source port',7,2),ie('destination port',11,2),ie('protocol',4,1),ie('byte count',1,8),ie('packet count',2,8),ie('flow start (seconds)',150,4),ie('flow end (seconds)',151,4)])},
 {from:0,to:1,t:1,title:'Two flow records',stack:['UDP 4739','IPFIX'],say:'Two finished conversations, 37 bytes each. A web session and a DNS lookup. No payload, no URLs: with HTTPS everywhere, this is often all a network can see anyway.',
  f:ipfix(0,[['Set header','01 00 00 50','set 256 = data for template 256, 80 bytes','']].concat(
   flowRec(1,PCI,WEB,51002,443,'06','6 = TCP',48213,61,1795655100,1795655160,'Five values identify a flow: two addresses, two ports and the protocol.'),
   flowRec(2,PCI,RES,53127,53,'11','17 = UDP',74,1,1795655099,1795655099),[['Padding','00 00','to a 4-byte boundary','']]))},
 {from:0,to:1,t:30,title:'One large flow',stack:['UDP 4739','IPFIX'],say:'A single record that an analyst would want to look at: one internal host, one outside address, hundreds of megabytes outbound, in the middle of the night.',
  f:ipfix(2,[['Set header','01 00 00 2c','data for template 256, 44 bytes','']].concat(
   flowRec(1,'c0 a8 01 5a','c6 33 64 2c',49877,443,'06','6 = TCP',734003200,512044,1795654300,1795655190,'Flow data cannot say what was sent, only that about 700 MB left for an address this host has never contacted before. Baselines and alerts on volume, new destinations and odd hours are built from records like this.'),[['Padding','00 00 00','to a 4-byte boundary','']]))}],
 quiz:[
 {q:'What does a flow record NOT contain?',a:['The content of the conversation','Source and destination addresses','Byte and packet counts','Start and end times'],why:'Flow export is metadata only, which is why it scales to links where full capture is impractical.'},
 {q:'Why must an IPFIX collector receive the template before the data?',a:['Data records carry no field names or lengths of their own','The template contains the encryption key','UDP requires it','Templates carry the router’s password'],why:'A data set only references a template ID. The template says which fields, in which order and how long.'}]},

{id:'mqtt',name:'MQTT',proto:'MQTT',nodes:['Sensor','Dashboard','Broker'],icons:['plc','pc','server'],
 goals:['Describe the publish and subscribe model and the broker’s role.','Read CONNECT, SUBSCRIBE and PUBLISH packets.','List what must be added to make MQTT safe to deploy.'],
 intro:'<strong>MQTT</strong> is the messaging protocol of the Internet of Things. Devices never talk to each other directly: publishers send messages on named topics to a broker, and the broker forwards them to whoever subscribed. It is tiny, and by default it is cleartext.',
 steps:[
 {from:0,to:2,title:'CONNECT',stack:['TCP 1883','MQTT'],say:'A temperature sensor opens a session with the broker and logs in.',
  f:mqp('10','1 = CONNECT','The packet type is the top four bits of the first byte.',[mstr('Protocol name','MQTT'),['Protocol level','04','4 = MQTT 3.1.1',''],['Connect flags','c2','user name, password, clean session',''],['Keep alive','00 3c','60 seconds','The client promises to send something at least this often, so the broker can notice a dead device.'],
   mstr('Client ID','sensor-7'),mstr('User name','sensor'),mstr('Password','s3cret','In the clear on port 1883. Device credentials are often shared across a whole product line, so one capture or one opened device can expose them all. Use MQTT over TLS on port 8883, with per-device credentials or certificates.')])},
 {from:2,to:0,title:'CONNACK',stack:['TCP 1883','MQTT'],say:'Accepted.',f:mqp('20','2 = CONNACK','',[['Acknowledge flags','00','no stored session',''],['Return code','00','0 = accepted','5 would mean not authorized.']])},
 {from:1,to:2,title:'SUBSCRIBE plant/+/temp',stack:['TCP 1883','MQTT'],say:'A dashboard, already connected, asks for the temperature of every production line.',
  f:mqp('82','8 = SUBSCRIBE','',[['Packet identifier','00 01','1',''],mstr('Topic filter','plant/+/temp','+ matches one level. The wildcard # matches everything below a point, and a client allowed to subscribe to # alone sees every message on the broker. Brokers need per-client topic permissions.'),['Requested QoS','00','0 = at most once','']])},
 {from:2,to:1,title:'SUBACK',stack:['TCP 1883','MQTT'],say:'Subscription granted.',f:mqp('90','9 = SUBACK','',[['Packet identifier','00 01','1',''],['Return code','00','granted at QoS 0','']])},
 {from:0,to:2,title:'PUBLISH plant/line1/temp',stack:['TCP 1883','MQTT'],say:'The sensor reports a reading. It has no idea who, if anyone, is listening.',
  f:mqp('30','3 = PUBLISH, QoS 0','',[mstr('Topic','plant/line1/temp'),['Payload','s:21.5','21.5','Nothing in MQTT says who published a message. A client permitted to publish on this topic could report any value, or on a control topic send a command, so write permissions matter as much as read.']])},
 {from:2,to:1,title:'PUBLISH plant/line1/temp',stack:['TCP 1883','MQTT'],say:'The broker forwards the message to each matching subscriber. Brokers reachable from the internet with no login are a recurring finding: keep them on internal networks, require authentication and TLS, and restrict topics per client.',
  f:mqp('30','3 = PUBLISH, QoS 0','',[mstr('Topic','plant/line1/temp'),['Payload','s:21.5','21.5','']])}],
 quiz:[
 {q:'In MQTT, how does a message get from a sensor to a dashboard?',a:['Through the broker, which forwards it to subscribers of the topic','Directly over a connection between the two','By broadcast on the LAN','By email'],why:'Publishers and subscribers only ever talk to the broker.'},
 {q:'Which change protects MQTT credentials in transit?',a:['Running MQTT inside TLS (port 8883)','Using QoS 2','Using a longer client ID','Subscribing with wildcards'],why:'Plain MQTT on 1883 sends user name and password in cleartext.'}]},

{id:'fixdup',name:'Address conflict',proto:'ARP',nodes:['PC','Router','Camera'],icons:['pc','router','camera'],
 goals:['Recognize a duplicate IP address from ARP traffic.','Explain why the symptom comes and goes.','Find the second device and prevent a repeat.'],
 intro:'<strong>The report:</strong> “My connection drops for a few seconds every couple of minutes, and Windows once showed an address conflict warning.” Step through the capture, decide what is wrong, then open the diagnosis.',
 steps:[
 {from:0,to:1,t:0,title:'Announcement: 192.168.1.50 is at 3c:22:fb:4a:91:07',stack:['Ethernet','ARP'],say:'On start-up the PC announces the address DHCP gave it.',f:eth(BC,PCM,'08 06').concat(arp('00 01',PCM,PCI,'00 00 00 00 00 00',PCI))},
 {from:2,to:0,t:0.004,title:'192.168.1.50 is at 00:1b:21:77:c0:9e',stack:['Ethernet','ARP'],say:'Something else defends the same address. Look at the sender MAC: it is not the PC’s.',f:eth(BC,CAM,'08 06').concat(arp('00 02',CAM,PCI,CAM,PCI,'A second device claiming 192.168.1.50.'))},
 {from:1,to:0,t:95,title:'Who has 192.168.1.50? Tell 192.168.1.1',stack:['Ethernet','ARP'],say:'Later, the router’s cache entry expires and it asks again.',f:eth(BC,RTM,'08 06').concat(arp('00 01',RTM,RTI,'00 00 00 00 00 00',PCI))},
 {from:0,to:1,t:95.0002,title:'192.168.1.50 is at 3c:22:fb:4a:91:07',stack:['Ethernet','ARP'],say:'The PC answers.',f:eth(RTM,PCM,'08 06').concat(arp('00 02',PCM,PCI,RTM,RTI))},
 {from:2,to:1,t:95.0009,title:'192.168.1.50 is at 00:1b:21:77:c0:9e',stack:['Ethernet','ARP'],say:'So does the other device. The router keeps whichever reply arrived last, so for the next few minutes the PC’s traffic is delivered to the wrong machine.',f:eth(RTM,CAM,'08 06').concat(arp('00 02',CAM,PCI,RTM,RTI,'Two different MAC addresses answering for one IP address is the signature. Wireshark marks it “duplicate use of IP address detected”.'))}],
 quiz:[
 {q:'Two ARP replies for the same IP address carry different sender MAC addresses. What does that indicate?',a:['Two devices are using the same IP address','The switch is faulty','The DNS record is wrong','The DHCP lease expired'],why:'One address, two owners. Delivery flips between them as caches refresh.'},
 {q:'What usually causes a duplicate address on a DHCP network?',a:['A device configured by hand with an address inside the DHCP pool','A lease time that is too long','Too many VLANs','A slow DNS server'],why:'The server does not know about the static device and hands the same address to someone else.'}]},

{id:'fixvlan',name:'Wrong network',proto:'DHCP',nodes:['PC','Router','Accounting server'],icons:['pc','router','server'],
 goals:['Use the DHCP offer to tell which network a port is really in.','Recognize an administratively prohibited ICMP message.','Name the switch commands that confirm a port’s VLAN.'],
 intro:'<strong>The report:</strong> “We moved a desk in Accounting. The PC gets on the internet but cannot open the accounting server.” Accounting uses 192.168.20.0/24. Step through the capture, decide what is wrong, then open the diagnosis.',
 steps:[
 {from:0,to:1,t:0,title:'DHCP Discover',stack:['Ethernet','IPv4','UDP 68 → 67','DHCP'],say:'The PC asks for an address in the usual way.',f:dhcpDisc()},
 {from:1,to:0,t:0.02,title:'DHCP Offer: 192.168.30.57',stack:['Ethernet','IPv4','UDP 67 → 68','DHCP'],say:'An offer arrives at once, so DHCP itself is healthy. Read the address being offered.',
  f:(function(){var f=swapv(swapv(dhcp(true,'01 2e','01 1a','c0 a8 1e 39',DHCP_SRV_OPTS('02','DHCPOFFER')),RTI,'c0 a8 1e 01'),PCI,'c0 a8 1e 39');f.forEach(function(x){if(x[0]==='Your IP (yiaddr)'){x[3]='192.168.30.x is the guest range, not Accounting’s 192.168.20.x. A DHCP server answers according to the network the request arrived from, so the offer shows which VLAN the wall port is really in.';x.push('x');}if(/^Option [36]:/.test(x[0]))x[3]='';});return f;})()},
 {from:0,to:1,t:8,title:'51002 → 445 [SYN] to 192.168.20.10',stack:['IPv4','TCP'],w:{l3:'06',ipto:2},say:'With its guest address, the PC tries the accounting server. The packet goes to the guest network’s gateway.',
  f:tcpP(true,'c7 3a','01 bd','51002','445 (SMB)','3a 1f 9c 00','client ISN','00 00 00 00','0','a0 02','40-byte header, SYN','',TCP_SYN_OPTS)},
 {from:1,to:0,t:8.001,proto:'ICMP',title:'Destination unreachable (administratively prohibited)',stack:['IPv4','ICMP'],w:{l3:'01',lan:true},say:'The gateway refuses to forward it and says so. The guest network is deliberately walled off from internal servers.',
  f:[['Type','03','3 = Destination Unreachable',''],['Code','0d','13 = communication administratively prohibited','An access list or firewall rule, not a fault. Not every device sends this; many just drop the packet.'],['Checksum','a1 5c','illustrative',''],['Unused','00 00 00 00','zero',''],['Original IP header','45 00 00 3c +16','the SYN’s header',''],['Original transport header','c7 3a 01 bd 3a 1f 9c 00','TCP 51002 → 445','']]}],
 quiz:[
 {q:'A PC in one department receives a DHCP address from another department’s range. Where is the fault most likely?',a:['The switch port is assigned to the wrong VLAN','The PC’s network card is failing','The DNS server is down','The DHCP lease is too short'],why:'The DHCP server answers for the network the request came from. The port’s VLAN decides that.'},
 {q:'Which command shows the VLAN an access port belongs to on most managed switches?',a:['show interfaces switchport (or show vlan brief)','show ip route','show version','ping'],why:'These list each port’s mode and access VLAN.'}]},

{id:'fixasym',name:'One-way path',proto:'TCP',nodes:['PC','Router A','Server','Firewall B'],icons:['pc','router','server','router'],
 goals:['Use MAC addresses in a capture to see which path a packet took.','Explain why a stateful firewall drops traffic it sees only half of.','Describe two ways to make the paths symmetric.'],
 intro:'<strong>The report:</strong> “Since we added a second router to the server network, the office cannot reach the web server. The server itself can still get out to the internet.” This capture was taken on the server. Step through it, decide what is wrong, then open the diagnosis.',
 steps:[
 {from:1,to:2,t:0,title:'51002 → 443 [SYN]',stack:['IPv4','TCP'],w:ASYM_IN,say:'The office PC’s SYN arrives. Check the source MAC: the frame was delivered by Router A, the new device.',f:synIn()},
 {from:2,to:3,t:0.0001,title:'443 → 51002 [SYN, ACK]',stack:['IPv4','TCP'],w:ASYM_OUT_B,say:'The server answers at once. Now check the destination MAC: the reply is handed to Firewall B, the server’s default gateway. It is leaving by a different door.',f:synAck()},
 {from:1,to:2,t:1,title:'51002 → 443 [SYN] (retransmission)',stack:['IPv4','TCP'],w:ASYM_IN,say:'One second later the same SYN arrives again. The PC never received the reply.',f:synIn()},
 {from:2,to:3,t:1.0001,title:'443 → 51002 [SYN, ACK] (retransmission)',stack:['IPv4','TCP'],w:ASYM_OUT_B,say:'The server answers again, by the same route. Firewall B never saw a SYN for this connection, so to it this SYN-ACK belongs to nothing, and it is dropped.',f:synAck()},
 {from:1,to:2,t:300,title:'51002 → 443 [SYN]',stack:['IPv4','TCP'],w:ASYM_IN,say:'After the fix, a new attempt arrives the same way as before.',f:synIn()},
 {from:2,to:1,t:300.0001,title:'443 → 51002 [SYN, ACK]',stack:['IPv4','TCP'],w:ASYM_OUT_A,say:'This time the reply goes back to Router A: the server now has a route for the office network that points there.',f:synAck()},
 {from:1,to:2,t:300.004,title:'51002 → 443 [ACK]',stack:['IPv4','TCP'],w:ASYM_IN,say:'The handshake completes.',f:tcpP(true,'c7 3a','01 bb','51002','443 (HTTPS)','3a 1f 9c 01','client ISN + 1','8e 44 d2 11','server ISN + 1','80 10','32-byte header, ACK','',TCP_OPTS)}],
 quiz:[
 {q:'A server capture shows requests arriving from one router’s MAC and replies leaving to a different gateway’s MAC. What is this called?',a:['Asymmetric routing','A broadcast storm','A duplicate address','Port security'],why:'The two directions of a conversation take different paths.'},
 {q:'Why does asymmetric routing break connections through a stateful firewall?',a:['The firewall sees only one direction and has no matching connection state','The TTL runs out','The packets are too large','DNS cannot resolve'],why:'A SYN-ACK with no SYN on record, or an ACK with no SYN-ACK, matches nothing and is dropped.'}]},

{id:'fixclock',name:'Logon fails on one PC',proto:'KRB5',nodes:['PC','Domain controller'],icons:['pc','server'],
 goals:['Recognize a Kerberos clock skew error.','Explain why Kerberos depends on synchronized time.','Fix the cause and not just the symptom.'],
 intro:'<strong>The report:</strong> “One PC cannot log on to the domain or open any shares since it came back from repair. Every other PC is fine.” Step through the capture, decide what is wrong, then open the diagnosis.',
 steps:[
 {from:0,to:1,t:0,title:'AS-REQ',stack:['UDP 88','Kerberos'],w:{l4:'udp',port:88,lan:true},say:'The PC asks for a ticket, proving it knows the password by encrypting the current time. The password is correct.',f:krbReq()},
 {from:1,to:0,t:0.002,title:'KRB-ERROR: clock skew too great',stack:['UDP 88','Kerberos'],w:{l4:'udp',port:88,lan:true},say:'The domain controller refuses. It decrypted the timestamp successfully, so the password was right, but the time inside was too far from its own.',
  f:[['Message tag','7e 5c 30 5a','KRB-ERROR, 94 bytes',''],['Protocol version','a0 03 02 01 05','5',''],['Message type','a1 03 02 01 1e','30 = KRB-ERROR',''],
   ['Server time','a4 11 18 0f '+AH('20261201091500Z'),'2026-12-01 09:15:00 UTC','The controller’s clock. Compare it with the PC’s clock in the NTP request below.'],['Server microseconds','a5 05 02 03 05 a4 1c','369,692',''],
   ['Error code','a6 03 02 01 25','37 = KRB_AP_ERR_SKEW','“Clock skew too great.” Kerberos rejects timestamps more than five minutes off, because the time limit is what stops a recorded request being replayed later.'],
   ['Realm','a9 0d 1b 0b '+AH('EXAMPLE.ORG'),'EXAMPLE.ORG',''],['Server name','aa 20 30 1e a0 03 02 01 02 a1 17 30 15 1b 06 '+AH('krbtgt')+' 1b 0b '+AH('EXAMPLE.ORG'),'krbtgt/EXAMPLE.ORG','']]},
 {from:0,to:1,t:40,proto:'NTP',title:'NTP client request',stack:['UDP 123','NTP'],w:{l4:'udp',sp:'00 7b',dp:'00 7b',lan:true},say:'A technician forces a time sync. The request carries the PC’s own idea of the time.',
  f:ntpPkt('23','00','unspecified','00 00 00 00 00 00 00 00','zero','00 00 00 00 00 00 00 00','zero',ntpTs(1796115560,'1a 3d 70 a4'),'2026-12-01 08:59:20 UTC by the PC’s clock','About sixteen minutes behind. The PC’s clock battery had been disconnected during the repair.')},
 {from:1,to:0,t:40.001,proto:'NTP',title:'NTP server response',stack:['UDP 123','NTP'],w:{l4:'udp',sp:'00 7b',dp:'00 7b',lan:true},say:'The domain controller, which is the time source for the domain, supplies the correct time. The PC steps its clock forward.',
  f:ntpPkt('24','02','2',ntpTs(1796115560,'1a 3d 70 a4'),'the PC’s transmit time, echoed',ntpTs(1796116540,'40 00 00 00'),'2026-12-01 09:15:40 UTC',ntpTs(1796116540,'40 20 c4 9c'),'2026-12-01 09:15:40 UTC','')},
 {from:0,to:1,t:55,title:'AS-REQ',stack:['UDP 88','Kerberos'],w:{l4:'udp',port:88,lan:true},say:'The same request, with a timestamp the controller will now accept.',f:krbReq()},
 {from:1,to:0,t:55.003,title:'AS-REP',stack:['UDP 88','Kerberos'],w:{l4:'udp',port:88,lan:true},say:'A ticket-granting ticket is issued. Logon works.',f:clone(BY0('krb').steps[1].f)}],
 quiz:[
 {q:'A domain PC gets “KRB_AP_ERR_SKEW” when logging on. What should you check first?',a:['The PC’s clock and its time source','The user’s password','The DNS suffix','The switch port speed'],why:'The error means the clocks differ by more than the allowed five minutes.'},
 {q:'Why does Kerberos enforce a time limit at all?',a:['To stop captured requests being replayed later','To save bandwidth','To make passwords expire','To keep logs small'],why:'A timestamp only proves freshness if old ones are refused.'}]},

{id:'fixloop',name:'Whole floor frozen',proto:'ARP',nodes:['PC','Switch A','Switch B'],icons:['pc','switch','switch'],
 goals:['Recognize a switching loop from repeated identical broadcasts.','Explain why Ethernet loops never die out on their own.','Name the features that prevent them.'],
 intro:'<strong>The report:</strong> “Everything on the third floor stopped a minute after someone tidied the cables in the meeting room. All the switch lights are flickering madly.” Step through the capture, decide what is wrong, then open the diagnosis.',
 steps:[
 {from:0,to:1,t:0,title:'Who has 192.168.1.1?',stack:['Ethernet','ARP'],say:'An ordinary broadcast: a PC looking for its gateway.',f:arpReq(RTI)},
 {from:1,to:2,t:0.00004,title:'Who has 192.168.1.1? (flooded)',stack:['Ethernet','ARP'],say:'Switch A floods the broadcast out of every other port, as it should, including the uplink to Switch B.',f:arpReq(RTI)},
 {from:2,to:1,t:0.00008,title:'Who has 192.168.1.1? (again)',stack:['Ethernet','ARP'],say:'Switch B floods it too, including out of a second cable that also leads to Switch A. The frame is back where it started, and A floods it again.',f:arpReq(RTI)},
 {from:1,to:0,t:0.00012,title:'Who has 192.168.1.1? (again)',stack:['Ethernet','ARP'],say:'The PC receives its own question back, byte for byte, and will keep receiving it thousands of times a second. Ethernet frames have no hop limit, so nothing ever removes them. Every new broadcast joins the storm until the switches have no capacity left.',f:arpReq(RTI)},
 {from:1,to:2,t:120,proto:'STP',title:'BPDU: root is Switch A',stack:['Ethernet','LLC','STP'],say:'After the fix: spanning tree is running on those ports again. The switches see each other’s BPDUs on both cables and Switch B blocks one of them. The spare cable becomes a standby link instead of a loop.',f:bpdu(SWA,'80 00',SWA,'00 00 00 00',SWA,'80 01')}],
 quiz:[
 {q:'A capture shows the same broadcast frame arriving thousands of times a second. What is the most likely cause?',a:['A loop between switches','A wrong subnet mask','An expired certificate','A full DHCP pool'],why:'With no TTL at layer 2, a looped broadcast circulates and multiplies until something breaks the loop.'},
 {q:'Which feature stops a loop created by cabling two access ports together?',a:['Spanning tree, with BPDU Guard on access ports','A longer DHCP lease','DNSSEC','Port mirroring'],why:'Spanning tree blocks redundant paths, and BPDU Guard shuts an edge port that turns out to lead to another switch.'}]}
);

Object.assign(PH_EXTRA,{
 dhcpv6:[['Offer','Solicit and Advertise',2],['Confirm','Request and Reply',2]],
 mdns:[['mDNS','A .local name, asked by multicast',2],['LLMNR','A short name on a Windows LAN',2]],
 dot:[['TLS handshake','To port 853',3],['Encrypted DNS','A length, then the message',2]],
 radacct:[['Start','The session opens',2],['Interim','A progress report',2],['Stop','Totals and a reason',2]],
 mqtt:[['Connect','The sensor logs in',2],['Subscribe','The dashboard asks for a topic',2],['Publish','Sensor to broker to dashboard',2]],
 fixdup:[['At start-up','Two owners for one address',2],['Later','Two answers to one question',3]],
 fixvlan:[['Getting an address','DHCP works, but look at the range',2],['Reaching the server','Refused by the gateway',2]],
 fixasym:[['The fault','In by one router, out by another',4],['After the fix','Both directions through Router A',3]],
 fixclock:[['Refused','The password is right, the time is not',2],['Time sync','The clocks are sixteen minutes apart',2],['Retry','A ticket is issued',2]],
 fixloop:[['The storm','One broadcast, never ending',4],['After the fix','Spanning tree blocks the spare link',1]]});

Object.assign(DIAG,{
 fixdup:[['Evidence','ARP replies for 192.168.1.50 come from two MAC addresses: the PC (3c:22:fb:4a:91:07) and another device (00:1b:21:77:c0:9e).'],['Cause','A camera was given 192.168.1.50 by hand. That address is inside the DHCP pool, and the server later leased it to the PC.'],['Fix','Move the camera to an address outside the pool, or give it a DHCP reservation. Then exclude statically used addresses from the pool.'],['Also check','Find the unknown device from the first three bytes of its MAC (the maker) and the switch’s MAC address table (the port). Unexpected ARP replies can also be deliberate; Dynamic ARP Inspection stops both the accident and the attack.']],
 fixvlan:[['Evidence','The DHCP offer is 192.168.30.57 from 192.168.30.1, the guest range. A connection to 192.168.20.10 is answered by ICMP type 3 code 13 from the guest gateway.'],['Cause','The wall port the desk moved to is an access port in VLAN 30 (guest), not VLAN 20 (accounting). Guest traffic is blocked from internal servers by design.'],['Fix','Assign the switch port to VLAN 20, then renew the PC’s lease.'],['Also check','“show interfaces switchport” and “show vlan brief” confirm the port’s VLAN. With 802.1X and dynamic VLAN assignment, the port would have followed the user automatically.']],
 fixasym:[['Evidence','On the server, SYNs arrive from Router A’s MAC address and SYN-ACKs leave to Firewall B’s MAC address. The SYNs keep being retransmitted.'],['Cause','Asymmetric routing. The office now reaches the server network through Router A, but the server’s only route back is its default gateway, Firewall B. The firewall never saw the SYN, so it drops the SYN-ACK.'],['Fix','Make both directions use one path: add a route for the office network via Router A on the server or on Firewall B’s inside network, or send the office traffic through the firewall in both directions.'],['Also check','Ping can mislead here, depending on how each device treats ICMP. Compare “tracert” from each end; the hops should mirror each other.']],
 fixclock:[['Evidence','The AS-REQ is answered by KRB-ERROR 37 (clock skew too great). The NTP exchange shows the PC at 08:59 and the domain controller at 09:15.'],['Cause','The PC’s clock is sixteen minutes slow. Its clock battery was disconnected during repair, and it had not synchronized since.'],['Fix','Resynchronize the clock (“w32tm /resync” on Windows) and confirm the PC uses the domain’s time source.'],['Also check','If the clock resets at every power-off, replace the battery. If many PCs fail together, the fault is the domain controller’s own time source. Wrong time also breaks certificate checks and makes logs impossible to line up.']],
 fixloop:[['Evidence','The same ARP broadcast, identical in every byte, arrives again and again within microseconds, from both directions.'],['Cause','A second cable was connected between two switches on ports where spanning tree had been turned off, forming a loop. Broadcasts circulate forever and multiply.'],['Fix','Unplug one of the two cables: the storm stops within seconds. Then re-enable spanning tree on those ports so that a spare link is blocked instead of looping.'],['Also check','Switch logs show the same MAC address “flapping” between ports. On user-facing ports enable BPDU Guard, and consider storm control to cap broadcast traffic.']]});

Object.assign(OV,{
 dhcpv6:['Dynamic Host Configuration Protocol for IPv6','Application (Layer 7)','546 (client), 547 (server)','UDP over IPv6','Binary: type, transaction ID, options','RFC 8415',[7]],
 mdns:['Multicast DNS and Link-Local Multicast Name Resolution','Application (Layer 7)','5353 (mDNS), 5355 (LLMNR)','UDP multicast','DNS message format','RFC 6762 (mDNS), RFC 4795 (LLMNR)',[7]],
 dot:['DNS over TLS','Application (Layer 7)','853','TCP with TLS','DNS messages with a 2-byte length, inside TLS','RFC 7858; usage profiles in RFC 8310',[7]],
 radacct:['RADIUS Accounting','Application (Layer 7)','1813','UDP','Binary header plus attributes','RFC 2866',[7]],
 netflow:['IP Flow Information Export (and NetFlow v9)','Application (Layer 7)','4739 (IPFIX); 2055 is common for NetFlow','UDP, usually','Binary: templates, then data records','RFC 7011 (IPFIX), RFC 3954 (NetFlow v9)',[7]],
 mqtt:['MQ Telemetry Transport','Application (Layer 7)','1883; 8883 with TLS','TCP','Binary, 2-byte minimum header','OASIS MQTT 3.1.1 and 5.0',[7]],
 fixdup:['Scenario: duplicate IP address','Data link (Layer 2) and network (Layer 3)','None','Ethernet','ARP announcements and replies','RFC 5227; tools: arp -a, the switch MAC table',[2,3]],
 fixvlan:['Scenario: port in the wrong VLAN','Data link (Layer 2)','67, 68, then 445','UDP, then TCP','DHCP, TCP SYN and an ICMP error','Tools: ipconfig, show interfaces switchport',[2,3]],
 fixasym:['Scenario: asymmetric routing','Network (Layer 3)','443','TCP','SYN and SYN-ACK segments','Tools: tracert from both ends, route tables, firewall logs',[3,4]],
 fixclock:['Scenario: Kerberos clock skew','Application (Layer 7)','88, 123','UDP','Kerberos error, NTP exchange','RFC 4120; tools: w32tm /query /status, klist',[7]],
 fixloop:['Scenario: switching loop','Data link (Layer 2)','None','Ethernet','Repeated broadcast frames','IEEE 802.1D; tools: switch logs, show spanning-tree',[2]]});
Object.assign(WRAP,{mdns:{l4:'udp',port:5353,lan:true},dot:{l4:'tcp',port:853},radacct:{l4:'udp',port:1813,lan:true},netflow:{l4:'udp',port:4739,eph:49664,lan:true},mqtt:{l4:'tcp',port:1883,lan:true}});
Object.assign(ADDR,{mdns:[PCI,'c0 a8 01 3c','c0 a8 01 4d'],dot:[PCI,RES],radacct:['c0 a8 0a 01','c0 a8 0a 0a'],netflow:['c0 a8 0a 01','c0 a8 0a 14'],mqtt:['c0 a8 1e 0b','c0 a8 1e 32','c0 a8 1e 05'],
 fixvlan:['c0 a8 1e 39','c0 a8 1e 01','c0 a8 14 0a'],fixasym:['0a 0a 01 32','0a 0a 14 02','0a 0a 14 0a','0a 0a 14 01'],fixclock:[PCI,'c0 a8 01 0a']});
['fixasym','fixvlan','mqtt','radacct','netflow','mdns','fixclock'].forEach(function(id){BY0(id).noCloud=true;});
Object.assign(CERT,{dhcpv6:CERT.dhcp,mdns:[[2],[1,4],''],dot:CERT.doh,radacct:CERT.dot1x,netflow:[[4],[3],''],mqtt:[[3],[],'IoT and OT Hacking'],
 fixdup:[[],[5],''],fixvlan:[[],[5],''],fixasym:[[],[5],''],fixclock:[[],[5],''],fixloop:[[],[5],'']});
Object.assign(WSF,{dhcpv6:'dhcpv6',mdns:'mdns || llmnr',dot:'tcp.port == 853',radacct:'radius.code == 4 || radius.code == 5',netflow:'cflow',mqtt:'mqtt',
 fixdup:'arp.duplicate-address-detected',fixvlan:'dhcp || icmp.type == 3',fixasym:'tcp.flags.syn == 1',fixclock:'kerberos.error_code == 37 || ntp',fixloop:'eth.dst == ff:ff:ff:ff:ff:ff'});
GLOSSARY=GLOSSARY.concat([
 ['Accounting','The third “A” of AAA: recording what a user did and for how long, after authentication and authorization.'],
 ['Asymmetric routing','When the two directions of a conversation take different paths. Stateful firewalls on only one path will drop it.'],
 ['Broadcast storm','Broadcast frames circulating and multiplying around a switching loop until the network stops.'],
 ['Broker','In MQTT, the server every client connects to. It forwards each published message to the subscribers of its topic.'],
 ['Clock skew','The difference between two systems’ clocks. Kerberos refuses more than five minutes.'],
 ['DUID','DHCP Unique Identifier. How a DHCPv6 client or server identifies itself, independent of any one interface.'],
 ['Flow record','A summary of one conversation: addresses, ports, protocol, byte and packet counts and times, with no content.'],
 ['Gratuitous ARP','An ARP message a device sends unasked to announce or defend its own address.'],
 ['LLMNR','Link-Local Multicast Name Resolution. Windows’ way of resolving names on a LAN without DNS; commonly disabled for security.'],
 ['mDNS','Multicast DNS. Resolves .local names by asking every device on the LAN.']
]).sort(function(a,b){return a[0].toLowerCase()<b[0].toLowerCase()?-1:1;});
(function(){var add={base:['dhcpv6','mdns'],sec:['dot'],net:['radacct'],mgmt:['netflow'],app:['mqtt'],fix:['fixdup','fixvlan','fixasym','fixclock','fixloop']};
 GROUPS.forEach(function(g){if(add[g.id])g.ids=g.ids.concat(add[g.id]);});})();

// ---------- side-by-side comparisons ----------
var COMPARE=[
 {a:'tls12',b:'tls',rows:[['Round trips before data','Two','One'],['Key exchange','Chosen by the server; static RSA still allowed','Ephemeral Diffie-Hellman only, sent in the first message'],['Server certificate','Sent in the clear','Encrypted'],['Forward secrecy','Only with ECDHE or DHE suites','Always'],['Cipher choices','Many, including CBC and other legacy modes','Five AEAD suites'],['Downgrade protection','Finished message, after the fact','Signed transcript plus a sentinel in the server random'],['Visible to an observer','Server name, certificate, record types','Server name and record sizes']]},
 {a:'wpa2',b:'wpa3',rows:[['Password proof','4-way handshake keyed directly from the passphrase','SAE (Dragonfly) exchange, then the 4-way handshake'],['Offline guessing from a capture','Possible: a recorded handshake can be tested against a word list','Not possible: every guess needs a live exchange'],['Forward secrecy','No: knowing the passphrase decrypts recorded sessions','Yes: each session has an independent key'],['Management frame protection','Optional','Required'],['Master key','Same for every session until the passphrase changes','Fresh for every session']]},
 {a:'http2',b:'http3',rows:[['Transport','TCP, with TLS on top','QUIC over UDP, with TLS 1.3 built in'],['Connection setup','TCP handshake, then TLS handshake','One combined handshake'],['A lost packet','Stalls every stream until it is resent','Stalls only the stream it belonged to'],['Header compression','HPACK','QPACK'],['Changing networks','Connection breaks and must be rebuilt','Connection survives, identified by connection ID'],['Visible to the network','TCP flags, sequence numbers, record sizes','Little beyond UDP addresses and sizes']]},
 {a:'http',b:'https',rows:[['Port','80','443'],['Confidentiality','None: every byte is readable','Request, response, cookies and passwords are encrypted'],['Server identity','Not verified','Proved by a certificate'],['Tampering in transit','Undetectable','Detected: the record fails its integrity check'],['Still visible','Everything','DNS lookup, server address, server name, sizes and timing']]},
 {a:'doh',b:'dot',rows:[['Port','443, shared with all other HTTPS','853, its own'],['Carried in','HTTP/2 or HTTP/3 requests','A bare TLS connection with a length prefix'],['Easy for a network to identify or block','No','Yes'],['Typical user','Browsers','Operating systems and forwarders'],['Who still sees the queries','The resolver','The resolver']]},
 {a:'ipsec',b:'wg',rows:[['Handshake','IKEv2: two round trips','One round trip'],['Algorithms','Negotiated from many options','One fixed set'],['Authentication','Pre-shared keys, certificates or EAP','Public keys only'],['Carried in','ESP (IP protocol 50), or UDP 4500 behind NAT','UDP'],['Response to unauthenticated probes','Answers IKE_SA_INIT','Silent'],['Configuration surface','Large, and easy to get wrong','Small']]},
 {a:'pop3',b:'imap',rows:[['Where mail lives','Downloaded to one device, usually deleted from the server','On the server'],['Several devices','Poorly supported','Designed for it'],['Read and flag state','Kept on the device','Kept on the server'],['Partial fetch','Whole messages only','Headers, single parts or searches'],['TLS port','995','993']]},
 {a:'telnet',b:'ssh',rows:[['Encryption','None','Everything after key exchange'],['Server identity','Not verified','Host key, checked against known_hosts'],['Password on the wire','Cleartext, one key press per packet','Inside the encrypted channel, or replaced by a key pair'],['Tamper detection','None','Every packet authenticated'],['Port','23','22']]},
 {a:'dot1x',b:'tacacs',rows:[['Typical use','Admitting users and devices to the network','Administering network devices'],['Protocol behind it','RADIUS over UDP 1812 and 1813','TACACS+ over TCP 49'],['What is hidden on the wire','Only the password attribute','The whole message body'],['Authorization','Once, with the accept','Separately, for every command if wanted'],['Authentication and authorization','Combined in one reply','Separate exchanges']]},
 {a:'oauth',b:'saml',rows:[['Message format','JSON and URL parameters','Signed XML'],['What the app receives','A code, exchanged for tokens','A signed assertion'],['Back channel','Yes: the app calls the provider directly','Usually none: everything passes through the browser'],['Designed for','Delegated API access; sign-in via OpenID Connect','Enterprise web single sign-on'],['Common on','Mobile apps, APIs and consumer sign-in','Campus and corporate web applications']]},
 {a:'dhcp',b:'dhcpv6',rows:[['Messages','Discover, Offer, Request, Acknowledge','Solicit, Advertise, Request, Reply'],['Reaches the server by','Broadcast','Multicast to ff02::1:2'],['Ports','67 and 68','546 and 547'],['Client identified by','MAC address or client identifier','DUID'],['Default gateway','Supplied as option 3','Not supplied: it comes from Router Advertisements'],['Switch defense','DHCP snooping','DHCPv6 Guard and RA Guard']]},
 {a:'snmp',b:'netflow',rows:[['Answers the question','How is this device doing?','Who is talking to whom?'],['Direction','The monitor asks, the device answers','The device sends, unasked'],['Data','Counters and settings','One record per conversation'],['Security use','Device health and configuration drift','Spotting unusual volumes and destinations']]}
];
